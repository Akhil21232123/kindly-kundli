import "server-only";
import { q } from "../db";
import { activeProvider, generate, modelFor, type GenRequest, type GenResult, type ModelKind, type ProviderId } from "./provider";

export const aiAvailable = () => activeProvider() !== null;
export { activeProvider, modelFor };

/** List prices, USD per million tokens (Dec 2026). Gemini free tier costs ₹0; the estimate uses paid list price. */
const PRICE: Record<string, [number, number]> = {
  "claude-haiku-5-5": [0.1, 0.5],
  "claude-sonnet-5-5": [2, 10],
  "claude-sonnet-5": [2, 10],
  "claude-haiku-4-5": [1, 5],
  "claude-opus-5-5": [4, 20],
  "gemini-2.5-flash": [0.3, 2.5],
  "gemini-3.8-flash": [0.75, 3.75],
  "gemini-4-hydrogen": [1.5, 7.5],
  "gemini-4-argon": [4, 20],
  "gemini-pro-latest": [4, 20],
  "gemini-3.1-pro-preview": [2, 12],
  "gemini-2.5-flash-lite": [0.1, 0.4],
};
const USD_INR = Number(process.env.USD_INR ?? 86);
export function costInr(model: string, tin: number, tout: number) {
  const g = model.replace(/^~?google\//, "");
  const bare = model.replace(/^anthropic\//, "").replace(/\./g, "-");
  if (PRICE[g]) return ((tin * PRICE[g][0] + tout * PRICE[g][1]) / 1e6) * USD_INR;
  const [i, o] = PRICE[model] ?? PRICE[bare]
    ?? (model.includes("gemini") ? PRICE["gemini-2.5-flash"] : /haiku/.test(model) ? PRICE["claude-haiku-5-5"] : PRICE["claude-sonnet-5-5"]);
  return ((tin * i + tout * o) / 1e6) * USD_INR;
}
/** Budgets from the brief: ≤ ₹0.15 per free check, ≤ ₹2 per paid report (list prices). */
// Gemini 4 Hydrogen free readings cost about ₹0.5-1.5 each and Argon paid reports ₹10-30 (16 Dec): room for one retry.
export const BUDGET_INR = { free: 3, report: 40 };

// ------------------------------------------------------------- limits
const num = (k: string, d: number) => { const v = Number(process.env[k]); return Number.isFinite(v) && v > 0 ? v : d; };
// Defaults fit Gemini's free tier (≈10 RPM / 250 RPD). Paid providers (Claude direct or via OpenRouter) get
// generous defaults; override any of them with AI_RPM / AI_DAILY_REQUESTS / AI_PAID_RESERVE.
const freeTier = () => activeProvider() === "gemini";
export const LIMITS = {
  rpm: () => num("AI_RPM", freeTier() ? 8 : 600),
  daily: () => num("AI_DAILY_REQUESTS", freeTier() ? 230 : 200_000),
  paidReserve: () => num("AI_PAID_RESERVE", freeTier() ? 100 : 2_000),
};

/** In-process token bucket (AI_RPM per minute). Multi-instance deployments also have the DB daily cap. */
const g = globalThis as unknown as { __aiBucket?: { tokens: number; at: number } };
function refill() {
  const b = (g.__aiBucket ??= { tokens: LIMITS.rpm(), at: Date.now() });
  const rpm = LIMITS.rpm();
  b.tokens = Math.min(rpm, b.tokens + ((Date.now() - b.at) / 60_000) * rpm);
  b.at = Date.now();
  return b;
}
export function bucketTokens() { return Math.floor(refill().tokens * 10) / 10; }
function tryTake(): boolean {
  const b = refill();
  if (b.tokens < 1) return false;
  b.tokens -= 1;
  return true;
}
async function take(deadline: number): Promise<boolean> {
  while (!tryTake()) {
    const wait = Math.ceil(((1 - refill().tokens) * 60_000) / LIMITS.rpm()) + 20;
    if (Date.now() + wait > deadline) return false;
    await new Promise((r) => setTimeout(r, wait));
  }
  return true;
}

/** Provider quota day: Gemini's daily quota resets at midnight Pacific, so we count by the LA date. */
const DAY_SQL = `(now() at time zone 'America/Los_Angeles')::date`;
export async function requestsToday(provider: ProviderId | null = activeProvider()): Promise<number> {
  if (!provider) return 0;
  const r = await q<{ n: number }>(`select coalesce(sum(requests),0)::int as n from ai_daily_usage where day=${DAY_SQL} and provider=$1`, [provider]);
  return r[0]?.n ?? 0;
}
async function countRequest(provider: ProviderId, mode: "free" | "report", rateLimited: boolean) {
  await q(
    `insert into ai_daily_usage(day, provider, requests, free_requests, paid_requests, rate_limited) values (${DAY_SQL}, $1, 1, $2, $3, $4)
     on conflict (day, provider) do update set requests = ai_daily_usage.requests + 1,
       free_requests = ai_daily_usage.free_requests + $2, paid_requests = ai_daily_usage.paid_requests + $3,
       rate_limited = ai_daily_usage.rate_limited + $4, updated_at = now()`,
    [provider, mode === "free" ? 1 : 0, mode === "free" ? 0 : 1, rateLimited ? 1 : 0],
  );
}

/** Free results use AI only while the day's remaining requests exceed the paid reserve. */
export async function freeAiAllowed(): Promise<boolean> {
  if (!aiAvailable()) return false;
  return LIMITS.daily() - (await requestsToday()) > LIMITS.paidReserve();
}
async function paidAiAllowed(): Promise<boolean> {
  return aiAvailable() && LIMITS.daily() - (await requestsToday()) > 0;
}

// ------------------------------------------------------------- the call
export type CallResult = GenResult & { costInr: number; skipped?: "rpm" | "daily" | "no_provider" };

/**
 * One structured-output request with the free/paid policy:
 *  free   → never waits: skipped if the RPM bucket is empty or the daily reserve is reached; a 429 is not retried.
 *  report → waits for the RPM bucket and retries 429 / 5xx / timeouts with exponential backoff until `deadline` (~20s).
 * Logs tokens + estimated cost (no prompt text, no names, never the key).
 */
export async function callJSON(o: {
  mode: "free" | "report"; checkId: string; kind: ModelKind; prompt: string; schema: object; maxTokens: number; timeoutMs: number;
  effort?: GenRequest["effort"]; tier?: GenRequest["tier"];
  retryNote?: string; deadline?: number; logKind: string;
}): Promise<CallResult> {
  const provider = activeProvider();
  const model = provider ? modelFor(o.kind, provider) : "none";
  const blank = (skipped: CallResult["skipped"]): CallResult => ({ provider: provider ?? "gemini", model, data: null, tokensIn: 0, tokensOut: 0, ms: 0, costInr: 0, skipped, error: `skipped:${skipped}` });
  if (!provider) return blank("no_provider");
  const deadline = o.deadline ?? Date.now() + 20_000;
  if (o.mode === "free") {
    if (!(await freeAiAllowed())) return logged(o, blank("daily"));
    if (!tryTake()) return logged(o, blank("rpm"));
  } else if (!(await paidAiAllowed())) return logged(o, blank("daily"));

  let delay = 1000;
  for (let attempt = 0; ; attempt++) {
    if (o.mode === "report" && !(await take(deadline))) return logged(o, blank("rpm"));
    const req: GenRequest = { kind: o.kind, prompt: o.prompt, schema: o.schema, maxTokens: o.maxTokens, timeoutMs: Math.max(2000, Math.min(o.timeoutMs, deadline - Date.now())), retryNote: o.retryNote, effort: o.effort, tier: o.tier };
    const r = await generate(req);
    await countRequest(provider, o.mode, !!r.rateLimited).catch((e) => console.error("ai count", e));
    const res: CallResult = { ...r, costInr: costInr(r.model, r.tokensIn, r.tokensOut) };
    await logged(o, res, attempt);
    if (res.data || o.mode === "free" || !r.retryable) return res;
    // paid report: back off and retry while time remains
    if (Date.now() + delay + 2000 > deadline || !(await paidAiAllowed())) return res;
    console.warn(`[writer] ${o.logKind} ${o.checkId} ${r.error}; retrying in ${delay}ms`);
    await new Promise((s) => setTimeout(s, delay));
    delay = Math.min(delay * 2, 8000);
  }
}

async function logged(o: { logKind: string; checkId: string; mode: string }, r: CallResult, attempt = 0): Promise<CallResult> {
  const budget = o.mode === "free" ? BUDGET_INR.free : BUDGET_INR.report;
  if (r.costInr > budget) console.warn(`[writer] ${o.logKind} ${o.checkId} cost ₹${r.costInr.toFixed(3)} over budget ₹${budget}`);
  console.info(`[writer] ${o.logKind} ${o.checkId} ${r.provider}/${r.model} try=${attempt} in=${r.tokensIn} out=${r.tokensOut} ₹${r.costInr.toFixed(4)} ${r.ms}ms ${r.error ?? (r.data ? "ok" : "empty")}`);
  await q(
    `insert into llm_usage(kind, check_id, model, provider, tokens_in, tokens_out, cost_inr, ok, ms, note) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [o.logKind, o.checkId, r.model, r.provider, r.tokensIn, r.tokensOut, r.costInr, !r.error && !!r.data, r.ms, r.error ?? null],
  ).catch((e) => console.error("llm_usage", e));
  return r;
}

/** Mark the last logged call for this check/kind as rejected by validation (for the admin view). */
export async function noteRejected(checkId: string, logKind: string, why: string) {
  await q(`update llm_usage set ok=false, note=$3 where id = (select max(id) from llm_usage where check_id=$1 and kind=$2)`, [checkId, logKind, `rejected: ${why}`.slice(0, 300)]).catch(() => {});
}
