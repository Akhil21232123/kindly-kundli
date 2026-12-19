import "server-only";
/**
 * "Your year ahead" written by the AI from the computed year (engine /v2/year) + the user's own answers (focus, status, love,
 * lesson). No name, no birth data: only transit houses counted from the Moon (with Ashtakavarga support and vedha),
 * Shani phases, ingresses, retrogrades, dasha lords and (engine v6) the nine life areas and the travel verdict.
 *  - Free (fast model): headline, 4 slow-graha themes, best / toughest month, the two OPEN life areas
 *    ("What's possible" + "Where you can succeed") and one teaser hook per LOCKED area, written from that area's single
 *    hook fact (H.<area>, the computed hook line). The rest of a locked area is never sent to the model or the browser.
 *  - Paid areas (report model, owner only): all nine areas + the travel verdict sentence.
 *  - Paid months (report model): twelve months, each {happening, do, avoid}.
 * Every field cites fact ids (Y.*, A.*), is validated (cites, must name a graha / house / phase from its cited fact,
 * no digits, no Western names, no Hinglish, short sentences, no guarantees, banned topics) and cached in years.copy.
 */
import { BANNED } from "../copy/id-lines";
import { q } from "../db";
import { driversOf, type Answers, type EngineYear, type GrahaRow } from "../year/compose";
import { FOCUS_LABEL, GRAHA_HI, HOUSE, MONTH_NAMES, ORD, rowLine as factRow, supportWord } from "../year/lines";
import { AREA_ORDER, AREA_TITLE, areaHook, evidenceLine, monthSpan, natalLine, openAreas, STRENGTH_WORD, travelEvidence, travelHook, type EngineArea } from "../year/areas";
import { aiAvailable, callJSON } from "./ai";
import { englishProblems, GLOSSARY, isSpecific, styleProblems } from "./jyotish";

export type AreaText = { possible: string; succeed: string };
export type MonthText = { happening: string; do: string; avoid: string };
/**
 * Cached AI copy (years.copy). free: the public part (+ the two open areas). areas / travel: paid, all nine areas.
 * months: paid, twelve {happening, do, avoid} (older rows cached plain strings: those are rewritten).
 */
export type YearCopy = {
  free?: { headline: string; themes: Record<string, string>; best: string; toughest: string; areas?: Record<string, AreaText>; hooks?: Record<string, string> };
  areas?: Record<string, AreaText>;
  travel?: string;
  months?: (MonthText | string)[];
};
type Row = { id: string; data: EngineYear; answers: Answers; copy?: YearCopy | null };
export type YFact = { id: string; text: string };

const HOUSE_EN = (h: number) => HOUSE[h].area;
const STATUS: Record<string, string> = { student: "a student", working: "working", figuring: "figuring things out" };
const LESSON: Record<string, string> = { patience: "patience", letting_go: "letting go", saying_no: "saying no", trusting_me: "trusting themselves", showing_up: "showing up" };

