import "server-only";
/**
 * "Your 2027" written by the AI from the computed year (engine /v2/year) + the user's own answers (focus, status, love,
 * lesson). No name, no birth data: only transit houses counted from the Moon (with Ashtakavarga support and vedha),
 * Shani phases, ingresses, retrogrades and dasha lords. Free part (fast model): headline + 4 slow-graha themes + best /
 * toughest month. Paid part (report model, owner only): all 12 months, with the month's pratyantardasha and the
 * Guru+Shani double transit from the lagna when the birth time is known. Every field cites fact ids (Y.*), is
 * validated (cites, specificity, no digits, no Western signs, banned topics) and cached in years.copy as plain text.
 */
import { BANNED } from "../copy/id-lines";
import { q } from "../db";
import type { Answers, EngineYear, GrahaRow } from "../year/compose";
import { FOCUS_LABEL, GRAHA_HI, MONTH_NAMES } from "../year/lines";
import { aiAvailable, callJSON } from "./ai";
import { GLOSSARY, isSpecific, styleProblems } from "./jyotish";

export type YearCopy = {
  free?: { headline: string; themes: Record<string, string>; best: string; toughest: string };
  months?: string[];
};
type Row = { id: string; data: EngineYear; answers: Answers; copy?: YearCopy | null };
export type YFact = { id: string; text: string };

const ORD = (n: number) => `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`;
const HOUSE_EN: Record<number, string> = {
  1: "self, body-energy and confidence", 2: "family, speech and saving habits", 3: "courage, effort, content and siblings",
  4: "home, mother and peace of mind", 5: "love, creativity and study", 6: "routine, work grind and competition",
  7: "partnerships and relationships", 8: "sudden change, secrets and deep research", 9: "luck, teachers, long trips and beliefs",
  10: "career, work and public image", 11: "friends, network and big wishes", 12: "letting go, sleep, spending and abroad",
};
const STATUS: Record<string, string> = { student: "a student", working: "working", figuring: "figuring things out" };
const LESSON: Record<string, string> = { patience: "patience", letting_go: "letting go", saying_no: "saying no", trusting_me: "trusting themselves", showing_up: "showing up" };

/** Ashtakavarga support in words (the year copy has no digits): 5+ strong, 4 fair, 3 thin, 0-2 very thin (of 8). */
function support(r: GrahaRow): string {
  if (r.bindus == null) return "";
  const w = r.bindus >= 5 ? "strong" : r.bindus === 4 ? "fair" : r.bindus === 3 ? "thin" : "very thin";
  return `, ${w} Ashtakavarga support (${r.bindus} bindu${r.bindus === 1 ? "" : "s"})`;
}
function rowLine(g: string, r: GrahaRow): string {
  const verdict = r.vedha_by ? `good house but blocked by ${GRAHA_HI[r.vedha_by]} (vedha)` : r.good ? "good house for it" : "testing house for it";
  return `${GRAHA_HI[g]} in ${r.rashi}, ${ORD(r.house)} from Chandra (${HOUSE_EN[r.house]}): ${verdict}${support(r)}${r.retrograde ? ", vakri" : ""}`;
}
/** A month's drivers, biggest first (Ashtakavarga-weighted effect when present). */
function drivers(m: EngineYear["months"][number], n = 4): [string, GrahaRow][] {
  const W: Record<string, number> = { Saturn: 3, Jupiter: 3, Rahu: 2, Ketu: 1.5, Mars: 1.5, Sun: 1, Venus: 1, Mercury: 1 };
  return (Object.entries(m.grahas) as [string, GrahaRow][])
    .sort(([a, x], [b, y]) => W[b] * Math.abs(y.av_effect ?? y.effect) - W[a] * Math.abs(x.av_effect ?? x.effect)).slice(0, n);
}
const SHANI: Record<string, string> = {
  sade_sati_rising: "Sade Sati, first phase (Shani 12th from Chandra)", sade_sati_peak: "Sade Sati, peak phase (Shani on Chandra)",
  sade_sati_setting: "Sade Sati, last phase (Shani 2nd from Chandra)", kantaka_shani: "Kantaka Shani / Dhaiya (Shani 4th from Chandra)",
  ashtama_shani: "Ashtama Shani / Dhaiya (Shani 8th from Chandra)",
};

