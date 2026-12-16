import "server-only";
/**
 * Daily Kalesh AI copy. One tiny call per (day, Moon rashi, tara, Ashtakavarga bucket): everything the copy may say is
 * in those keys (forecast.ts is pure and deterministic per them), so the copy is shared by everyone with the same
 * inputs that day: at most 12 x 10 x 4 calls a day, usually far fewer. Cached in memory and in daily_transits.data.ai
 * (no new table). The computed headline (forecast.oneLiner) shows instantly and stays as the fallback.
 * Paid full day report (below): one call per (day, rashi, nakshatra or none, city), cached in daily_reports (0016).
 * No birth data ever reaches the model.
 */
import { q } from "../db";
import type { Forecast } from "../engagement/forecast";
import { BANNED } from "../copy/id-lines";
import type { DayReport } from "../engagement/day";
import { aiAvailable, callJSON, noteRejected } from "./ai";
import { REPORT_SCHEMA, reportComplete, reportFacts, reportPrompt, validateReport, type DailyReportCopy } from "./daily-report";
import { dailyFacts, dailyKey, dailyPrompt, validateDaily, type DailyCopy } from "./daily-prompt";
import { englishProblems } from "./jyotish";

/** Cached copy written before a language rule existed (e.g. "Karka Moons") is not shown; it is written again. */
const clean = (t: string) => !englishProblems(t).length;
const freshDaily = (c: DailyCopy | null | undefined): c is DailyCopy => !!c && clean(`${c.line} ${c.tip}`);
/** Drops cached report sections that break today's language rules (the page shows the computed facts for those). */
function freshReport(c: DailyReportCopy): DailyReportCopy {
  const out: DailyReportCopy = {};
  for (const [k, v] of Object.entries(c) as [keyof DailyReportCopy, DailyReportCopy[keyof DailyReportCopy]][]) {
    if (Array.isArray(v)) { const ok = (v as { text: string }[]).filter((x) => clean(x.text)); if (ok.length >= 3) (out as Record<string, unknown>)[k] = ok; }
    else if (v && clean((v as { text: string }).text)) (out as Record<string, unknown>)[k] = v;
  }
  return out;
}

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
  if (mem.has(key) && (mem.get(key) === null || freshDaily(mem.get(key)))) return mem.get(key) ?? null;
  const row = await q<{ c: DailyCopy | null }>(`select data->'ai'->$2 as c from daily_transits where day=$1`, [f.day, key]).catch(() => []);
  if (freshDaily(row[0]?.c)) { mem.set(key, row[0].c); return row[0].c; }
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

// ------------------------------------------------------------------ paid full day report
export type { DailyReportCopy };
const rg = globalThis as unknown as { __dailyRep?: Map<string, DailyReportCopy>; __dailyRepJobs?: Map<string, Promise<DailyReportCopy | null>> };
const repMem = (rg.__dailyRep ??= new Map());
const repJobs = (rg.__dailyRepJobs ??= new Map());

async function generateReport(d: DayReport, f: Forecast, key: string): Promise<DailyReportCopy | null> {
  const facts = reportFacts(d, f);
  const prompt = reportPrompt(d, f, facts);
  let note: string | undefined;
  let best: DailyReportCopy | null = null;
  const deadline = Date.now() + 75_000;
  for (let attempt = 0; attempt < 2; attempt++) {
    const r = await callJSON({ mode: "report", logKind: "daily_report", checkId: key.slice(0, 40), kind: "fast", effort: "medium", prompt, schema: REPORT_SCHEMA,
      maxTokens: 4500, timeoutMs: 60_000, deadline, retryNote: note });
    if (r.data) {
      const v = validateReport(r.data, facts, BANNED);
      // keep the better attempt section by section: what passed once stays
      best = { ...(v.copy), ...(best ?? {}) };
      if (!v.errors.length || reportComplete(best)) return best;
      note = v.errors.slice(0, 12).join("; ");
      await noteRejected(key.slice(0, 40), "daily_report", note);
    }
    if (r.skipped || r.error?.startsWith("skipped") || Date.now() > deadline - 20_000) break;
  }
  return best && Object.keys(best).length ? best : null;
}

/**
 * The AI words for a full day report, shared by everyone with the same (day, rashi, nakshatra, city) key. Cached in
 * memory and in daily_reports; one generation per key at a time. Null when AI is off or failed: the page then shows
 * the computed facts in a structured layout (components/engagement/DailyReport.tsx).
 */
export async function dailyReportCopy(key: string, d: DayReport, f: Forecast): Promise<DailyReportCopy | null> {
  if (repMem.has(key)) return repMem.get(key)!;
  const row = await q<{ copy: DailyReportCopy }>(`select copy from daily_reports where key=$1`, [key]).catch(() => []);
  if (row[0]?.copy) { const c = freshReport(row[0].copy); repMem.set(key, c); return c; }
  if (!aiAvailable()) return null;
  let job = repJobs.get(key);
  if (!job) {
    job = generateReport(d, f, key).then(async (c) => {
      if (c) {
        repMem.set(key, c);
        // only a complete report is stored for the day; a partial one is kept in memory and retried after a restart
        if (reportComplete(c)) await q(`insert into daily_reports(key, day, copy) values ($1,$2,$3) on conflict (key) do nothing`, [key, d.date, c]).catch((e) => console.error("daily report save", e));
      }
      return c;
    }).catch((e) => { console.error("daily report", e); return null; }).finally(() => setTimeout(() => repJobs.delete(key), 60_000));
    repJobs.set(key, job);
  }
  if (repMem.size > 500) repMem.clear();
  return job;
}