/** A month's drivers, biggest first (Ashtakavarga-weighted effect when present). */
const drivers = (m: EngineYear["months"][number], n = 4) => driversOf(m, n);
const support = (r: GrahaRow) => { const w = supportWord(r.bindus, true); return w ? `, ${w}` : ""; };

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
  const ans = [`focus for the year ahead: ${FOCUS_LABEL[a.focus] ?? a.focus}`, a.status && STATUS[a.status] ? `life stage: ${STATUS[a.status]}` : "",
    a.life && a.life !== "skip" ? `love status: ${a.life}` : "", a.lesson ? `last year taught them: ${LESSON[a.lesson] ?? a.lesson.replace("_", " ")}` : ""].filter(Boolean);
  F.push({ id: "Y.answers", text: a.focus === "whole" && ans.length === 1 ? "The reader picked no focus: read the whole year evenly, every life area." : `The reader's own answers: ${ans.join("; ")}.` });
  const why = (i: number) => drivers(y.months[i], 2).map(([g, r]) => factRow(g, r, true)).join("; ");
  F.push({ id: "Y.shape", text: `Overall, the year ahead: ${y.year_band}. Best month ${MONTH_NAMES[y.best_month - 1]} (${why(y.best_month - 1)}). Toughest month ${MONTH_NAMES[y.toughest_month - 1]} (${why(y.toughest_month - 1)}).` });
  for (const g of ["Jupiter", "Saturn", "Rahu", "Ketu"]) {
    const d = y.dominant[g];
    const row = y.months.find((m) => m.grahas[g]?.house === d.house)?.grahas[g];
    const moves = y.ingresses.filter((x) => x.graha === g).map((x) => `enters ${x.to} (${ORD(x.house_from_moon)} from Chandra) in ${MONTH_NAMES[Number(x.date.slice(5, 7)) - 1]}`);
    const rx = y.retrogrades.filter((r) => r.graha === g).map((r) => `Vakri from ${MONTH_NAMES[Number(r.start.slice(5, 7)) - 1]}${r.end ? ` to ${MONTH_NAMES[Number(r.end.slice(5, 7)) - 1]}` : ""}`);
    F.push({ id: `Y.${g.toLowerCase()}`, text: `${GRAHA_HI[g]} spends ${d.months} months ${ORD(d.house)} from Chandra (${HOUSE_EN(d.house)})${row ? ` in ${row.rashi}` : ""}: ${d.good ? "classically favourable" : "classically testing"}${row ? support(row) : ""}.${moves.length ? ` ${GRAHA_HI[g]} ${moves.join("; ")}.` : ""}${rx.length ? ` ${rx.join("; ")}.` : ""}` });
  }
  const phases = [...new Set(y.sade_sati.by_month.filter(Boolean) as string[])];
  if (phases.length) {
    F.push({ id: "Y.shani_phase", text: phases.map((p) => `${SHANI[p] ?? p}: ${y.sade_sati.by_month.map((x, i) => (x === p ? MONTH_NAMES[i] : null)).filter(Boolean).join(", ")}`).join(". ") + "." });
  }
  const lords = [...new Set(y.dasha.map((d) => `${GRAHA_HI[d.maha]} Mahadasha with ${GRAHA_HI[d.antar]} Antardasha`))];
  if (lords.length) F.push({ id: "Y.dasha", text: `Vimshottari periods running in the year ahead (in order): ${lords.join(", then ")}${y.approximate_dasha ? " (approximate: birth time unknown)" : ""}.` });
  const bud = y.retrogrades.filter((r) => r.graha === "Mercury" || r.graha === "Venus" || r.graha === "Mars")
    .map((r) => `${GRAHA_HI[r.graha]} vakri ${MONTH_NAMES[Number(r.start.slice(5, 7)) - 1]}${r.end && r.end.slice(5, 7) !== r.start.slice(5, 7) ? `-${MONTH_NAMES[Number(r.end.slice(5, 7)) - 1]}` : ""}`);
  if (bud.length) F.push({ id: "Y.retro", text: `Fast-graha retrogrades: ${bud.join("; ")}.` });
  if (paid && y.lagna?.double_transit?.length) {
    F.push({ id: "Y.lagna", text: `Birth time known. Guru+Shani double transit from the LAGNA (an area switches on when both touch it): ${y.lagna.double_transit.slice(0, 4).map((d) => `${ORD(d.house)} house (${HOUSE_EN(d.house)}) in ${d.months.map((m) => MONTH_NAMES[m - 1].slice(0, 3)).join(", ")}`).join("; ")}.` });
  }
  y.months.forEach((m, i) => {
    const moves = y.ingresses.filter((x) => Number(x.date.slice(5, 7)) === i + 1).map((x) => `${GRAHA_HI[x.graha]} enters ${x.to} (${ORD(x.house_from_moon)} from Chandra)`);
    const extra = [
      m.shani ? SHANI[m.shani] : "",
      moves.length ? `this month: ${moves.join(", ")}` : "",
      paid && m.dasha ? `running ${GRAHA_HI[m.dasha.maha]}-${GRAHA_HI[m.dasha.antar]} with ${GRAHA_HI[m.dasha.pratyantar]} pratyantardasha` : "",
      paid && m.lagna?.double_transit?.length ? `double transit on ${m.lagna.double_transit.map(ORD).join(", ")} from lagna` : "",
    ].filter(Boolean);
    F.push({ id: `Y.m${String(i + 1).padStart(2, "0")}`, text: `${MONTH_NAMES[i]}: ${m.band}. Drivers: ${drivers(m).map(([g, r]) => factRow(g, r, true)).join("; ")}${extra.length ? `. ${extra.join(". ")}` : ""}.` });
  });
  return F;
}

const lines = (F: YFact[]) => F.map((f) => `${f.id} | ${f.text}`).join("\n");