/**
 * Pure: the year as cited facts. `paid` adds per-month pratyantardasha and lagna double transit (owner-only detail).
 * Dasha DATES never go in (they pin the birth Moon; the free copy is public): lords and month names only.
 */
export function yearFacts(y: EngineYear, a: Answers, paid: boolean): YFact[] {
  const F: YFact[] = [];
  F.push({ id: "Y.moon", text: `Natal Chandra in ${y.moon.rashi}, ${y.moon.nakshatra} nakshatra. All houses below are counted from Chandra (classical Gochar)${y.weighting === "ashtakavarga" ? ", weighted by the natal Ashtakavarga" : ""}.` });
  const ans = [`focus for 2027: ${FOCUS_LABEL[a.focus] ?? a.focus}`, a.status && STATUS[a.status] ? `life stage: ${STATUS[a.status]}` : "",
    a.life && a.life !== "skip" ? `love status: ${a.life}` : "", a.lesson ? `2026 taught them: ${LESSON[a.lesson] ?? a.lesson.replace("_", " ")}` : ""].filter(Boolean);
  F.push({ id: "Y.answers", text: `The reader's own answers: ${ans.join("; ")}.` });
  const why = (i: number) => drivers(y.months[i], 2).map(([g, r]) => rowLine(g, r)).join("; ");
  F.push({ id: "Y.shape", text: `Overall 2027: ${y.year_band}. Best month ${MONTH_NAMES[y.best_month - 1]} (${why(y.best_month - 1)}). Toughest month ${MONTH_NAMES[y.toughest_month - 1]} (${why(y.toughest_month - 1)}).` });
  for (const g of ["Jupiter", "Saturn", "Rahu", "Ketu"]) {
    const d = y.dominant[g];
    const row = y.months.find((m) => m.grahas[g]?.house === d.house)?.grahas[g];
    const moves = y.ingresses.filter((x) => x.graha === g).map((x) => `enters ${x.to} (${ORD(x.house_from_moon)} from Chandra) in ${MONTH_NAMES[Number(x.date.slice(5, 7)) - 1]}`);
    const rx = y.retrogrades.filter((r) => r.graha === g).map((r) => `vakri from ${MONTH_NAMES[Number(r.start.slice(5, 7)) - 1]}${r.end ? ` to ${MONTH_NAMES[Number(r.end.slice(5, 7)) - 1]}` : ""}`);
    F.push({ id: `Y.${g.toLowerCase()}`, text: `${GRAHA_HI[g]} spends ${d.months} months ${ORD(d.house)} from Chandra (${HOUSE_EN[d.house]})${row ? ` in ${row.rashi}` : ""}: ${d.good ? "classically favourable" : "classically testing"}${row ? support(row) : ""}.${moves.length ? ` ${GRAHA_HI[g]} ${moves.join("; ")}.` : ""}${rx.length ? ` ${rx.join("; ")}.` : ""}` });
  }
  const phases = [...new Set(y.sade_sati.by_month.filter(Boolean) as string[])];
  if (phases.length) {
    F.push({ id: "Y.shani_phase", text: phases.map((p) => `${SHANI[p] ?? p}: ${y.sade_sati.by_month.map((x, i) => (x === p ? MONTH_NAMES[i] : null)).filter(Boolean).join(", ")}`).join(". ") + "." });
  }
  const lords = [...new Set(y.dasha.map((d) => `${GRAHA_HI[d.maha]} Mahadasha with ${GRAHA_HI[d.antar]} Antardasha`))];
  if (lords.length) F.push({ id: "Y.dasha", text: `Vimshottari periods running in 2027 (in order): ${lords.join(", then ")}${y.approximate_dasha ? " (approximate: birth time unknown)" : ""}.` });
  const bud = y.retrogrades.filter((r) => r.graha === "Mercury" || r.graha === "Venus" || r.graha === "Mars")
    .map((r) => `${GRAHA_HI[r.graha]} vakri ${MONTH_NAMES[Number(r.start.slice(5, 7)) - 1]}${r.end ? `-${MONTH_NAMES[Number(r.end.slice(5, 7)) - 1]}` : ""}`);
  if (bud.length) F.push({ id: "Y.retro", text: `Fast-graha retrogrades: ${bud.join("; ")}.` });
  if (paid && y.lagna?.double_transit?.length) {
    F.push({ id: "Y.lagna", text: `Birth time known. Guru+Shani double transit from the LAGNA (an area switches on when both touch it): ${y.lagna.double_transit.slice(0, 4).map((d) => `${ORD(d.house)} house (${HOUSE_EN[d.house]}) in ${d.months.map((m) => MONTH_NAMES[m - 1].slice(0, 3)).join(", ")}`).join("; ")}.` });
  }
  y.months.forEach((m, i) => {
    const moves = y.ingresses.filter((x) => Number(x.date.slice(5, 7)) === i + 1).map((x) => `${GRAHA_HI[x.graha]} enters ${x.to} (${ORD(x.house_from_moon)} from Chandra)`);
    const extra = [
      m.shani ? SHANI[m.shani] : "",
      moves.length ? `this month: ${moves.join(", ")}` : "",
      paid && m.dasha ? `running ${GRAHA_HI[m.dasha.maha]}-${GRAHA_HI[m.dasha.antar]} with ${GRAHA_HI[m.dasha.pratyantar]} pratyantardasha` : "",
      paid && m.lagna?.double_transit?.length ? `double transit on ${m.lagna.double_transit.map(ORD).join(", ")} from lagna` : "",
    ].filter(Boolean);
    F.push({ id: `Y.m${String(i + 1).padStart(2, "0")}`, text: `${MONTH_NAMES[i]}: ${m.band}. Drivers: ${drivers(m).map(([g, r]) => rowLine(g, r)).join("; ")}${extra.length ? `. ${extra.join(". ")}` : ""}.` });
  });
  return F;
}

