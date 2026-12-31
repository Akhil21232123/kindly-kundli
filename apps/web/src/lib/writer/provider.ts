import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { STYLE } from "./prompts";

/**
 * Provider-agnostic structured-output call. Selected by env:
 *   ANTHROPIC_API_KEY set → Claude (ANTHROPIC_MODEL_FREE / ANTHROPIC_MODEL_REPORT)
 *   else OPENROUTER_API_KEY set → Claude via OpenRouter (OPENROUTER_MODEL_FREE / OPENROUTER_MODEL_REPORT)
 *   else GEMINI_API_KEY set → Gemini REST v1beta generateContent (GEMINI_MODEL_FAST / GEMINI_MODEL_REPORT)
 *   else → null (the rule-based writer runs).
 * WRITER_MOCK_URL points either provider at a local mock server (tests). Keys are never logged.
 * Prompts never contain nicknames (always "Person A"/"Person B"); names are substituted back server-side.
 */
export type ProviderId = "anthropic" | "openrouter" | "gemini";
export type ModelKind = "fast" | "report";

export function activeProvider(): ProviderId | null {
  if (process.env.WRITER_AI === "off") return null;
  if (process.env.ANTHROPIC_API_KEY?.trim()) return "anthropic";
  if (process.env.OPENROUTER_API_KEY?.trim()) return "openrouter";
  if (process.env.GEMINI_API_KEY?.trim()) return "gemini";
  return null;
}

export function modelFor(kind: ModelKind, p = activeProvider()): string {
  const env = (k: string) => process.env[k]?.trim() || undefined;
  if (p === "gemini") return (kind === "fast" ? env("GEMINI_MODEL_FAST") : env("GEMINI_MODEL_REPORT")) ?? "gemini-2.5-flash";
  // Defaults = the best models the current key actually allows (checked 16 Dec: Google only; Claude/GPT blocked;
  // Gemini 4 Carbon and Neon banned): Gemini 3.8 Flash for free readings (Hydrogen took 11 s: too slow for the free hook), Gemini 4 Argon for paid.
  if (p === "openrouter") return (kind === "fast" ? env("OPENROUTER_MODEL_FREE") : env("OPENROUTER_MODEL_REPORT")) ?? (kind === "fast" ? "google/gemini-3.8-flash" : "google/gemini-4-argon");
  return kind === "fast"
    ? env("ANTHROPIC_MODEL_FREE") ?? env("ANTHROPIC_MODEL") ?? "claude-haiku-5-5"
    : env("ANTHROPIC_MODEL_REPORT") ?? "claude-sonnet-5-5";
}

export type GenRequest = { kind: ModelKind; prompt: string; schema: object; maxTokens: number; timeoutMs: number; retryNote?: string;
  /** Thinking depth for reasoning models. Default: "low" for fast (latency), "medium" for paid; "high" for single deep reports. */
  effort?: "low" | "medium" | "high";
  /** Price tier of the product (OpenRouter only): picks a model whose cost fits that price (see TIER_MODEL). */
  tier?: "mid" };
export type GenResult = {
  provider: ProviderId; model: string; data: unknown | null; tokensIn: number; tokensOut: number; ms: number;
  error?: string; rateLimited?: boolean; retryable?: boolean;
};

const mockUrl = () => process.env.WRITER_MOCK_URL?.trim() || undefined;

// 31 Dec: a primary that refuses (4xx other than 429) is skipped for 10 minutes on this instance, so each reading
// doesn't spend seconds on the refusal (free matches were waiting the full 10 s and losing their AI copy).
const PRIMARY_PAUSE_MS = 10 * 60_000;
let primaryDownUntil = 0;

export async function generate(req: GenRequest): Promise<GenResult> {
  const p = activeProvider();
  if (!p) throw new Error("no AI provider configured");
  const gemini = !!process.env.GEMINI_API_KEY?.trim();
  if (p !== "gemini" && gemini && Date.now() < primaryDownUntil) return geminiGenerate(req);
  const r = p === "anthropic" ? await anthropicGenerate(req) : p === "openrouter" ? await openrouterGenerate(req) : await geminiGenerate(req);
  // A misconfigured primary (bad key, no credit, account guardrails, unknown model: 4xx other than 429) falls back to
  // Gemini when that key exists, so readings keep being written while the primary is fixed.
  if (!r.data && p !== "gemini" && gemini && /^4(0[0-9]|1[0-9]|2[0-8])\b/.test(r.error ?? "")) {
    primaryDownUntil = Date.now() + PRIMARY_PAUSE_MS;
    console.warn(`[writer] ${p} refused (${(r.error ?? "").slice(0, 160)}); using Gemini for 10 min`);
    const g = await geminiGenerate(req);
    return g.data ? g : r;
  }
  return r;
}