/** Engine v6 life areas as cited facts (A.<key>, A.travel). Only the given keys (free: the two open areas). */
export function areaFacts(y: EngineYear, keys: readonly string[], paid = false): YFact[] {
  const F: YFact[] = [];
  for (const k of keys) {
    const a = y.areas?.find((x) => x.key === k);
    if (!a) continue;
    F.push({ id: `A.${k}`, text: areaText(a, paid) });
    if (k === "travel" && y.travel) {
      const t = y.travel;
      const verdict = t.verdict === "abroad" ? `a real window for travel ABROAD in ${monthSpan(t.abroad_months)}`
        : t.verdict === "long" ? `no clear window for going abroad; a window for a LONG JOURNEY in ${monthSpan(t.long_months)}`
          : t.verdict === "short" ? `no clear window for abroad or a long journey; mostly SHORT TRIPS, best in ${monthSpan(t.short_months)}`
            : "no clear travel window";
      F.push({ id: "A.travel_verdict", text: `Travel verdict for the year ahead (computed): ${verdict}.${t.short_months.length && t.verdict !== "short" ? ` Short trips are easiest in ${monthSpan(t.short_months)}.` : ""} ${travelEvidence(t).join(" ")}${t.approximate ? " Birth time unknown: read from Chandra, less exact." : ""}` });
    }
  }
  return F;
}
function areaText(a: EngineArea, paid: boolean): string {
  const named = new Set<string>();
  const ev = a.evidence.slice(0, 6).map((e) => evidenceLine(e, named, paid)).join(" ");
  const natal = a.natal.map(natalLine).filter(Boolean).slice(0, 3).join(" ");
  return `${AREA_TITLE[a.key]}: ${STRENGTH_WORD[a.strength]} in the year ahead. Peak months: ${a.peak_months.length ? monthSpan(a.peak_months) : "none stands out"}. `
    + `Hard months: ${a.hard_months.length ? monthSpan(a.hard_months) : "none"}. Birth-chart promise: ${a.promise_word}. ${natal} Year evidence: ${ev}`;
}

const RULES = `LANGUAGE: very simple, normal English, like a kind older cousin talking. Short sentences (under eighteen words). Everyday words a fifteen-year-old knows. No poetry, no big words, no Hinglish, no Hindi sentences.
Jyotish words only where needed (graha names, rashi names, Gochar, Sade Sati, Dhaiya, vakri, vedha, dasha names, lagna, Chandra). Explain each one ONCE, the first time, in a few plain words: "Guru, the planet of growth and teachers"; "Shani, the planet of hard work"; "Rahu, the planet of big wants and foreign things"; "your Chandra rashi, the sign your mind runs on". Never Western planet or sign names. Houses in words: "your tenth house" (no digits).
NO digits at all, no dates, no percentages. Months by name.
No promises and no predictions of health, money amounts, marriage, breakups, exam results or job offers. Never "will definitely", "guaranteed", "for sure". Say what is possible, where the support is, and what to do.
Follow fact Y.answers: if the reader gave a focus, life stage or love status, read the year through it and name that link plainly when it fits ("for your studies, ..."); if not, read the whole year evenly.
Every line names the graha and the house (or the dasha, Shani phase or double transit) from a cited fact, says simply why it matters, then what to do. Say Ashtakavarga support in words ("strong support in your chart"), never the number.`;

const ITEM = { type: "object", additionalProperties: false, required: ["text", "cites"],
  properties: { text: { type: "string" }, cites: { type: "array", items: { type: "string" } } } } as const;
const AREA_ITEM = { type: "object", additionalProperties: false, required: ["possible", "succeed", "cites"],
  properties: { possible: { type: "string" }, succeed: { type: "string" }, cites: { type: "array", items: { type: "string" } } } } as const;
const MONTH_ITEM = { type: "object", additionalProperties: false, required: ["happening", "do", "avoid", "cites"],
  properties: { happening: { type: "string" }, do: { type: "string" }, avoid: { type: "string" }, cites: { type: "array", items: { type: "string" } } } } as const;