const lines = (F: YFact[]) => F.map((f) => `${f.id} | ${f.text}`).join("\n");

const RULES = `Second person ("you"). Indian names only (grahas, rashis, nakshatras). NO digits, no dates, no Western sign names.
No promises or predictions about health, money amounts, marriage, breakups, exam results or jobs: talk about focus, energy, timing and what to lean into.
Read everything through the reader's own answers (fact Y.answers): their focus area, life stage, love status and what 2026 taught them. Name that link plainly ("for your career focus, ...").
Each line: name the graha and the house from Chandra (or the dasha / Shani phase) from a cited fact, say in a few words why it matters classically (good or testing house, Ashtakavarga support, vedha, vakri), then what to actually do. Mention Ashtakavarga support in words ("strong support", "thin support"), never the bindu number.`;

const ITEM = { type: "object", additionalProperties: false, required: ["text", "cites"],
  properties: { text: { type: "string" }, cites: { type: "array", items: { type: "string" } } } } as const;
const FREE_SCHEMA = {
  type: "object", additionalProperties: false, required: ["headline", "jupiter", "saturn", "rahu", "ketu", "best", "toughest"],
  properties: { headline: ITEM, jupiter: ITEM, saturn: ITEM, rahu: ITEM, ketu: ITEM, best: ITEM, toughest: ITEM },
} as const;
const MONTHS_SCHEMA = {
  type: "object", additionalProperties: false, required: ["months"],
  properties: { months: { type: "array", minItems: 12, maxItems: 12, items: ITEM } },
} as const;