const userTurns = (req: GenRequest) =>
  req.retryNote
    ? [req.prompt, `Your previous answer was rejected. Fix these problems and answer again with the full JSON: ${req.retryNote}`]
    : [req.prompt];

/** JSON out of a model text answer (tolerates code fences / stray text). */
export function parseJsonText(text: string): unknown | null {
  const t = text.trim();
  if (!t) return null;
  try { return JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)); } catch { return null; }
}

// ------------------------------------------------------------------ Claude
let claude: Anthropic | null = null;
async function anthropicGenerate(req: GenRequest): Promise<GenResult> {
  const model = modelFor(req.kind, "anthropic");
  const t0 = Date.now();
  claude ??= new Anthropic({ maxRetries: 0, ...(mockUrl() ? { baseURL: mockUrl() } : {}) });
  try {
    const turns = userTurns(req);
    const messages: Anthropic.MessageParam[] = turns.length === 1
      ? [{ role: "user", content: turns[0] }]
      : [{ role: "user", content: turns[0] }, { role: "assistant", content: "(rejected answer omitted)" }, { role: "user", content: turns[1] }];
    const msg = await claude.messages.create(
      { model, max_tokens: req.maxTokens, system: STYLE, messages, output_config: { format: { type: "json_schema", schema: req.schema as Record<string, unknown> } } },
      { timeout: req.timeoutMs },
    );
    const text = msg.content.map((c) => (c.type === "text" ? c.text : "")).join("");
    const truncated = msg.stop_reason === "max_tokens";
    const data = truncated ? null : parseJsonText(text);
    return { provider: "anthropic", model, data, tokensIn: msg.usage.input_tokens, tokensOut: msg.usage.output_tokens, ms: Date.now() - t0, error: truncated ? "max_tokens" : data ? undefined : "bad_json" };
  } catch (e) {
    const status = (e as { status?: number }).status;
    return {
      provider: "anthropic", model, data: null, tokensIn: 0, tokensOut: 0, ms: Date.now() - t0,
      error: `${status ?? "network"}: ${(e instanceof Error ? e.message : "error").slice(0, 120)}`,
      rateLimited: status === 429, retryable: status === 429 || status === 529 || (status ?? 500) >= 500,
    };
  }
}

// ------------------------------------------------------------------ OpenRouter (OpenAI-compatible REST, no SDK)
/**
 * Claude through OpenRouter. Model ids change, so the first call reads OpenRouter's public model list (in the
 * background, cached per instance) and picks the newest Claude Haiku (free copy) / Sonnet (paid report) unless
 * OPENROUTER_MODEL_FREE / OPENROUTER_MODEL_REPORT pin one. Org keys with guardrails fall back to the best model the key allows.
 */
let orModels: Promise<string[] | null> | null = null;
let orList: string[] | null = null;
const orBase = () => (mockUrl() ?? process.env.OPENROUTER_BASE_URL?.trim() ?? "https://openrouter.ai/api").replace(/\/$/, "");
function orPick(kind: ModelKind): string {
  const pinned = modelFor(kind, "openrouter");
  const envPinned = kind === "fast" ? process.env.OPENROUTER_MODEL_FREE?.trim() : process.env.OPENROUTER_MODEL_REPORT?.trim();
  orModels ??= fetch(`${orBase()}/v1/models`, { signal: AbortSignal.timeout(3000), cache: "no-store" })
    .then((r) => (r.ok ? r.json() : null))
    .then((j: { data?: { id?: string }[] } | null) => { orList = j?.data?.map((m) => m.id ?? "").filter(Boolean) ?? null; if (!orList) setTimeout(() => { orModels = null; }, 60_000); return orList; })
    .catch(() => { setTimeout(() => { orModels = null; }, 60_000); return null; });
  if (envPinned || !orList || orList.includes(pinned) || !pinned.startsWith("anthropic/")) return pinned;
  const family = kind === "fast" ? "haiku" : "sonnet";
  const ver = (id: string) => Number((id.match(/(\d+(?:\.\d+)?)/g) ?? ["0"]).at(-1));
  const cands = orList.filter((id) => id.startsWith("anthropic/") && id.includes(family) && !/:|beta|thinking/.test(id)).sort((a, b) => ver(b) - ver(a));
  return cands[0] ?? pinned;
}
/*
 * Keys issued by an organisation (e.g. a university) often carry guardrails: only some providers/models are allowed
 * ("0 endpoints … match your guardrail restrictions and data policy"). When the preferred Claude model is refused we
 * ask OpenRouter which models THIS key may use (/v1/models/user, falling back to the public list) and switch to the
 * best allowed one, remembered per instance. Models that reject structured output get plain JSON prompting instead.
 */