const areaProps = (keys: readonly string[]) => Object.fromEntries(keys.map((k) => [k, AREA_ITEM]));
export const freeSchema = (open: readonly string[], locked: readonly string[] = []) => ({
  type: "object", additionalProperties: false, required: ["headline", "jupiter", "saturn", "rahu", "ketu", "best", "toughest", ...(open.length ? ["areas"] : []), ...(locked.length ? ["hooks"] : [])],
  properties: { headline: ITEM, jupiter: ITEM, saturn: ITEM, rahu: ITEM, ketu: ITEM, best: ITEM, toughest: ITEM,
    ...(open.length ? { areas: { type: "object", additionalProperties: false, required: [...open], properties: areaProps(open) } } : {}),
    ...(locked.length ? { hooks: { type: "object", additionalProperties: false, required: [...locked], properties: Object.fromEntries(locked.map((k) => [k, ITEM])) } } : {}) },
});
export const areasSchema = (keys: readonly string[], travel: boolean) => ({
  type: "object", additionalProperties: false, required: ["areas", ...(travel ? ["travel"] : [])],
  properties: { areas: { type: "object", additionalProperties: false, required: [...keys], properties: areaProps(keys) }, ...(travel ? { travel: ITEM } : {}) },
});
export const MONTHS_SCHEMA = {
  type: "object", additionalProperties: false, required: ["months"],
  properties: { months: { type: "array", minItems: 12, maxItems: 12, items: MONTH_ITEM } },
} as const;

const AREA_HOW = `For each life area write:
  "possible" (two to four short sentences, thirty to seventy-five words): what is possible in this area in the year ahead, from its A.<area> fact: the strength word, the graha and house that drive it and when, any dasha or double transit, and the hard stretch if there is one.
  "succeed" (one or two short sentences, twelve to forty-five words): where exactly they can succeed or grow in this area, and the best months by name. Concrete and practical, through their answers.
  cites: the area's own id (A.<area>), plus Y.answers or any Y.* fact you use.`;

export const openFor = (y: EngineYear, a: Answers): string[] => (y.areas?.length ? openAreas(y.areas, a.focus, a.status) : []);
/** The locked areas of the free view that have a hook fact. */
export const lockedFor = (y: EngineYear, a: Answers): string[] => {
  const open = openFor(y, a);
  return AREA_ORDER.filter((k) => !open.includes(k) && y.areas?.some((x) => x.key === k) && !!hookFact(y, k, open));
};
/**
 * A locked area's single hook fact: the computed hook line (travel: the window line when there is one), the same line
 * the free view shows (compose.ts: same order, same de-duplication). Nothing else.
 */
function hookFact(y: EngineYear, k: string, open: readonly string[]): string | null {
  const used = new Set<string>();
  for (const key of AREA_ORDER) {
    const a = y.areas?.find((x) => x.key === key);
    if (!a || open.includes(key)) continue;
    const t = (key === "travel" && y.travel ? travelHook(y.travel) : null) ?? areaHook(a, used);
    if (key === k) return t;
  }
  return null;
}
export function hookFacts(y: EngineYear, keys: readonly string[], open: readonly string[]): YFact[] {
  return keys.map((k) => ({ id: `H.${k}`, text: `${AREA_TITLE[k as keyof typeof AREA_TITLE]} (locked in the free view; this is the ONLY fact you may use): ${hookFact(y, k, open)}` }));
}

export function yearFreePrompt(y: EngineYear, a: Answers): { prompt: string; facts: YFact[]; open: string[]; locked: string[] } {
  const open = openFor(y, a), locked = lockedFor(y, a);
  const facts = [...yearFacts(y, a, false), ...areaFacts(y, open), ...hookFacts(y, locked, open)];
  return { facts, open, locked, prompt: `TASK: the free part of someone's "Your year ahead", from Vedic Gochar (transits counted from their birth Chandra). ${RULES}
Write JSON, each field = {"text", "cites"} with 1-3 fact ids:
- headline: one sentence, ten to twenty-two words: the feel of their whole year for THEIR focus, naming the one graha or Shani phase that defines it (cite Y.shape or the graha fact, plus Y.answers).
- jupiter, saturn, rahu, ketu: one or two short sentences each, fourteen to thirty-two words: where that graha sits from Chandra most of the year, what that house is about in life, how strong it is there (support / vedha / vakri), and one move for their focus. Cite Y.jupiter, Y.saturn, Y.rahu, Y.ketu (plus Y.shani_phase for Shani when present).
- best: fourteen to thirty-two words: why the best month is good (its drivers in Y.shape) and what to do with it.
- toughest: fourteen to thirty-two words: why the toughest month is hard and how to handle it, kindly.
${open.length ? `- areas: an object with exactly these life areas: ${open.join(", ")}. ${AREA_HOW}${open.includes("travel") ? `\n  For travel, say plainly what A.travel_verdict says (a real window to go abroad, a long trip, or mostly short trips) and when; cite A.travel_verdict too.` : ""}` : ""}
${locked.length ? `- hooks: an object with exactly these locked life areas: ${locked.join(", ")}. Each = {"text", "cites"}: ONE sentence, twelve to thirty-two words, that makes the reader curious to read the rest. It must say only what its H.<area> fact says (the graha, the house and what that house is about, the months), in vivid but plain words, and explain any Jyotish word. Do NOT say what it means for them, do NOT give advice, and do NOT add anything that is not in the H fact: that is the paid part. No questions, no "unlock", no hype, no fear. cites: exactly ["H.<area>"].` : ""}
${GLOSSARY}
FACTS (id | fact):
${lines(facts)}` };
}