export function yearFreePrompt(y: EngineYear, a: Answers): { prompt: string; facts: YFact[] } {
  const facts = yearFacts(y, a, false);
  return { facts, prompt: `TASK: the free part of someone's "Your 2027", from Vedic Gochar (transits counted from their birth Chandra). ${RULES}
Write JSON, each field = {"text", "cites"} with 1-3 fact ids:
- headline: one sentence, 10-22 words: the feel of their whole year for THEIR focus, naming the one graha or Shani phase that defines it (cite Y.shape or the graha fact, plus Y.answers).
- jupiter, saturn, rahu, ketu: one sentence each, 14-32 words: where that graha sits from Chandra most of the year, what that house means, how strong it is there (support / vedha / vakri), and one move for their focus. Cite Y.jupiter, Y.saturn, Y.rahu, Y.ketu (plus Y.shani_phase for Shani when present).
- best: one sentence, 14-32 words: why the best month is good (its drivers in Y.shape) and what to do with it.
- toughest: one sentence, 14-32 words: why the toughest month is hard and how to handle it, kindly.
${GLOSSARY}
FACTS (id | fact):
${lines(facts)}` };
}

export function yearMonthsPrompt(y: EngineYear, a: Answers): { prompt: string; facts: YFact[] } {
  const facts = yearFacts(y, a, true);
  return { facts, prompt: `TASK: someone's 2027 month by month, by Vedic Gochar. They paid for this: each month must be specific to its own facts and different from the others. ${RULES}
Write JSON: months = exactly 12 items, January to December, each {"text", "cites"}; text 28-60 words; cites MUST include that month's id (Y.m01 ... Y.m12), plus any of Y.answers, Y.dasha, Y.shani_phase, Y.lagna, Y.retro, Y.jupiter, Y.saturn, Y.rahu, Y.ketu it uses.
Each month: (1) its band in a word and the graha driving it, with its house from Chandra and why (support, vedha, vakri), (2) any ingress, Shani phase or pratyantardasha lord that month and its theme, (3) when Y.lagna exists and the month has a double transit, the house it switches on, (4) one concrete thing to do for their focus. Never repeat the same opening or the same advice twice.
${GLOSSARY}
FACTS (id | fact):
${lines(facts)}` };
}

/** Text of one cited item, or null with the reason pushed to `why`. */
function item(x: unknown, min: number, max: number, byId: Map<string, YFact>, why: string[], where: string, mustCite?: string): string | null {
  const o = x as { text?: unknown; cites?: unknown } | null;
  if (!o || typeof o.text !== "string" || !Array.isArray(o.cites) || !o.cites.length || o.cites.length > 4) { why.push(`${where}: text and 1-4 cites required`); return null; }
  const t = o.text.trim().replace(/\s+/g, " "), n = t.split(" ").length;
  if (n < min || n > max) { why.push(`${where}: ${n} words (want ${min}-${max})`); return null; }
  if (/\d/.test(t)) { why.push(`${where}: digits`); return null; }
  if (BANNED.test(t)) { why.push(`${where}: banned topic`); return null; }
  const sp = styleProblems(t);
  if (sp.length) { why.push(`${where}: ${sp.join(", ")}`); return null; }
  const cites = o.cites.map(String);
  if (!cites.every((c) => byId.has(c))) { why.push(`${where}: unknown cite`); return null; }
  if (mustCite && !cites.includes(mustCite)) { why.push(`${where}: must cite ${mustCite}`); return null; }
  const cited = cites.map((c) => byId.get(c)!).map((f) => ({ title: f.text, evidence: [] }));
  if (!isSpecific(t, cited)) { why.push(`${where}: too generic, name the graha / house / phase from the cited fact`); return null; }
  return t;
}

