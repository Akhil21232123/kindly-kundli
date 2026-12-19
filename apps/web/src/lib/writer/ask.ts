/**
 * "Ask one question" and the "Big Decisions" report, written by the AI from the engine's computed facts (engine v7,
 * lib/ask/lines.ts turns them into cited fact lines). The AI never computes astrology (CLAUDE.md 1): it only explains
 * the facts it is given, citing their ids, in plain English with every Jyotish word explained.
 * Validators (pure, unit-tested): cites required and known; numbers only from the cited facts; no guarantees, no fear,
 * no health / money-outcome / marriage-outcome claims, no gemstones; plain-English and Indian-name rules; the best
 * months must name a computed peak month; Jyotish words explained the first time they appear.
 * Generation runs only for a PAID row and its owner (the page calls it); results are cached in the row's `copy`.
 * Without an AI provider, or when every try fails validation, the page shows the facts-only answer (lines.ts).
 */
import { BANNED } from "../copy/id-lines";
import { q } from "../db";
import { askFacts, decideFacts, monthWord, SECTION_TOPICS, type AnswerText, type Fact, type SectionText } from "../ask/lines";
import { TOPIC_TITLE } from "../ask/topics";
import type { EngineAsk, EngineDecide } from "../ask/types";
import { aiAvailable, callJSON } from "./ai";
import { englishProblems, GLOSSARY, isSpecific, numbersBacked, plainProblems, styleProblems } from "./jyotish";