let orUser: Promise<string[] | null> | null = null;
function orAllowed(): Promise<string[] | null> {
  const auth = { authorization: `Bearer ${process.env.OPENROUTER_API_KEY?.trim() ?? ""}` };
  const list = (path: string) => fetch(`${orBase()}${path}`, { headers: auth, signal: AbortSignal.timeout(5000), cache: "no-store" })
    .then((r) => (r.ok ? r.json() : null)).then((j: { data?: { id?: string }[] } | null) => j?.data?.map((m) => m.id ?? "").filter(Boolean) ?? null).catch(() => null);
  orUser ??= list("/v1/models/user").then((l) => l ?? list("/v1/models")).then((l) => { if (!l) setTimeout(() => { orUser = null; }, 60_000); return l; });
  return orUser;
}
const OR_PREF: Record<ModelKind, RegExp[]> = {
  fast: [/^google\/gemini-3\.8-flash$/, /^google\/gemini-4-hydrogen$/, /^anthropic\/claude[^/]*haiku/, /^anthropic\/claude/, /^google\/gemini[^/]*flash/, /^openai\/gpt[^/]*mini/, /^openai\/gpt/, /^google\/gemini/, /^x-ai\/grok/, /^deepseek\//, /^qwen\//, /^meta-llama\/llama[^/]*(70b|405b|maverick)/, /^mistralai\//],
  report: [/^google\/gemini-4-argon$/, /^~google\/gemini-pro-latest$/, /^google\/gemini-3\.1-pro-preview$/, /^google\/gemini-4-hydrogen$/, /^anthropic\/claude[^/]*sonnet/, /^anthropic\/claude[^/]*opus/, /^anthropic\/claude/, /^openai\/gpt-5(?!.*(mini|nano))/, /^google\/gemini[^/]*pro/, /^openai\/gpt/, /^google\/gemini/, /^x-ai\/grok/, /^deepseek\//, /^qwen\//, /^meta-llama\//, /^mistralai\//],
};
const orChosen: Partial<Record<ModelKind, string>> = {};
const orDenied = new Set<string>();
const orNoSchema = new Set<string>();
const orLean = new Set<string>(); // models that reject the reasoning parameter
const orVer = (id: string) => Number((id.match(/(\d+(?:\.\d+)?)/g) ?? ["0"]).at(-1));
async function orAlternative(kind: ModelKind): Promise<string | null> {
  const all = await orAllowed();
  if (!all) return null;
  const ok = all.filter((id) => !orDenied.has(id) && !/:free$|embed|audio|image|tts|guard|moderat|whisper|search|vision-only|instruct-tiny/i.test(id));
  for (const re of OR_PREF[kind]) {
    const c = ok.filter((id) => re.test(id)).sort((x, y) => orVer(y) - orVer(x));
    if (c.length) return c[0];
  }
  return ok[0] ?? null;
}
export const openrouterChoice = () => ({ ...orChosen, denied: [...orDenied] });

/**
 * Margins (owner, 17 Dec: 70-80% after AI costs): the ₹99 match report and full 2027 use the mid model (Gemini 4
 * Hydrogen, ~₹1.5/₹7.5 per M tokens) instead of Argon (~₹4/₹20), which is kept for Ask and Big Decisions.
 * Override with OPENROUTER_MODEL_MID.
 */
const TIER_MODEL = { mid: () => process.env.OPENROUTER_MODEL_MID?.trim() || "google/gemini-4-hydrogen" };

async function openrouterGenerate(req: GenRequest): Promise<GenResult> {
  const tierModel = req.tier ? TIER_MODEL[req.tier]() : null;
  let model = (tierModel && !orDenied.has(tierModel) ? tierModel : null) ?? orChosen[req.kind] ?? orPick(req.kind);
  let r = await orCall(req, model, !orNoSchema.has(model));
  for (let hop = 0; hop < 4 && !r.data; hop++) {
    const msg = r.error ?? "";
    if (/^400\b/.test(msg) && /reasoning/i.test(msg) && !orLean.has(model)) {
      orLean.add(model);
      r = await orCall(req, model, !orNoSchema.has(model), true);
      continue;
    }
    if (/^400\b/.test(msg) && /response_format|json_schema|structured|schema/i.test(msg) && !orNoSchema.has(model)) {
      orNoSchema.add(model);                       // this model can't do structured output: plain JSON prompting
      r = await orCall(req, model, false);
      continue;
    }
    if (!/^(40[0-9]|41[0-9])\b/.test(msg) || /^429/.test(msg)) break;   // only refusals / unknown models switch models
    if (/^40[12]\b/.test(msg)) break;   // bad key or no credit: another model won't help (31 Dec)
    orDenied.add(model);
    const alt = await orAlternative(req.kind);
    if (!alt || alt === model) break;
    model = alt; orChosen[req.kind] = alt;
    r = await orCall(req, model, !orNoSchema.has(model));
  }
  return r;
}

const effortOf = (r: GenRequest) => r.effort ?? (r.kind === "report" ? "medium" : "low");
const THINK_ROOM = { low: 2048, medium: 6000, high: 14000 } as const;

async function orCall(req: GenRequest, model: string, structured: boolean, lean = orLean.has(model)): Promise<GenResult> {
  const t0 = Date.now();
  const turns = userTurns(req);
  const jsonHint = structured ? "" : `\nReply with ONE JSON object only (no prose, no code fences) matching this JSON schema:\n${JSON.stringify(req.schema)}`;
  const messages = [
    { role: "system", content: STYLE + jsonHint },
    ...(turns.length === 1 ? [{ role: "user", content: turns[0] }]
      : [{ role: "user", content: turns[0] }, { role: "assistant", content: "(rejected answer omitted)" }, { role: "user", content: turns[1] }]),
  ];
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), req.timeoutMs);
  try {
    const res = await fetch(`${orBase()}/v1/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${process.env.OPENROUTER_API_KEY!.trim()}`,
        "HTTP-Referer": process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://astroapocalypse.com",
        "X-Title": "AstroApocalypse",
      },
      // No provider data-policy filter of our own: prompts carry only computed chart facts ("Person A").
      body: JSON.stringify({
        // Thinking models (Gemini Flash, GPT-5 mini…) spend output tokens on reasoning first: keep it low and give headroom
        // so the actual JSON isn't cut off. Non-reasoning models ignore both.
        model, max_tokens: req.maxTokens + (lean ? 0 : THINK_ROOM[effortOf(req)]), messages, temperature: 0.7,
        ...(lean ? {} : { reasoning: { effort: effortOf(req), exclude: true } }),
        ...(structured ? { response_format: { type: "json_schema", json_schema: { name: "copy", strict: true, schema: req.schema } } } : {}),
      }),
      signal: ac.signal, cache: "no-store",
    });
    // the whole call, body included, ends at timeoutMs (19 Dec: OpenRouter kept some free year readings open 25-245 s
    // while the page waited; AbortSignal.timeout alone did not stop the body read)
    const body = await Promise.race([res.text(), new Promise<never>((_, rej) => { ac.signal.addEventListener("abort", () => rej(new Error("timeout")), { once: true }); })]);
    let parsed: unknown = {};
    try { parsed = JSON.parse(body); } catch { parsed = {}; }
    const j = parsed as {
      choices?: { message?: { content?: string }; finish_reason?: string }[];
      usage?: { prompt_tokens?: number; completion_tokens?: number }; error?: { message?: string; code?: number };
      model?: string;
    };
    if (!res.ok || j.error) {
      const status = res.ok ? (j.error?.code ?? 500) : res.status;
      return {
        provider: "openrouter", model, data: null, tokensIn: 0, tokensOut: 0, ms: Date.now() - t0,
        error: `${status} ${(j.error?.message ?? "").slice(0, 120)}`.trim(),
        rateLimited: status === 429, retryable: status === 429 || status >= 500,
      };
    }
    const c = j.choices?.[0];
    const truncated = c?.finish_reason === "length";
    const data = truncated ? null : parseJsonText(c?.message?.content ?? "");
    return {
      provider: "openrouter", model: j.model ?? model, data, tokensIn: j.usage?.prompt_tokens ?? 0, tokensOut: j.usage?.completion_tokens ?? 0,
      ms: Date.now() - t0, error: truncated ? "max_tokens" : data ? undefined : "bad_json",
    };
  } catch (e) {
    return { provider: "openrouter", model, data: null, tokensIn: 0, tokensOut: 0, ms: Date.now() - t0, error: `network: ${(e instanceof Error ? e.message : "error").slice(0, 80)}`, retryable: true };
  } finally {
    clearTimeout(timer);
  }
}

