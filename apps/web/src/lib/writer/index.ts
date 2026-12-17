import "server-only";
import { contentTier as toContent, relOf, type CheckRow } from "../checks";
import { q } from "../db";
import type { TierId } from "../pricing";
import { aiAvailable, BUDGET_INR, callJSON, costInr, modelFor, noteRejected } from "./ai";
import { ANON, factPool, labelsFor, personalize, type Labels } from "./facts";
import { fallbackFree, fallbackMatch, fallbackSingle } from "./fallback";
import { FREE_SCHEMA, freePrompt, reportPrompt } from "./prompts";
import { assembleReport, reportCitesValid, type ContentTier, type Report } from "./report";
import { englishProblems } from "./jyotish";
import { validateFreeCopy, validatePart, type FreeCopy, type PartOut } from "./validate";

/** In-process de-dupe of running generations (per server instance). */
const g = globalThis as unknown as { __writerJobs?: Map<string, Promise<unknown>> };
const jobs = (g.__writerJobs ??= new Map());
function once<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const existing = jobs.get(key) as Promise<T> | undefined;
  if (existing) return existing;
  const p = fn().finally(() => jobs.delete(key));
  jobs.set(key, p);
  return p;
}

const FREE_WAIT_MS = 10_000;    // the match loader waits this long (from creation) for the AI remarks; then the structured facts show
const FREE_AI_TIMEOUT_MS = 9000; // background generation may still finish and be cached for the next view
const STALE_GENERATING_MS = 60_000; // > report deadline (22s) + slack

// ---------------------------------------------------------------- free result
export function freeContext(row: CheckRow) {
  const L = labelsFor(row);
  const facts = factPool(row.result, L, "free");
  return { L, facts, rel: relOf(row.mode) };
}

/** Model output validated against ANONYMOUS labels ("Person A/B"); names are put back only at render time. */
const anonFacts = (row: CheckRow, use: "free" | "single" | "match") => factPool(row.result, ANON, use);

/**
 * ONE request for both roasts + the 3 teaser titles. Never waits on rate limits: if the RPM bucket is empty,
 * the day's free allowance is used up (reserve kept for paid reports) or the provider says 429, the
 * rule-based copy is used. A validation failure gets one retry. The outcome is cached in scans.free_copy
 * (`{failed:true}` marks "use rule-based" so readers stop waiting).
 */
export async function generateFreeCopy(row: CheckRow): Promise<FreeCopy | null> {
  if (!aiAvailable()) return null;
  return once(`free:${row.id}`, async () => {
    const facts = anonFacts(row, "free");
    const base = { mode: "free" as const, logKind: "free", checkId: row.id, kind: "fast" as const, prompt: freePrompt(facts, ANON, relOf(row.mode)), schema: FREE_SCHEMA, maxTokens: 400, timeoutMs: FREE_AI_TIMEOUT_MS };
    let r = await callJSON(base);
    let v = r.data ? validateFreeCopy(r.data, facts, ANON) : null;
    if (v && !v.ok) await noteRejected(row.id, "free", v.errors.join("; "));
    // one retry for a rejected or unparsable answer (never for rate limits, skips or timeouts)
    const retry = (v && !v.ok) || r.error === "bad_json" || r.error === "max_tokens";
    if (retry && r.costInr * 2 <= BUDGET_INR.free) {
      r = await callJSON({ ...base, retryNote: v && !v.ok ? v.errors.slice(0, 8).join("; ") : "the answer was not valid JSON for the schema" });
      v = r.data ? validateFreeCopy(r.data, facts, ANON) : null;
      if (v && !v.ok) await noteRejected(row.id, "free", v.errors.join("; "));
    }
    const copy = v?.ok ? v.copy : null;
    await q(`update scans set free_copy=$2 where id=$1 and free_copy is null`, [row.id, copy ?? { failed: true, reason: r.skipped ?? r.error ?? "invalid" }]);
    return copy;
  });
}

/** Swap "Person A/B" in validated model copy for the real labels (or keep them when names are hidden). */
function personalizeFree(copy: FreeCopy, L: Labels): FreeCopy {
  return { roasts: copy.roasts.map((r) => ({ ...r, text: personalize(r.text, L) })), teasers: copy.teasers.map((t) => ({ ...t, title: personalize(t.title, L) })) };
}