/** Pure validators (unit-tested). */
export function validateYearFree(d: unknown, facts: YFact[]): { ok: true; free: NonNullable<YearCopy["free"]> } | { ok: false; errors: string[] } {
  const byId = new Map(facts.map((f) => [f.id, f])), why: string[] = [];
  const o = (d ?? {}) as Record<string, unknown>;
  const headline = item(o.headline, 8, 26, byId, why, "headline"), best = item(o.best, 10, 36, byId, why, "best"), toughest = item(o.toughest, 10, 36, byId, why, "toughest");
  const themes = { Jupiter: item(o.jupiter, 10, 36, byId, why, "jupiter"), Saturn: item(o.saturn, 10, 36, byId, why, "saturn"),
    Rahu: item(o.rahu, 10, 36, byId, why, "rahu"), Ketu: item(o.ketu, 10, 36, byId, why, "ketu") };
  if (why.length || !headline || !best || !toughest || !Object.values(themes).every(Boolean)) return { ok: false, errors: why };
  return { ok: true, free: { headline, best, toughest, themes: themes as Record<string, string> } };
}

export function validateYearMonths(d: unknown, facts: YFact[]): { ok: true; months: string[] } | { ok: false; errors: string[] } {
  const byId = new Map(facts.map((f) => [f.id, f])), why: string[] = [];
  const list = (d as { months?: unknown[] } | null)?.months;
  if (!Array.isArray(list) || list.length !== 12) return { ok: false, errors: ["exactly 12 months"] };
  const months = list.map((m, i) => item(m, 22, 68, byId, why, MONTH_NAMES[i], `Y.m${String(i + 1).padStart(2, "0")}`));
  return why.length ? { ok: false, errors: why } : { ok: true, months: months as string[] };
}

const inflight = new Map<string, Promise<unknown>>();
function once<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const hit = inflight.get(key) as Promise<T> | undefined;
  if (hit) return hit;
  const p = fn().finally(() => setTimeout(() => inflight.delete(key), 60_000));
  inflight.set(key, p);
  return p;
}

async function save(id: string, patch: YearCopy) {
  await q(`update years set copy = coalesce(copy, '{}'::jsonb) || $2::jsonb where id = $1`, [id, JSON.stringify(patch)]);
}

export function generateYearFree(row: Row): Promise<YearCopy["free"] | null> {
  if (!aiAvailable()) return Promise.resolve(null);
  if (row.copy?.free) return Promise.resolve(row.copy.free);
  return once(`yfree:${row.id}`, async () => {
    const { prompt, facts } = yearFreePrompt(row.data, row.answers);
    let note: string | undefined;
    for (let attempt = 0; attempt < 2; attempt++) {
      const r = await callJSON({ mode: "free", logKind: "year_free", checkId: row.id, kind: "fast", prompt, schema: FREE_SCHEMA, maxTokens: 900, timeoutMs: 12000, retryNote: note });
      if (r.data) {
        const v = validateYearFree(r.data, facts);
        if (v.ok) { await save(row.id, { free: v.free }); return v.free; }
        note = v.errors.slice(0, 8).join("; ");
      }
      if (r.skipped) break;
    }
    return null;
  });
}

export function generateYearMonths(row: Row): Promise<string[] | null> {
  if (!aiAvailable()) return Promise.resolve(null);
  if (row.copy?.months?.length === 12) return Promise.resolve(row.copy.months);
  return once(`ymonths:${row.id}`, async () => {
    const { prompt, facts } = yearMonthsPrompt(row.data, row.answers);
    let note: string | undefined;
    for (let attempt = 0; attempt < 2; attempt++) {
      const r = await callJSON({ mode: "report", logKind: "year_months", checkId: row.id, kind: "report", prompt, schema: MONTHS_SCHEMA, maxTokens: 3200, timeoutMs: 45000, retryNote: note });
      if (r.data) {
        const v = validateYearMonths(r.data, facts);
        if (v.ok) { await save(row.id, { months: v.months }); return v.months; }
        note = v.errors.slice(0, 10).join("; ");
      }
      if (r.skipped) break;
    }
    return null;
  });
}

export const within = <T>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<null>((r) => setTimeout(() => r(null), ms))]);

