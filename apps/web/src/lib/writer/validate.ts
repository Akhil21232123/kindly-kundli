/**
 * Server-side validation of everything the model writes. Pure. The model's output is rejected if:
 * a paragraph cites nothing, cites an id that is not in the fact pool, breaks length limits, or fails
 * the moderation / no-prediction filters. Chips are never taken from the model (see facts.chipsFor).
 */
import { cleanCopy } from "../features/safety";
import type { Fact, Labels } from "./facts";
import { englishProblems, isSpecific, numbersBacked, plainProblems, styleProblems } from "./jyotish";

export type Para = { text: string; cites: string[] };
export type FreeCopy = {
  roasts: { key: "a" | "b"; text: string; cites: string[] }[];
  teasers: { id: TeaserId; title: string }[];
};
export const TEASER_IDS = ["fight_trigger", "red_flag_ranking", "survival_tip"] as const;
export type TeaserId = (typeof TEASER_IDS)[number];

export type SectionOut = { id: string; paragraphs: Para[] };
export type StorySlide = { kind: string; title: string; body: string; cites: string[] };

export const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/** Things the copy must never claim (CLAUDE.md rule 7, PRD footer): health, fertility, death, marriage outcome, money loss. */
const NO_PREDICT = new RegExp(
  "\\b(" + [
    "divorc\\w*", "pregnan\\w*", "fertil\\w*", "infertil\\w*", "miscarr\\w*", "babies", "baby", "conceiv\\w*",
    "disease\\w*", "illness\\w*", "sick\\w*", "death", "die", "dies", "dying", "accident\\w*", "surgery",
    "bankrupt\\w*", "lose money", "losing money", "money loss", "financial loss", "debt", "loan",
    "will (?:get|be) married", "won'?t (?:get|be) married", "will marry", "never marry", "marriage will", "break ?up will",
    "astrologer says", "guarantee\\w*",
  ].join("|") + ")\\b", "i");

export function safeText(text: string): boolean {
  return cleanCopy(text) && !NO_PREDICT.test(text);
}

const UNSAFE = "unsafe copy (no words about body, looks, height like 'short', caste, religion, health, marriage outcome or money loss)";
const str = (x: unknown): x is string => typeof x === "string" && x.trim().length > 0;

/** Every cite must exist; at least one required; at most 4. Returns an error string or null. */
export function citeError(cites: unknown, ids: Set<string>, where: string): string | null {
  if (!Array.isArray(cites) || cites.length === 0) return `${where}: no cites`;
  if (cites.length > 4) return `${where}: too many cites`;
  for (const c of cites) if (typeof c !== "string" || !ids.has(c)) return `${where}: unknown cite ${String(c)}`;
  return null;
}

/**
 * Specificity (owner, 15 Dec: "absolute spot-on, deep details"): with the fact pool given, a paragraph must name at
 * least one graha / rashi / nakshatra / yoga / koota that its cited facts carry, must not use generic filler or Western
 * sign names, and (paid copy) every number it writes must appear in a cited fact.
 */
function specificityErrors(text: string, cites: unknown, byId: Map<string, Fact> | undefined, where: string, digits: boolean): string[] {
  // check copy goes through indianText at render (api/check, s/[id]), so Western names are translated there
  const e = [...styleProblems(text, false), ...englishProblems(text, false)].map((x) => `${where}: ${x}`);
  if (!byId || !Array.isArray(cites)) return e;
  e.push(...plainProblems(text).map((x) => `${where}: ${x}`));
  const cited = cites.map((c) => byId.get(String(c))).filter((f): f is Fact => !!f);
  if (!cited.length) return e;
  if (!isSpecific(text, cited)) e.push(`${where}: too generic: name the graha, rashi, nakshatra, yoga or koota from the facts you cite`);
  if (digits && !numbersBacked(text, cited)) e.push(`${where}: a number that is not in the cited facts`);
  return e;
}

function paraErrors(p: unknown, ids: Set<string>, where: string, minW: number, maxW: number, byId?: Map<string, Fact>, digits = true): string[] {
  const e: string[] = [];
  const o = p as Partial<Para>;
  if (!o || !str(o.text)) return [`${where}: missing text`];
  const w = words(o.text);
  if (w < minW || w > maxW) e.push(`${where}: ${w} words`);
  if (!safeText(o.text)) e.push(`${where}: ${UNSAFE}`);
  const ce = citeError(o.cites, ids, where);
  if (ce) e.push(ce);
  else e.push(...specificityErrors(o.text, o.cites, byId, where, digits));
  return e;
}

/** Digits are not allowed in free copy (labels excepted) so no score digit can ever leak. */
const hasDigitsOutsideLabels = (text: string, L: Labels) => /\d/.test(text.split(L.a).join("").split(L.b).join(""));

/** `strict` (default) adds the specificity checks; cached copy is re-validated on read with strict=false so copy written
 * before those checks existed keeps showing (the facts and safety filters are still enforced). */