/** Cached AI copy if valid; else wait briefly for an in-flight generation; else the deterministic fallback. */
export async function getFreeCopy(row: CheckRow): Promise<{ copy: FreeCopy; ai: boolean }> {
  const { L, facts } = freeContext(row);
  const af = anonFacts(row, "free");
  let since = new Date(row.created_at).getTime();
  if (row.free_copy) {
    const v = validateFreeCopy(row.free_copy, af, ANON, false); // re-validate on read: the engine facts are the truth
    if (v.ok) return { copy: personalizeFree(v.copy, L), ai: true };
    // copy cached before the language rules (Hinglish) or the current facts: write it again once, waiting as for a new check
    if (!("failed" in row.free_copy) && aiAvailable()) {
      await q(`update scans set free_copy=null where id=$1`, [row.id]);
      row = { ...row, free_copy: null };
      since = Date.now();
    }
  }
  const fallback = { copy: fallbackFree(row.result, facts, L), ai: false };
  if (!aiAvailable() || row.free_copy) return fallback;
  const left = FREE_WAIT_MS - (Date.now() - since);
  if (left <= 50) return fallback;
  // Start the free copy here (first view) or join this instance's running job; if it outlives the wait, it keeps
  // running and saves the copy for later views. The DB write is first-wins, so a parallel instance can't clobber it.
  const job = (jobs.get(`free:${row.id}`) as Promise<FreeCopy | null> | undefined) ?? generateFreeCopy(row).catch(() => null);
  const got = await Promise.race([job, new Promise<null>((r) => setTimeout(() => r(null), left))]);
  if (got) {
    const v = validateFreeCopy(got, af, ANON);
    if (v.ok) return { copy: personalizeFree(v.copy, L), ai: true };
  }
  return fallback;
}


// ---------------------------------------------------------------- paid report
/** max_tokens for the single report request. Worst case stays under the ₹2 budget at Claude list prices. */
const REPORT_TOKENS: Record<ContentTier, number> = { match: 2600, single: 2000 }; // deeper paragraphs (15 Dec); Gemini Flash list price keeps this well under ₹2
const REPORT_DEADLINE_MS = Number(process.env.WRITER_REPORT_DEADLINE_MS ?? 55_000); // 429 backoff + one validation retry must fit; then the rule-based report

/** Put real labels back into a validated report part. */
function personalizePart(p: PartOut, L: Labels): PartOut {
  const t = (x: string) => personalize(x, L);
  return {
    sections: p.sections.map((s) => ({ ...s, paragraphs: s.paragraphs.map((x) => ({ ...x, text: t(x.text) })) })),
    verdict: p.verdict ? { ...p.verdict, text: t(p.verdict.text) } : undefined,
    story: p.story?.map((x) => ({ ...x, title: t(x.title), body: t(x.body) })),
  };
}

/** The whole report in ONE request; validated; one retry on rejection; else the rule-based report. */
export async function buildReport(row: CheckRow, tier: ContentTier): Promise<Report> {
  const L = labelsFor(row);
  const rel = relOf(row.mode);
  const facts = factPool(row.result, L, tier);
  const rules = () => assembleReport(tier, tier === "single" ? fallbackSingle(row.result, facts, L) : fallbackMatch(row.result, facts, L), facts, row.result, false);
  if (!aiAvailable()) return rules();

  const { prompt, schema, spec, facts: af } = reportPrompt(row.result, tier, rel);
  const ids = new Set(af.map((f) => f.id));
  const deadline = Date.now() + REPORT_DEADLINE_MS;
  const base = {
    mode: "report" as const, logKind: `report_${tier}`, checkId: row.id, kind: "report" as const, deadline,
    prompt, schema, maxTokens: REPORT_TOKENS[tier], timeoutMs: 40_000, effort: "low" as const, tier: "mid" as const,
  };
  let r = await callJSON(base);
  let v = r.data ? validatePart(r.data, spec, ids, af) : null;
  if ((v && !v.ok) || r.error === "bad_json" || r.error === "max_tokens") {
    if (v && !v.ok) await noteRejected(row.id, base.logKind, v.errors.join("; "));
    const worst = costInr(r.model, r.tokensIn + 300, base.maxTokens);
    if (Date.now() + 6000 < deadline && r.costInr + worst <= BUDGET_INR.report) {
      r = await callJSON({ ...base, retryNote: v && !v.ok ? v.errors.slice(0, 10).join("; ") : "the answer was not complete valid JSON for the schema; keep it shorter" });
      v = r.data ? validatePart(r.data, spec, ids, af) : null;
      if (v && !v.ok) await noteRejected(row.id, base.logKind, v.errors.join("; "));
    }
  }
  if (!v?.ok) {
    console.warn(`[writer] ${row.id} report_${tier}: rule-based (${r.skipped ?? r.error ?? (v && !v.ok ? `rejected: ${v.errors.slice(0, 3).join("; ")}` : "empty")})`);
    return rules();
  }
  const rep = assembleReport(tier, [personalizePart(v.part, L)], facts, row.result, true);
  return reportCitesValid(rep, facts) ? rep : rules();
}