/** Paid: all nine life areas + the travel verdict sentence. */
export function yearAreasPrompt(y: EngineYear, a: Answers): { prompt: string; facts: YFact[]; keys: string[]; travel: boolean } {
  const keys = AREA_ORDER.filter((k) => y.areas?.some((x) => x.key === k));
  const travel = !!y.travel;
  const facts = [...yearFacts(y, a, true).filter((f) => !/^Y\.m\d/.test(f.id)), ...areaFacts(y, keys, true)];
  return { facts, keys, travel, prompt: `TASK: the paid "Your year ahead" life-area reading. They paid for this: be detailed, specific and different for every area. ${RULES}
Write JSON:
- areas: an object with exactly these keys: ${keys.join(", ")}. ${AREA_HOW}
  Never repeat the same opening, sentence or advice across areas.${travel ? `
- travel: {"text", "cites"}, twenty to fifty-five words, citing A.travel_verdict: say PLAINLY whether the year ahead shows a real window to travel abroad, a window for a long trip, or mostly short trips, and in which months, and the planet or dasha behind it. If there is no abroad window, say so kindly and say what kind of travel does show up.` : ""}
${GLOSSARY}
FACTS (id | fact):
${lines(facts)}` };
}

export function yearMonthsPrompt(y: EngineYear, a: Answers): { prompt: string; facts: YFact[] } {
  const facts = yearFacts(y, a, true);
  return { facts, prompt: `TASK: someone's year ahead month by month, by Vedic Gochar. They paid for this: each month must be specific to its own facts and different from the others. ${RULES}
Write JSON: months = exactly 12 items, January to December, each {"happening", "do", "avoid", "cites"}; cites MUST include that month's id (Y.m01 ... Y.m12), plus any of Y.answers, Y.dasha, Y.shani_phase, Y.lagna, Y.retro, Y.jupiter, Y.saturn, Y.rahu, Y.ketu it uses.
- happening (twenty-two to sixty words): what is going on this month and why: its band in a word, the graha driving it with its house from Chandra (and support, vedha or vakri), any graha changing sign, Shani phase or pratyantardasha lord, and when Y.lagna lists a double transit that month, the house it switches on.
- do (six to twenty-eight words): one or two concrete things to do this month, for their focus and life stage.
- avoid (five to twenty-four words): one or two concrete things to avoid this month, tied to the testing graha or house.
Never repeat the same opening or the same advice twice.
${GLOSSARY}
FACTS (id | fact):
${lines(facts)}` };
}

const GUARANTEE = /(?<!\b(?:not|never|no|nothing is|isn't|is not|aren't|without|not a|never a|no single|not any)\s)\b(will definitely|definitely will|guarantee\w*|for sure|certainly will|no doubt you will|bound to)\b/i; // "nothing is guaranteed" is the honest caveat, not a promise
/** Plain English: no sentence over thirty words (owner: short sentences, everyday words). */
function plainProblems(t: string): string[] {
  const long = t.split(/(?<=[.!?])\s+/).find((x) => x.split(/\s+/).length > 30);
  return long ? [`sentence too long (${long.split(/\s+/).length} words): split it`] : [];
}

/** Checks one text against the shared rules; null + reason pushed to `why` when it fails. */
function check(t: string, min: number, max: number, why: string[], where: string): string | null {
  t = t.trim().replace(/\s+/g, " ");
  const n = t.split(" ").length;
  if (n < min || n > max) { why.push(`${where}: ${n} words (want ${min}-${max})`); return null; }
  if (/\d/.test(t)) { why.push(`${where}: digits`); return null; }
  if (BANNED.test(t)) { why.push(`${where}: banned topic`); return null; }
  if (GUARANTEE.test(t)) { why.push(`${where}: no guarantees ("${t.match(GUARANTEE)?.[0]}")`); return null; }
  const sp = [...styleProblems(t), ...englishProblems(t), ...plainProblems(t)];
  if (sp.length) { why.push(`${where}: ${sp.join(", ")}`); return null; }
  return t;
}
function citesOk(o: { cites?: unknown }, byId: Map<string, YFact>, why: string[], where: string, mustCite?: string): YFact[] | null {
  if (!Array.isArray(o.cites) || !o.cites.length || o.cites.length > 4) { why.push(`${where}: 1-4 cites required`); return null; }
  const cites = o.cites.map(String);
  if (!cites.every((c) => byId.has(c))) { why.push(`${where}: unknown cite`); return null; }
  if (mustCite && !cites.includes(mustCite)) { why.push(`${where}: must cite ${mustCite}`); return null; }
  return cites.map((c) => byId.get(c)!);
}
const specific = (t: string, cited: YFact[]) => isSpecific(t, cited.map((f) => ({ title: f.text, evidence: [] })));

