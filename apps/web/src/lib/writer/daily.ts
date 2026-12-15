import "server-only";
/**
 * Daily Kalesh AI copy. One tiny call per (day, Moon rashi, tara, Ashtakavarga bucket): everything the copy may say is
 * in those keys (forecast.ts is pure and deterministic per them), so the copy is shared by everyone with the same
 * inputs that day: at most 12 x 10 x 4 calls a day, usually far fewer. Cached in memory and in daily_transits.data.ai
 * (no new table). The bank one-liner shows instantly and stays as the fallback. No birth data ever reaches the model.
 */
import { q } from "../db";
import type { Forecast } from "../engagement/forecast";
import { BANNED } from "../copy/id-lines";
import { aiAvailable, callJSON } from "./ai";
import { dailyFacts, dailyKey, dailyPrompt, validateDaily, type DailyCopy } from "./daily-prompt";

export type { DailyCopy };
const g = globalThis as unknown as { __dailyAi?: Map<string, DailyCopy | null>; __dailyJobs?: Map<string, Promise<DailyCopy | null>> };
const mem = (g.__dailyAi ??= new Map());
const jobs = (g.__dailyJobs ??= new Map());

const SCHEMA = {
  type: "object", additionalProperties: false, required: ["line", "tip"],
  properties: {
    line: { type: "object", additionalProperties: false, required: ["text", "cites"], properties: { text: { type: "string" }, cites: { type: "array", items: { type: "string" } } } },
    tip: { type: "object", additionalProperties: false, required: ["text", "cites"], properties: { text: { type: "string" }, cites: { type: "array", items: { type: "string" } } } },
  },
} as const;

async function generate(f: Forecast, key: string): Promise<DailyCopy | null> {
  const facts = dailyFacts(f);
  const prompt = dailyPrompt(f, facts);
  let note: string | undefined;
  for (let attempt = 0; attempt < 2; attempt++) {
    const r = await callJSON({ mode: "free", logKind: "daily", checkId: key.slice(0, 40), kind: "fast", prompt, schema: SCHEMA, maxTokens: 300, timeoutMs: 6000, retryNote: note });
    if (r.data) {
      const v = validateDaily(r.data, facts, BANNED);
      if (v.ok) return v.copy;
      note = v.errors.join("; ");
    }
    if (r.skipped || r.error?.startsWith("skipped")) break;
  }
  return null;
}

/** Cached copy for this forecast, generating it (shared per key) if needed; null if not ready within `ms`. */
export async function dailyCopy(f: Forecast, ms: number): Promise<DailyCopy | null> {
  if (!aiAvailable()) return null;
  const key = dailyKey(f);
  if (mem.has(key)) return mem.get(key) ?? null;
  const row = await q<{ c: DailyCopy | null }>(`select data->'ai'->$2 as c from daily_transits where day=$1`, [f.day, key]).catch(() => []);
  if (row[0]?.c) { mem.set(key, row[0].c); return row[0].c; }
  let job = jobs.get(key);
  if (!job) {
    job = generate(f, key).then(async (c) => {
      if (c) {
        mem.set(key, c);
        await q(`update daily_transits set data = jsonb_set(data, '{ai}', coalesce(data->'ai', '{}'::jsonb) || jsonb_build_object($2::text, $3::jsonb)) where day=$1`,
          [f.day, key, JSON.stringify(c)]).catch((e) => console.error("daily ai save", e));
      }
      return c;
    }).catch(() => null).finally(() => setTimeout(() => jobs.delete(key), 60_000));
    jobs.set(key, job);
  }
  if (mem.size > 2000) mem.clear();
  return Promise.race([job, new Promise<null>((r) => setTimeout(() => r(null), ms))]);
}