export type ReportState = { status: "generating" } | { status: "ready"; report: Report; firstServe: boolean };

/**
 * Generate once per (check, content tier), cached in check_reports. The caller that wins the row runs the
 * writer; everyone else sees "generating" and polls. Without an API key the rule-based report is instant.
 */
export async function getReport(row: CheckRow, tier: TierId, background: (fn: () => Promise<unknown>) => void, markServed = true): Promise<ReportState> {
  const ct = toContent(tier);
  const ready = await readReady(row.id, ct, markServed);
  if (ready) return ready;
  const claimed = await q(
    `insert into check_reports(check_id, tier, status) values ($1,$2,'generating')
     on conflict (check_id, tier) do update set started_at=now()
       where check_reports.status='generating' and check_reports.started_at < now() - ($3 || ' milliseconds')::interval
     returning check_id`,
    [row.id, ct, String(STALE_GENERATING_MS)],
  );
  if (!claimed.length) return { status: "generating" };
  const run = () => once(`report:${row.id}:${ct}`, async () => {
    try {
      const rep = { ...(await buildReport(row, ct)), v: REPORT_V };
      await q(`update check_reports set status='ready', content=$3, ai=$4, model=$5, ready_at=now() where check_id=$1 and tier=$2`,
        [row.id, ct, rep, rep.ai, rep.ai ? modelFor("report") : "rules"]);
    } catch (e) {
      console.error("[writer] report failed", row.id, e);
      await q(`delete from check_reports where check_id=$1 and tier=$2 and status='generating'`, [row.id, ct]);
    }
  });
  if (!aiAvailable()) {
    await run();
    return (await readReady(row.id, ct, markServed)) ?? { status: "generating" };
  }
  background(run);
  return { status: "generating" };
}

async function readReady(id: string, ct: ContentTier, mark: boolean): Promise<ReportState | null> {
  const rows = await q<{ content: Report; first: boolean }>(
    `with r as (select content, served_at from check_reports where check_id=$1 and tier=$2 and status='ready'),
          s as (update check_reports set served_at=now() where $3 and check_id=$1 and tier=$2 and status='ready' and served_at is null returning 1)
     select content, (select count(*) from s) > 0 as first from r`,
    [id, ct, mark],
  );
  const rep = rows[0]?.content;
  if (rep && staleReport(rep)) {
    // written before the 16 Dec language/structure rules (rule-based banks, or Hinglish): write it again once
    await q(`delete from check_reports where check_id=$1 and tier=$2 and status='ready'`, [id, ct]);
    return null;
  }
  return rows[0] ? { status: "ready", report: rows[0].content, firstServe: rows[0].first } : null;
}

/** Report content version: 2 = English-only, structured fallback (16 Dec). */
export const REPORT_V = 2;
function staleReport(r: Report): boolean {
  if ((r.v ?? 1) >= REPORT_V) return false;
  if (!r.ai) return true;
  const text = [r.verdict, ...r.sections.flatMap((s) => s.paragraphs.map((p) => p.text)), ...r.story.map((x) => `${x.title} ${x.body}`)].join(" ");
  return englishProblems(text, false).length > 0;
}

/** Kick off report generation right after payment so it is ready (≤ 8s) by the time the client asks. */
export async function prewarmReport(checkId: string, tier: TierId, background: (fn: () => Promise<unknown>) => void) {
  const { getCheck } = await import("../checks");
  const row = await getCheck(checkId);
  if (row) await getReport(row, tier, background, false).catch((e) => console.error("prewarm", e));
}