/** Text of one cited item, or null with the reason pushed to `why`. */
function item(x: unknown, min: number, max: number, byId: Map<string, YFact>, why: string[], where: string, mustCite?: string): string | null {
  const o = x as { text?: unknown; cites?: unknown } | null;
  if (!o || typeof o.text !== "string") { why.push(`${where}: text and 1-4 cites required`); return null; }
  const cited = citesOk(o, byId, why, where, mustCite);
  if (!cited) return null;
  const t = check(o.text, min, max, why, where);
  if (!t) return null;
  if (!specific(t, cited)) { why.push(`${where}: too generic, name the graha / house / phase from the cited fact`); return null; }
  return t;
}

function areaItem(x: unknown, key: string, byId: Map<string, YFact>, why: string[]): AreaText | null {
  const o = x as { possible?: unknown; succeed?: unknown; cites?: unknown } | null;
  if (!o || typeof o.possible !== "string" || typeof o.succeed !== "string") { why.push(`${key}: possible, succeed and cites required`); return null; }
  const cited = citesOk(o, byId, why, key, `A.${key}`);
  if (!cited) return null;
  const possible = check(o.possible, 24, 80, why, `${key}.possible`), succeed = check(o.succeed, 10, 48, why, `${key}.succeed`);
  if (!possible || !succeed) return null;
  if (!specific(possible, cited)) { why.push(`${key}.possible: too generic, name the graha / house / dasha from A.${key}`); return null; }
  return { possible, succeed };
}

const TRAVEL_WORDS: Record<string, RegExp> = { abroad: /\b(abroad|foreign|overseas|another country)\b/i, long: /\blong (trip|journey)/i, short: /\bshort trips?\b/i, quiet: /\b(quiet|no clear)\b/i };
/** The travel sentence must state the computed verdict and name a window month when there is one. */
function travelOk(t: string, y: EngineYear, why: string[], where: string): boolean {
  const tr = y.travel;
  if (!tr) return true;
  if (!TRAVEL_WORDS[tr.verdict].test(t)) { why.push(`${where}: say plainly the travel verdict (${tr.verdict})`); return false; }
  const ms = tr.verdict === "abroad" ? tr.abroad_months : tr.verdict === "long" ? tr.long_months : tr.short_months;
  if (ms.length && ms.length < 12 && !ms.some((m) => t.includes(MONTH_NAMES[m - 1]))) { why.push(`${where}: name the window month(s) from A.travel_verdict`); return false; }
  if (tr.verdict !== "abroad" && /\b(you can|you will|window to) (go|travel) abroad\b/i.test(t)) { why.push(`${where}: no abroad window in the facts`); return false; }
  return true;
}

