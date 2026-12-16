import { connection } from "next/server";

/**
 * TEMPORARY (preview only): which OpenRouter models this deployment's key may use, and whether the best candidates
 * answer a 1-token ping. Returns model ids only (never the key). Disabled in production.
 */
let last = 0;
export async function GET(req: Request) {
  await connection();
  if (process.env.VERCEL_ENV === "production") return Response.json({ error: "off" }, { status: 404 });
  const u = new URL(req.url);
  if (u.searchParams.get("sample") === "ask") {
    const m = u.searchParams.get("model");
    if (m) process.env.OPENROUTER_MODEL_REPORT = m; else delete process.env.OPENROUTER_MODEL_REPORT;
    return sampleAsk(u.searchParams.get("effort") as "low" | "medium" | "high" | null);
  }
  if (Date.now() - last < 30_000) return Response.json({ error: "wait 30s" }, { status: 429 });
  last = Date.now();
  const key = process.env.OPENROUTER_API_KEY?.trim();
  if (!key) return Response.json({ error: "no key" });
  const auth = { authorization: `Bearer ${key}` };
  const list = async (p: string) => {
    const r = await fetch(`https://openrouter.ai/api${p}`, { headers: auth, cache: "no-store" }).catch(() => null);
    const j = r && r.ok ? await r.json().catch(() => null) : null;
    return (j?.data ?? []) as { id: string; context_length?: number; pricing?: { prompt?: string; completion?: string }; supported_parameters?: string[] }[];
  };
  const user = await list("/v1/models/user");
  const ids = user.map((m) => m.id);
  const want = [/claude.*(opus|sonnet)/, /^openai\/gpt-5(?!.*(mini|nano))/, /^openai\/o\d/, /gemini.*pro/, /^x-ai\/grok-[45]/, /^deepseek\/.*(r1|reasoner|v3)/, /^qwen\/.*(max|235b|plus)/, /gemini.*flash/, /^openai\/gpt-5.*mini/];
  void want;
  const cands = ids.filter((i) => !/:batch|:free|image|lyria|banana|lite|omni|gemma|2\.5|3\.5|3\.6|3\.7/.test(i)).slice(0, 16);
  const ping = await Promise.all(cands.map(async (model) => {
    const t0 = Date.now();
    const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST", headers: { ...auth, "content-type": "application/json" },
      body: JSON.stringify({ model, max_tokens: 16, messages: [{ role: "user", content: "Reply with: ok" }] }),
      signal: AbortSignal.timeout(20_000), cache: "no-store",
    }).catch((e) => ({ ok: false, status: 0, json: async () => ({ error: { message: String(e) } }) }) as unknown as Response);
    const j = await r.json().catch(() => ({})) as { error?: { message?: string } };
    return { model, ok: r.ok && !j.error, ms: Date.now() - t0, err: j.error?.message?.slice(0, 90) };
  }));
  const info = (id: string) => { const m = user.find((x) => x.id === id) as { name?: string; context_length?: number; pricing?: { prompt?: string; completion?: string }; supported_parameters?: string[] } | undefined; return m ? { name: m.name, ctx: m.context_length, in: m.pricing?.prompt, out: m.pricing?.completion, reasoning: m.supported_parameters?.includes("reasoning"), structured: m.supported_parameters?.includes("structured_outputs") } : null; };
  return Response.json({ total: ids.length, ids, ping: ping.map((p) => ({ ...p, ...info(p.model) })) });
}

/** Preview-only: one real Ask answer for a made-up birth with the paid model, NOT stored. Shows quality, time and cost. */
async function sampleAsk(effort: "low" | "medium" | "high" | null) {
  const { engine } = await import("@/lib/cosmic");
  const { askPrompt, ASK_SCHEMA, validateAsk } = await import("@/lib/writer/ask");
  const { callJSON } = await import("@/lib/writer/ai");
  const person = { birth_date: "2003-03-14", birth_time: "07:40", place_id: 1269515 };
  const q = "Should I focus on getting a job after college or start my own business in 2027?";
  const data = await engine<Parameters<typeof askPrompt>[0]>("/v2/ask", { person, topic: "career", months: 12 }, 8000);
  const { prompt, facts } = askPrompt(data, q);
  const r = await callJSON({ mode: "report", logKind: "health_sample", checkId: "sample", kind: "report", effort: effort ?? "high", prompt, schema: ASK_SCHEMA, maxTokens: 2600, timeoutMs: 90_000, deadline: Date.now() + 95_000 });
  const v = r.data ? validateAsk(r.data, facts, data) : null;
  return Response.json({ model: r.model, ms: r.ms, costInr: r.costInr, tokensIn: r.tokensIn, tokensOut: r.tokensOut, error: r.error, valid: v?.ok ?? false, problems: v && !v.ok ? v.errors : [], answer: r.data });
}