export function toGeminiSchema(s: unknown): unknown {
  if (Array.isArray(s)) return s.map(toGeminiSchema);
  if (!s || typeof s !== "object") return s;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(s as Record<string, unknown>)) {
    if (k === "additionalProperties") continue;
    if (k === "type" && typeof v === "string") out.type = v.toUpperCase();
    else if (k === "properties" && v && typeof v === "object") {
      out.properties = Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([pk, pv]) => [pk, toGeminiSchema(pv)]));
      out.propertyOrdering = Object.keys(v as object);
    } else out[k] = toGeminiSchema(v);
  }
  return out;
}

type GeminiResponse = {
  candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number };
  promptFeedback?: { blockReason?: string };
  error?: { code?: number; status?: string; message?: string };
};

/**
 * Gemini model chain. Model names change often and free keys can't use every model, so we ask the API which models
 * this key can call (cached per instance) and walk a preference list: on 404 (gone), 429 (quota), 5xx (overloaded)
 * or a network error we try the next model while time remains; a model that hit 429/5xx is skipped for 60s.
 * Override with GEMINI_MODELS="a,b,c" (or the older GEMINI_MODEL_FAST / GEMINI_MODEL_REPORT, tried first).
 */
const GEMINI_PREFS: Record<ModelKind, string[]> = {
  fast: ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-2.5-flash-lite", "gemini-3.6-flash", "gemini-3.5-flash", "gemini-2.5-flash", "gemini-flash-lite-latest", "gemini-flash-latest"],
  report: ["gemini-3.6-flash", "gemini-3.5-flash", "gemini-3.7-flash", "gemini-2.5-flash", "gemini-flash-latest", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-flash-lite-latest"],
};
const cooldown = new Map<string, number>();
let listed: Promise<Set<string> | null> | null = null;
let listedSet: Set<string> | null = null;

function geminiBase() {
  return (mockUrl() ?? process.env.GEMINI_BASE_URL?.trim() ?? "https://generativelanguage.googleapis.com").replace(/\/$/, "");
}
async function listGeminiModels(): Promise<Set<string> | null> {
  try {
    const res = await fetch(`${geminiBase()}/v1beta/models?pageSize=1000`, {
      headers: { "x-goog-api-key": process.env.GEMINI_API_KEY!.trim() }, signal: AbortSignal.timeout(2500), cache: "no-store",
    });
    if (!res.ok) return null;
    const j = (await res.json()) as { models?: { name?: string; supportedGenerationMethods?: string[] }[] };
    const ok = (j.models ?? []).filter((m) => m.supportedGenerationMethods?.includes("generateContent")).map((m) => (m.name ?? "").replace(/^models\//, ""));
    return ok.length ? new Set(ok) : null;
  } catch { return null; }
}
async function geminiChain(kind: ModelKind): Promise<string[]> {
  const env = (k: string) => process.env[k]?.trim() || undefined;
  const pinned = [env(kind === "fast" ? "GEMINI_MODEL_FAST" : "GEMINI_MODEL_REPORT"), ...(env("GEMINI_MODELS")?.split(",") ?? [])]
    .map((m) => m?.trim()).filter((m): m is string => !!m);
  const prefs = [...new Set([...pinned, ...GEMINI_PREFS[kind]])];
  // Never block a request on the model list: start it in the background and use it once it has arrived.
  listed ??= listGeminiModels().then((set) => { listedSet = set; if (!set) setTimeout(() => { listed = null; }, 60_000); return set; });
  const avail = listedSet;
  const chain = avail ? prefs.filter((m) => avail.has(m)) : prefs;
  const now = Date.now();
  const fresh = chain.filter((m) => (cooldown.get(m) ?? 0) < now);
  return fresh.length ? fresh : chain.length ? chain : prefs;
}

async function geminiGenerate(req: GenRequest): Promise<GenResult> {
  const t0 = Date.now();
  const chain = await geminiChain(req.kind);
  let last: GenResult | null = null;
  for (const model of chain.slice(0, Math.max(1, Number(process.env.GEMINI_CHAIN_MAX ?? 4)))) {
    const left = req.timeoutMs - (Date.now() - t0);
    if (last && left < 2500) break;
    const r = await geminiOnce({ ...req, timeoutMs: Math.max(1500, left) }, model);
    if (!r.error) return { ...r, ms: Date.now() - t0 };
    last = r;
    console.warn(`[writer] gemini ${model} failed: ${r.error}`);
    const code = Number((r.error.match(/^\d{3}/) ?? ["0"])[0]);
    const skippable = code === 404 || code === 429 || code >= 500 || r.error === "network";
    if (code === 429 || code >= 500) cooldown.set(model, Date.now() + 60_000);
    if (!skippable) break;
  }
  return { ...(last as GenResult), ms: Date.now() - t0 };
}

async function geminiOnce(req: GenRequest, model: string): Promise<GenResult> {
  const t0 = Date.now();
  const base = geminiBase();
  const generationConfig: Record<string, unknown> = {
    responseMimeType: "application/json",
    responseSchema: toGeminiSchema(req.schema),
    // newer Flash models think by default and count it as output: headroom so the JSON isn't cut off
    maxOutputTokens: /2\.5-flash/.test(model) ? req.maxTokens : req.maxTokens + 2048,
    temperature: 0.9,
  };
  // 2.5 Flash thinks by default (slower, eats output tokens); this copy doesn't need it.
  if (/2\.5-flash/.test(model)) generationConfig.thinkingConfig = { thinkingBudget: 0 };
  const body = {
    systemInstruction: { parts: [{ text: STYLE }] },
    contents: userTurns(req).flatMap((t, i, all) =>
      i === 0 || all.length === 1 ? [{ role: "user", parts: [{ text: t }] }] : [{ role: "model", parts: [{ text: "(rejected answer omitted)" }] }, { role: "user", parts: [{ text: t }] }]),
    generationConfig,
  };
  try {
    const res = await fetch(`${base}/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY!.trim() },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(req.timeoutMs),
      cache: "no-store",
    });
    const j = (await res.json().catch(() => ({}))) as GeminiResponse;
    const quota = res.status === 429 || j.error?.status === "RESOURCE_EXHAUSTED";
    if (!res.ok || j.error) {
      return {
        provider: "gemini", model, data: null, tokensIn: 0, tokensOut: 0, ms: Date.now() - t0,
        error: `${res.status} ${j.error?.status ?? ""} ${(j.error?.message ?? "").slice(0, 140)}`.trim(), rateLimited: quota, retryable: quota || res.status >= 500,
      };
    }
    const u = j.usageMetadata ?? {};
    const c = j.candidates?.[0];
    const text = (c?.content?.parts ?? []).map((p) => p.text ?? "").join("");
    const finish = c?.finishReason ?? (j.promptFeedback?.blockReason ? `BLOCKED_${j.promptFeedback.blockReason}` : "NONE");
    const ok = finish === "STOP";
    const data = ok ? parseJsonText(text) : null;
    return {
      provider: "gemini", model, data,
      tokensIn: u.promptTokenCount ?? 0, tokensOut: (u.candidatesTokenCount ?? 0) + (u.thoughtsTokenCount ?? 0), ms: Date.now() - t0,
      error: !ok ? `finish ${finish}` : data ? undefined : "bad_json",
    };
  } catch (e) {
    return {
      provider: "gemini", model, data: null, tokensIn: 0, tokensOut: 0, ms: Date.now() - t0,
      error: e instanceof Error && e.name === "TimeoutError" ? "timeout" : "network", retryable: true,
    };
  }
}