/** Pure validators (unit-tested). `y` lets the travel area be checked against the computed verdict. */
export function validateYearFree(d: unknown, facts: YFact[], open: readonly string[] = [], y?: EngineYear, locked: readonly string[] = []): { ok: true; free: NonNullable<YearCopy["free"]> } | { ok: false; errors: string[] } {
  const byId = new Map(facts.map((f) => [f.id, f])), why: string[] = [];
  const o = (d ?? {}) as Record<string, unknown>;
  const headline = item(o.headline, 8, 26, byId, why, "headline"), best = item(o.best, 10, 36, byId, why, "best"), toughest = item(o.toughest, 10, 36, byId, why, "toughest");
  const themes = { Jupiter: item(o.jupiter, 10, 36, byId, why, "jupiter"), Saturn: item(o.saturn, 10, 36, byId, why, "saturn"),
    Rahu: item(o.rahu, 10, 36, byId, why, "rahu"), Ketu: item(o.ketu, 10, 36, byId, why, "ketu") };
  const areas: Record<string, AreaText> = {};
  const ao = (o.areas ?? {}) as Record<string, unknown>;
  for (const k of open) {
    const t = areaItem(ao[k], k, byId, why);
    if (t && k === "travel" && y && !travelOk(`${t.possible} ${t.succeed}`, y, why, "travel")) continue;
    if (t) areas[k] = t;
  }
  // locked-area hooks: one sentence each, citing ONLY that area's hook fact, never a travel window the facts lack
  const hooks: Record<string, string> = {};
  const ho = (o.hooks ?? {}) as Record<string, { cites?: unknown }>;
  for (const k of locked) {
    const x = ho[k];
    if (Array.isArray(x?.cites) && x.cites.some((c) => c !== `H.${k}`)) { why.push(`hook.${k}: cite only H.${k}`); continue; }
    const t = item(x, 10, 34, byId, why, `hook.${k}`, `H.${k}`);
    if (!t) continue;
    if (t.split(/(?<=[.!?])\s+/).length > 1) { why.push(`hook.${k}: one sentence only`); continue; }
    if (/\?|\bunlock\b/i.test(t)) { why.push(`hook.${k}: no questions, no "unlock"`); continue; }
    if (k === "travel" && y?.travel && y.travel.verdict !== "abroad" && /\b(abroad|foreign|overseas|another country)\b/i.test(t)) { why.push("hook.travel: no abroad window in the facts"); continue; }
    hooks[k] = t;
  }
  if (why.length || !headline || !best || !toughest || !Object.values(themes).every(Boolean)) return { ok: false, errors: why };
  return { ok: true, free: { headline, best, toughest, themes: themes as Record<string, string>, ...(open.length ? { areas } : {}), ...(locked.length ? { hooks } : {}) } };
}

export function validateYearAreas(d: unknown, facts: YFact[], keys: readonly string[], y: EngineYear): { ok: true; areas: Record<string, AreaText>; travel?: string } | { ok: false; errors: string[] } {
  const byId = new Map(facts.map((f) => [f.id, f])), why: string[] = [];
  const o = (d ?? {}) as { areas?: Record<string, unknown>; travel?: unknown };
  const areas: Record<string, AreaText> = {};
  for (const k of keys) { const t = areaItem(o.areas?.[k], k, byId, why); if (t) areas[k] = t; }
  // the area texts must not copy each other (owner: every area different)
  const starts = Object.values(areas).map((t) => t.possible.split(" ").slice(0, 4).join(" ").toLowerCase());
  if (new Set(starts).size < starts.length) why.push("areas: two areas open the same way; vary the openings");
  let travel: string | undefined;
  if (y.travel) {
    const t = item(o.travel, 16, 60, byId, why, "travel", "A.travel_verdict");
    if (t && travelOk(t, y, why, "travel")) travel = t;
  }
  return why.length ? { ok: false, errors: why } : { ok: true, areas, ...(travel ? { travel } : {}) };
}

export function validateYearMonths(d: unknown, facts: YFact[]): { ok: true; months: MonthText[] } | { ok: false; errors: string[] } {
  const byId = new Map(facts.map((f) => [f.id, f])), why: string[] = [];
  const list = (d as { months?: unknown[] } | null)?.months;
  if (!Array.isArray(list) || list.length !== 12) return { ok: false, errors: ["exactly 12 months"] };
  const months = list.map((m, i) => {
    const where = MONTH_NAMES[i], o = m as { happening?: unknown; do?: unknown; avoid?: unknown; cites?: unknown } | null;
    if (!o || typeof o.happening !== "string" || typeof o.do !== "string" || typeof o.avoid !== "string") { why.push(`${where}: happening, do, avoid and cites required`); return null; }
    const cited = citesOk(o, byId, why, where, `Y.m${String(i + 1).padStart(2, "0")}`);
    if (!cited) return null;
    const happening = check(o.happening, 18, 66, why, `${where}.happening`), dd = check(o.do, 5, 32, why, `${where}.do`), av = check(o.avoid, 4, 28, why, `${where}.avoid`);
    if (!happening || !dd || !av) return null;
    if (!specific(happening, cited)) { why.push(`${where}: too generic, name the graha / house / phase from the cited fact`); return null; }
    return { happening, do: dd, avoid: av };
  });
  const dos = months.filter(Boolean).map((m) => m!.do.toLowerCase());
  if (new Set(dos).size < dos.length) why.push("months: the same advice appears twice; make each month's do different");
  return why.length ? { ok: false, errors: why } : { ok: true, months: months as MonthText[] };
}