// ------------------------------------------------------------------------------------------ rules
const GUARANTEE = /(?<!\b(?:not|never|no|nothing is|isn't|is not|aren't|without|not a|never a|no single|not any)\s)\b(will definitely|definitely will|guarantee\w*|for sure|certainly will|no doubt|bound to|100 ?%|destined)\b/i; // "nothing is guaranteed" is the honest caveat, not a promise
const FEAR = /\b(doom\w*|disaster\w*|curse[ds]?|dangerous|danger|terrible|ruin\w*|destroy\w*|catastroph\w*|beware|bad luck|tragic|nightmare|scary|frightening|worst year)\b/i;
/** Outcome claims about health, money gained or lost, marriage, exams or jobs (CLAUDE.md 7). Tendencies are fine. */
const OUTCOME = new RegExp([
  "\\byou(?:'ll| will| are going to)\\s+(?:definitely\\s+)?(?:get married|marry|be married|get engaged|find (?:your|a) (?:spouse|partner|husband|wife)|break up|divorce|get pregnant|have a baby|fall (?:ill|sick)|recover|die|get rich|become rich|be rich|earn|make (?:money|a profit|profits)|lose (?:money|your job)|win|get (?:the|a|that) (?:job|offer|promotion|visa|admission|seat)|get selected|pass|clear|crack|fail|top)\\b",
  "\\b(?:your\\s+)?(?:marriage|wedding|engagement)\\s+(?:will|is going to)\\s+(?:happen|take place|be fixed|be)\\b",
  "\\b(?:marry|get married|wedding)\\s+(?:in|by)\\s+(?:january|february|march|april|may|june|july|august|september|october|november|december)\\b",
  "\\b(?:lakh|lakhs|crore|crores|rupees?|rs\\.?|inr)\\b|₹",
].join("|"), "i");
const GEMS = /\b(gem\w*|stone|ruby|rubies|sapphire|emerald|pearl|diamond|coral|hessonite|cat'?s eye|yellow topaz|ring)\b/i;
/** Jyotish words that must be explained in plain words the first time they appear. */
const TERMS = ["Mahadasha", "Antardasha", "Pratyantardasha", "Gochar", "Navamsa", "Dashamsha", "Ashtakavarga", "vedha", "drishti",
  "karaka", "double transit", "vargottama", "Sade Sati", "Dhaiya", "lagna", "Neecha Bhanga"];
const EXPLAINED = /\(|,\s*(the|a|an|your|which|where|when|its|or)\b|\b(which|means|meaning|is when|that is|is the|are the|is a|is your|or (the|a|natural|planet)|stands? for|support points|planet that|chapter|sub-chapter|of (this|the|your))\b|:/i;

/** Problems with one text (empty = fine). `cited`: its cited facts (numbers must come from them). */
export function textProblems(t: string, cited: Fact[]): string[] {
  const e: string[] = [];
  if (!numbersBacked(t, cited.map((f) => ({ title: f.text, evidence: [] })))) e.push("a number that is not in the cited facts");
  if (BANNED.test(t)) e.push(`banned topic "${t.match(BANNED)?.[0]}"`);
  if (GUARANTEE.test(t)) e.push(`no guarantees ("${t.match(GUARANTEE)?.[0]}"): say it as a tendency`);
  if (FEAR.test(t)) e.push(`no fear words ("${t.match(FEAR)?.[0]}")`);
  if (OUTCOME.test(t)) e.push(`no outcome claims ("${t.match(OUTCOME)?.[0]}"): say what the time supports, e.g. "a supportive window for commitment talks"`);
  e.push(...styleProblems(t), ...englishProblems(t), ...plainProblems(t));
  return e;
}
/** Jyotish words used without a plain explanation in the sentence where they first appear (texts in reading order). */
export function unexplained(texts: string[]): string[] {
  const sentences = texts.join(" ").split(/(?<=[.!?])\s+/);
  const out: string[] = [];
  for (const term of TERMS) {
    const rx = new RegExp(`\\b${term}s?\\b`, "i");
    const first = sentences.find((s) => rx.test(s));
    // look at the term and the next ~10 words ("Budh, the karaka or natural planet of trade"; "40 Ashtakavarga support points")
    if (!first) continue;
    const at = first.search(rx), before = first.slice(Math.max(0, at - 6), at);
    if (/\(\s*$/.test(before)) continue; // "Shukra (karaka of love)": the bracket is the explanation
    if (!EXPLAINED.test(first.slice(at).split(/\s+/).slice(0, 11).join(" "))) out.push(term);
  }
  return out;
}

const words = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;
type Item = { text?: unknown; cites?: unknown };
function cited(o: Item | null | undefined, byId: Map<string, Fact>, why: string[], where: string, must?: string[]): Fact[] | null {
  if (!o || !Array.isArray(o.cites) || !o.cites.length || o.cites.length > 5) { why.push(`${where}: 1-5 cites required`); return null; }
  const c = o.cites.map(String);
  if (!c.every((x) => byId.has(x))) { why.push(`${where}: unknown cite (copy ids exactly)`); return null; }
  if (must && !must.some((m) => c.includes(m))) { why.push(`${where}: must cite ${must.join(" or ")}`); return null; }
  return c.map((x) => byId.get(x)!);
}
function text(o: Item | null | undefined, min: number, max: number, byId: Map<string, Fact>, why: string[], where: string, opt: { must?: string[]; specific?: boolean } = {}): string | null {
  if (!o || typeof o.text !== "string") { why.push(`${where}: {text, cites} required`); return null; }
  const c = cited(o, byId, why, where, opt.must);
  if (!c) return null;
  const t = o.text.trim().replace(/\s+/g, " ");
  const n = words(t);
  if (n < min || n > max) { why.push(`${where}: ${n} words (want ${min}-${max})`); return null; }
  const p = textProblems(t, c);
  if (p.length) { why.push(`${where}: ${p.join("; ")}`); return null; }
  if (opt.specific && !isSpecific(t, c.map((f) => ({ title: f.text, evidence: [] })))) { why.push(`${where}: too generic, name the graha, house or dasha from the cited fact`); return null; }
  return t;
}
const list = (x: unknown) => (Array.isArray(x) ? (x as Item[]) : []);

// ------------------------------------------------------------------------------------------ Ask one question
const ITEM = { type: "object", additionalProperties: false, required: ["text", "cites"],
  properties: { text: { type: "string" }, cites: { type: "array", items: { type: "string" } } } } as const;
const arr = (min: number, max: number) => ({ type: "array", minItems: min, maxItems: max, items: ITEM });
export const ASK_SCHEMA = {
  type: "object", additionalProperties: false, required: ["short", "why", "windows", "do", "avoid", "caveat"],
  properties: { short: ITEM, why: arr(2, 4), windows: ITEM, do: arr(2, 3), avoid: arr(1, 2), caveat: ITEM },
} as const;

const RULES = `LANGUAGE: very simple, normal English, like a kind older cousin. Short sentences (most under fifteen words, none over twenty-five). Everyday words a fifteen-year-old knows. No Hinglish, no Hindi sentences.
EXPLAIN every Jyotish word in plain words in the same sentence the first time you use it, e.g. "your Budh Antardasha, the sub-chapter of life you are in now"; "Gochar, the planets' movement now"; "Navamsa, the chart of partnership"; "karaka, the planet that stands for this"; "the lagna, the rashi rising when you were born". Indian names only (Surya, Chandra, Mangal, Budh, Guru, Shukra, Shani, Rahu, Ketu; Mesha ... Meena).
TENDENCY, NEVER A GUARANTEE: say what the time supports and what it asks of them. Never "will definitely", "for sure", "guaranteed", "destined".
NEVER predict health, illness, pregnancy, death, money amounts, profits or losses, marriage happening, engagement, breakups, exam results or job offers. Good: "a supportive window for commitment talks", "a good stretch to apply". Bad: "you will marry in May", "you will get the job".
NO FEAR: never doom, curse, danger or disaster words. Hard months are "slower" or "need patience".
NUMBERS: only numbers that appear in the facts you cite (house numbers, scores). Months by name. Never write a calendar year number: say "the next twelve months" or "the year ahead"; add a year only when the same month name would otherwise appear twice.`;

export function askPrompt(a: EngineAsk, question: string): { prompt: string; facts: Fact[] } {
  const facts = askFacts(a);
  const peaks = a.reading.peak.length ? a.reading.peak.map(monthWord).join(", ") : "none";
  return { facts, prompt: `TASK: answer one person's question from their Vedic chart, for the next ${a.months} months. They paid for this: be warm, clear, specific and useful.
Topic: ${TOPIC_TITLE[a.topic]}. Their question, in their own words (context only; answer it only from the FACTS): "${question.replace(/"/g, "'")}"
If the question asks for something the facts cannot decide (an exact date, a yes/no certainty, what another person thinks), say kindly what the chart CAN show and answer that.
${RULES}
Write JSON, each item {"text", "cites"} with 1-5 fact ids copied exactly:
- short: THE SHORT ANSWER FIRST, eighteen to forty-five words. Start with the direct answer as a tendency (for example "Mostly yes, as a tendency:", "Mixed:", "Not the easiest stretch:", "A slow build:"), matching the strength in Q.summary, then the main reason in plain words. Cite Q.summary.
- why: two to four items, eighteen to sixty words each: the reasons, each naming the exact graha, house, dasha, yoga, Navamsa or Dashamsha placement from its cited fact and saying in plain words what it means for this question. Most important first. Never repeat a reason.
- windows: twelve to fifty words: the best months by name (from Q.summary: ${peaks}) and the slower ones, and why in a few words. Cite Q.summary.
- do: two or three items, six to thirty words each: concrete things to do, tied to a month or a fact.
- avoid: one or two items, five to twenty-eight words each: concrete things to avoid, tied to a slower month or a testing graha.
- Every sentence under 25 words: split long ones. Use two short sentences rather than one long one.
- FINAL CHECK before you answer: (1) the first time you use Mahadasha, Antardasha, Pratyantardasha, Gochar, Navamsa, Dashamsha, Ashtakavarga, vedha, drishti, karaka, double transit, vargottama, Sade Sati, Dhaiya, lagna or Neecha Bhanga, explain it in the same sentence after a comma ("Ashtakavarga, the support points a sign gives a graha, …"); (2) no Western sign or planet names anywhere, not even in brackets; (3) no sentence over 25 words; (4) no promises: say "tends to", "supports", "is a good window for".
- caveat: ten to forty words: one honest limit (a tendency, not a promise; their choices matter; birth time unknown if Q.chart says so).
${GLOSSARY}
FACTS (id | fact):
${facts.map((f) => `${f.id} | ${f.text}`).join("\n")}` };
}

export function validateAsk(d: unknown, facts: Fact[], a: EngineAsk): { ok: true; answer: AnswerText } | { ok: false; errors: string[] } {
  const byId = new Map(facts.map((f) => [f.id, f])), why: string[] = [];
  const o = (d ?? {}) as Record<string, unknown>;
  const short = text(o.short as Item, 14, 50, byId, why, "short", { must: ["Q.summary"] });
  const reasons = list(o.why).slice(0, 4).map((x, i) => text(x, 14, 85, byId, why, `why${i + 1}`, { specific: true }));
  if (list(o.why).length < 2) why.push("why: two to four items");
  const windows = text(o.windows as Item, 10, 70, byId, why, "windows", { must: ["Q.summary"] });
  if (windows && a.reading.peak.length && !a.reading.peak.some((m) => windows.includes(monthWord(m)))) why.push(`windows: name the best month(s) from Q.summary (${a.reading.peak.map(monthWord).join(", ")})`);
  const dos = list(o.do).slice(0, 3).map((x, i) => text(x, 5, 42, byId, why, `do${i + 1}`));
  const avoid = list(o.avoid).slice(0, 2).map((x, i) => text(x, 4, 40, byId, why, `avoid${i + 1}`));
  const caveat = text(o.caveat as Item, 8, 44, byId, why, "caveat");
  if (dos.length < 2) why.push("do: two or three items");
  if (!avoid.length) why.push("avoid: one or two items");
  const all = [short, ...reasons, windows, ...dos, ...avoid, caveat];
  if (all.every(Boolean)) {
    const bare = unexplained(all as string[]);
    if (bare.length) why.push(`explain these Jyotish words in plain words the first time they appear: ${bare.join(", ")}`);
    const opens = (reasons as string[]).map((t) => t.split(" ").slice(0, 4).join(" ").toLowerCase());
    if (new Set(opens).size < opens.length) why.push("why: two reasons open the same way; vary them");
  }
  if (why.length) return { ok: false, errors: why };
  return { ok: true, answer: { short: short!, why: reasons as string[], windows: windows!, do: dos as string[], avoid: avoid as string[], caveat: caveat! } };
}

// ------------------------------------------------------------------------------------------ Big Decisions
export const DECIDE_KEYS = ["career", "study", "relationships", "money", "place", "moves", "remedies"] as const;
const SEC = { type: "object", additionalProperties: false, required: ["summary", "points", "windows", "cites"],
  properties: { summary: { type: "string" }, points: { type: "array", minItems: 2, maxItems: 4, items: { type: "string" } }, windows: { type: "string" }, cites: { type: "array", items: { type: "string" } } } } as const;
export const DECIDE_SCHEMA = {
  type: "object", additionalProperties: false, required: ["overview", "sections"],
  properties: { overview: ITEM, sections: { type: "object", additionalProperties: false, required: [...DECIDE_KEYS], properties: Object.fromEntries(DECIDE_KEYS.map((k) => [k, SEC])) } },
} as const;
const MUST: Record<string, string[]> = {
  ...Object.fromEntries(Object.entries(SECTION_TOPICS).map(([k, ts]) => [k, ts.map((t) => `D.${t}.summary`)])),
  moves: ["D.moves"], remedies: ["D.remedies"],
};
const HOW: Record<string, string> = {
  career: "career path: the strength of career and of a business idea, the job-vs-business tilt (D.career.tilt / D.business.tilt) said plainly as a lean, and the D10 career chart if given",
  study: "studies and higher education: exams, the best study stretches, and whether studying abroad shows up (D.study.travel)",
  relationships: "relationships and marriage timing: the love and marriage strengths, Navamsa, the dasha ties, and the supportive windows for commitment talks (never that a marriage will happen)",
  money: "money habits and earning windows: when to save, when to build skills that earn, what to avoid (never amounts, profits or losses)",
  place: "where to live and travel abroad: the travel verdict said plainly (abroad window, long journey or short trips) and what the home house shows",
  moves: "best months for big moves: name the best months from D.moves and what peaks then, and the months to keep light",
  remedies: "simple remedies from D.remedies: for each graha, why, then the mantra, the day, the charity, the colour and the habit. Calm and kind. Never gemstones, never fear, never 'this will fix'",
};

export function decidePrompt(d: EngineDecide): { prompt: string; facts: Fact[] } {
  const facts = decideFacts(d);
  return { facts, prompt: `TASK: the "Big Decisions" report: one person's life choices for the next ${d.months} months, from their Vedic chart. They paid for this: detailed, specific, practical and different in every section.
${RULES}
Write JSON:
- overview: {"text", "cites"}, thirty to seventy words: the big picture of their next ${d.months} months for life decisions, naming the one or two strongest areas and the main planet or dasha behind them.
- sections: an object with exactly these keys: ${DECIDE_KEYS.join(", ")}. Each = {"summary", "points", "windows", "cites"}:
  summary: twenty-five to seventy words, the short answer for that area first (as a tendency), then why;
  points: two to four strings, fifteen to fifty-five words each, each a reason or a concrete move tied to a named graha, house, dasha or month;
  windows: twelve to sixty words, the best months by name and the slower ones (remedies may say when to start them);
  cites: 1-5 fact ids; must include the section's own summary fact (career: D.career.summary or D.business.summary; study: D.study.summary; relationships: D.love.summary or D.marriage.summary; money: D.money.summary; place: D.travel.summary or D.family.summary; moves: D.moves; remedies: D.remedies).
  What each section covers: ${DECIDE_KEYS.map((k) => `${k}: ${HOW[k]}`).join(". ")}.
Never repeat the same opening or advice across sections.
${GLOSSARY}
FACTS (id | fact):
${facts.map((f) => `${f.id} | ${f.text}`).join("\n")}` };
}

export type DecideCopy = { overview: string; sections: Record<string, SectionText> };
export function validateDecide(x: unknown, facts: Fact[], d: EngineDecide): { ok: true; copy: DecideCopy } | { ok: false; errors: string[] } {
  const byId = new Map(facts.map((f) => [f.id, f])), why: string[] = [];
  const o = (x ?? {}) as { overview?: Item; sections?: Record<string, { summary?: unknown; points?: unknown; windows?: unknown; cites?: unknown }> };
  const overview = text(o.overview, 25, 80, byId, why, "overview", { specific: true });
  const sections: Record<string, SectionText> = {};
  const order: string[] = overview ? [overview] : [];
  for (const k of DECIDE_KEYS) {
    const s = o.sections?.[k];
    const c = cited(s as Item, byId, why, k, MUST[k]);
    if (!s || !c) continue;
    const one = (t: unknown, min: number, max: number, where: string) => {
      if (typeof t !== "string") { why.push(`${where}: text required`); return null; }
      const v = t.trim().replace(/\s+/g, " ");
      const n = words(v);
      if (n < min || n > max) { why.push(`${where}: ${n} words (want ${min}-${max})`); return null; }
      const p = [...textProblems(v, c), ...(k === "remedies" && GEMS.test(v) ? ["no gemstones or rings"] : [])];
      if (p.length) { why.push(`${where}: ${p.join("; ")}`); return null; }
      return v;
    };
    const summary = one(s.summary, 20, 80, `${k}.summary`);
    const points = (Array.isArray(s.points) ? s.points : []).slice(0, 4).map((p, i) => one(p, 10, 60, `${k}.point${i + 1}`));
    if (points.length < 2) why.push(`${k}: two to four points`);
    const windows = one(s.windows, 8, 65, `${k}.windows`);
    if (summary && k !== "remedies" && k !== "moves" && !isSpecific(summary + " " + points.filter(Boolean).join(" "), c.map((f) => ({ title: f.text, evidence: [] })))) why.push(`${k}: too generic, name the graha, house or dasha from the cited facts`);
    const peaks = k === "moves" ? d.moves.best.map((m) => m.ym) : (SECTION_TOPICS[k] ?? []).flatMap((t) => d.sections[t].peak);
    if (windows && peaks.length && !peaks.some((m) => windows.includes(monthWord(m)))) why.push(`${k}.windows: name a best month from the facts`);
    if (summary && windows && points.every(Boolean)) {
      sections[k] = { summary, points: points as string[], windows };
      order.push(summary, ...(points as string[]), windows);
    }
  }
  if (!why.length) {
    const bare = unexplained(order);
    if (bare.length) why.push(`explain these Jyotish words in plain words the first time they appear: ${bare.join(", ")}`);
    const opens = Object.values(sections).map((s) => s.summary.split(" ").slice(0, 4).join(" ").toLowerCase());
    if (new Set(opens).size < opens.length) why.push("two sections open the same way; vary them");
  }
  return why.length || !overview ? { ok: false, errors: why } : { ok: true, copy: { overview, sections } };
}

// ------------------------------------------------------------------------------------------ generation (paid rows)
const inflight = new Map<string, Promise<unknown>>();
function once<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const hit = inflight.get(key) as Promise<T> | undefined;
  if (hit) return hit;
  const p = fn().finally(() => setTimeout(() => inflight.delete(key), 60_000));
  inflight.set(key, p);
  return p;
}

/** The AI answer for a PAID question (cached in questions.copy). null = show the facts-only answer. */
export function generateAskAnswer(row: { id: string; paid: boolean; question: string; data: EngineAsk; copy?: { answer?: AnswerText } | null }): Promise<AnswerText | null> {
  if (!row.paid || !aiAvailable()) return Promise.resolve(null);
  if (row.copy?.answer) return Promise.resolve(row.copy.answer);
  return once(`ask:${row.id}`, async () => {
    const { prompt, facts } = askPrompt(row.data, row.question);
    let note: string | undefined;
    const deadline = Date.now() + 95_000;
    for (let attempt = 0; attempt < 2; attempt++) {
      const r = await callJSON({ mode: "report", logKind: "ask_answer", checkId: row.id, kind: "report", effort: "medium", prompt, schema: ASK_SCHEMA, maxTokens: 2600, timeoutMs: 45_000, deadline, retryNote: note });
      if (r.data) {
        const v = validateAsk(r.data, facts, row.data);
        if (v.ok) { await q(`update questions set copy = coalesce(copy, '{}'::jsonb) || $2::jsonb where id = $1`, [row.id, JSON.stringify({ answer: v.answer })]); return v.answer; }
        note = v.errors.slice(0, 10).join("; ");
      }
      if (r.skipped) break;
    }
    return null;
  });
}

/** The AI report for a PAID Big Decisions row (cached in decisions.copy). null = show the facts-only report. */
export function generateDecideCopy(row: { id: string; paid: boolean; data: EngineDecide; copy?: DecideCopy | null }): Promise<DecideCopy | null> {
  if (!row.paid || !aiAvailable()) return Promise.resolve(null);
  if (row.copy?.overview) return Promise.resolve(row.copy);
  return once(`decide:${row.id}`, async () => {
    const { prompt, facts } = decidePrompt(row.data);
    let note: string | undefined;
    const deadline = Date.now() + 130_000;
    for (let attempt = 0; attempt < 2; attempt++) {
      const r = await callJSON({ mode: "report", logKind: "decide_report", checkId: row.id, kind: "report", effort: "medium", prompt, schema: DECIDE_SCHEMA, maxTokens: 7000, timeoutMs: 70_000, deadline, retryNote: note });
      if (r.data) {
        const v = validateDecide(r.data, facts, row.data);
        if (v.ok) { await q(`update decisions set copy = $2::jsonb where id = $1`, [row.id, JSON.stringify(v.copy)]); return v.copy; }
        note = v.errors.slice(0, 12).join("; ");
      }
      if (r.skipped) break;
    }
    return null;
  });
}

export const within = <T>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<null>((r) => setTimeout(() => r(null), ms))]);