export function validateFreeCopy(raw: unknown, facts: Fact[], L: Labels, strict = true): { ok: true; copy: FreeCopy } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const o = raw as Partial<FreeCopy> | null;
  if (!o || !Array.isArray(o.roasts) || !Array.isArray(o.teasers)) return { ok: false, errors: ["shape"] };
  const idsBy = { a: new Set(facts.filter((f) => f.scope === "a").map((f) => f.id)), b: new Set(facts.filter((f) => f.scope === "b").map((f) => f.id)) };
  const byId = strict ? new Map(facts.map((f) => [f.id, f])) : undefined;
  const roasts: FreeCopy["roasts"] = [];
  for (const key of ["a", "b"] as const) {
    const r = o.roasts.find((x) => x && (x as { key?: string }).key === key);
    if (!r) { errors.push(`roast ${key}: missing`); continue; }
    // A person's roast may only cite that person's own chart facts.
    errors.push(...paraErrors(r, idsBy[key], `roast ${key}`, 4, 30, byId, false));
    if (str(r.text) && hasDigitsOutsideLabels(r.text, L)) errors.push(`roast ${key}: digits`);
    roasts.push({ key, text: String(r.text ?? "").trim(), cites: Array.isArray(r.cites) ? r.cites.map(String) : [] });
  }
  const teasers: FreeCopy["teasers"] = [];
  for (const id of TEASER_IDS) {
    const t = o.teasers.find((x) => x && (x as { id?: string }).id === id);
    if (!t || !str(t.title)) { errors.push(`teaser ${id}: missing`); continue; }
    const title = t.title.trim();
    if (words(title) > 8 || title.length > 60) errors.push(`teaser ${id}: too long`);
    if (hasDigitsOutsideLabels(title, L)) errors.push(`teaser ${id}: digits`);
    if (!safeText(title)) errors.push(`teaser ${id}: ${UNSAFE}`);
    errors.push(...[...styleProblems(title, false), ...englishProblems(title, false)].map((x) => `teaser ${id}: ${x}`));
    teasers.push({ id, title });
  }
  return errors.length ? { ok: false, errors } : { ok: true, copy: { roasts, teasers } };
}

export type PartSpec = {
  sections?: { id: string; min: number; max: number }[];
  verdict?: boolean;
  story?: string[]; // required slide kinds, in order
};

export type PartOut = { sections: SectionOut[]; verdict?: Para; story?: StorySlide[] };

/** Validates one report part (sections / verdict / story) against the pool. */
export function validatePart(raw: unknown, spec: PartSpec, ids: Set<string>, facts?: Fact[]): { ok: true; part: PartOut } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const byId = facts ? new Map(facts.map((f) => [f.id, f])) : undefined;
  const o = raw as { sections?: unknown[]; verdict?: unknown; story?: unknown[] } | null;
  if (!o || typeof o !== "object") return { ok: false, errors: ["shape"] };
  const part: PartOut = { sections: [] };
  for (const s of spec.sections ?? []) {
    const got = (Array.isArray(o.sections) ? o.sections : []).find((x) => (x as { id?: string })?.id === s.id) as { paragraphs?: unknown[] } | undefined;
    const paras = Array.isArray(got?.paragraphs) ? got!.paragraphs : [];
    if (paras.length < s.min || paras.length > s.max) errors.push(`${s.id}: ${paras.length} paragraphs`);
    paras.forEach((p, i) => errors.push(...paraErrors(p, ids, `${s.id}[${i}]`, 6, 70, byId)));
    part.sections.push({ id: s.id, paragraphs: paras.map((p) => ({ text: String((p as Para).text ?? "").trim(), cites: ((p as Para).cites ?? []).map(String) })) });
  }
  if (spec.verdict) {
    errors.push(...paraErrors(o.verdict, ids, "verdict", 6, 50, byId));
    const v = o.verdict as Para | undefined;
    part.verdict = { text: String(v?.text ?? "").trim(), cites: (v?.cites ?? []).map(String) };
  }
  if (spec.story) {
    const st = Array.isArray(o.story) ? (o.story as Partial<StorySlide>[]) : [];
    if (st.length !== spec.story.length) errors.push(`story: ${st.length} slides`);
    st.forEach((s, i) => {
      if (s?.kind !== spec.story![i]) errors.push(`story[${i}]: kind ${String(s?.kind)}`);
      if (!str(s?.title) || words(s.title) > 8) errors.push(`story[${i}]: title missing or over 8 words`);
      if (!str(s?.body) || words(s.body) > 32) errors.push(`story[${i}]: body missing or over 32 words`);
      if (!safeText(String(s?.body ?? "")) || !safeText(String(s?.title ?? ""))) errors.push(`story[${i}]: ${UNSAFE}`);
      const ce = citeError(s?.cites, ids, `story[${i}]`);
      if (ce) errors.push(ce);
      else if (str(s?.body)) errors.push(...specificityErrors(`${s.title ?? ""} ${s.body}`, s.cites, byId, `story[${i}]`, true));
    });
    part.story = st.map((s) => ({ kind: String(s?.kind), title: String(s?.title ?? "").trim(), body: String(s?.body ?? "").trim(), cites: (s?.cites ?? []).map(String) }));
  }
  return errors.length ? { ok: false, errors } : { ok: true, part };
}