/** Cached AI copy that still meets today's rules (English-only, and the v6 shapes: open areas, month objects). */
const clean = (t: string[]) => !englishProblems(t.join(" ")).length;
const areaTexts = (r?: Record<string, AreaText>) => Object.values(r ?? {}).flatMap((x) => [x.possible, x.succeed]);
export function freshFree(c?: YearCopy | null, open: readonly string[] = [], locked: readonly string[] = []): boolean {
  const f = c?.free;
  return !!f && clean([f.headline, f.best, f.toughest, ...Object.values(f.themes), ...areaTexts(f.areas), ...Object.values(f.hooks ?? {})])
    && open.every((k) => !!f.areas?.[k]) && locked.every((k) => !!f.hooks?.[k]);
}
export const freshAreas = (c: YearCopy | null | undefined, keys: readonly string[], travel: boolean) =>
  !!c?.areas && keys.every((k) => !!c.areas![k]) && (!travel || !!c.travel) && clean([...areaTexts(c.areas), c.travel ?? ""]);
export const freshMonths = (c?: YearCopy | null): boolean =>
  c?.months?.length === 12 && c.months.every((m) => typeof m === "object" && !!m.happening) && clean((c.months as MonthText[]).flatMap((m) => [m.happening, m.do, m.avoid]));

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
  const open = openFor(row.data, row.answers), locked = lockedFor(row.data, row.answers);
  if (freshFree(row.copy, open, locked)) return Promise.resolve(row.copy!.free!);
  return once(`yfree:${row.id}`, async () => {
    const { prompt, facts } = yearFreePrompt(row.data, row.answers);
    let note: string | undefined;
    for (let attempt = 0; attempt < 2; attempt++) {
      const r = await callJSON({ mode: "free", logKind: "year_free", checkId: row.id, kind: "fast", prompt, schema: freeSchema(open, locked), maxTokens: 2400, timeoutMs: 14000, retryNote: note });
      if (r.data) {
        const v = validateYearFree(r.data, facts, open, row.data, locked);
        if (v.ok) { await save(row.id, { free: v.free }); return v.free; }
        note = v.errors.slice(0, 8).join("; ");
      }
      // a timeout won't get faster on a second try: show the computed words instead of keeping the page waiting
      if (r.skipped || r.error?.startsWith("network")) break;
    }
    return null;
  });
}

export function generateYearAreas(row: Row): Promise<{ areas: Record<string, AreaText>; travel?: string } | null> {
  if (!aiAvailable() || !row.data.areas?.length) return Promise.resolve(null);
  const { prompt, facts, keys, travel } = yearAreasPrompt(row.data, row.answers);
  if (freshAreas(row.copy, keys, travel)) return Promise.resolve({ areas: row.copy!.areas!, travel: row.copy!.travel });
  return once(`yareas:${row.id}`, async () => {
    let note: string | undefined;
    const deadline = Date.now() + 90_000;
    for (let attempt = 0; attempt < 2; attempt++) {
      const r = await callJSON({ mode: "report", logKind: "year_areas", checkId: row.id, kind: "report", tier: "mid", effort: "low", prompt, schema: areasSchema(keys, travel), maxTokens: 4000, timeoutMs: 45000, deadline, retryNote: note });
      if (r.data) {
        const v = validateYearAreas(r.data, facts, keys, row.data);
        if (v.ok) { await save(row.id, { areas: v.areas, ...(v.travel ? { travel: v.travel } : {}) }); return { areas: v.areas, travel: v.travel }; }
        note = v.errors.slice(0, 10).join("; ");
      }
      if (r.skipped) break;
    }
    return null;
  });
}

export function generateYearMonths(row: Row): Promise<MonthText[] | null> {
  if (!aiAvailable()) return Promise.resolve(null);
  if (freshMonths(row.copy)) return Promise.resolve(row.copy!.months! as MonthText[]);
  return once(`ymonths:${row.id}`, async () => {
    const { prompt, facts } = yearMonthsPrompt(row.data, row.answers);
    let note: string | undefined;
    const deadline = Date.now() + 90_000;
    for (let attempt = 0; attempt < 2; attempt++) {
      const r = await callJSON({ mode: "report", logKind: "year_months", checkId: row.id, kind: "report", tier: "mid", effort: "low", prompt, schema: MONTHS_SCHEMA, maxTokens: 4200, timeoutMs: 45000, deadline, retryNote: note });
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
