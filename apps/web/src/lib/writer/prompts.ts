/**
 * Prompts and JSON schemas for the AI writer. Pure. The model receives ONLY computed facts
 * (ids + titles + evidence, built with the ANON labels "Person A"/"Person B"), and the relationship type.
 * Never nicknames, birth dates, times or places; real labels are substituted back server-side.
 */
import type { MatchV2 } from "../engine-types";
import { ANON, factPool, type Fact, type Labels } from "./facts";
import type { Relationship } from "./fallback";
import { AI_SPEC, SECTION_TITLE, type ContentTier } from "./report";
import { factLine, GLOSSARY, SYSTEM } from "./jyotish";
import type { PartSpec } from "./validate";
import { TEASER_IDS } from "./validate";

/** System prompt for every writer call (provider.ts sends it as `system`). Persona + hard rules: lib/writer/jyotish.ts. */
export const STYLE = SYSTEM;

const REL: Record<Relationship, string> = {
  partner: "a couple", crush: "a crush (not together yet)", ex: "exes (keep it light, no 'get back together' predictions)",
  bestie: "best friends (platonic: no romance words)", cofounder: "startup cofounders (platonic, work: no romance words)", roommate: "roommates (platonic: no romance words)",
};

/** Compact one-line-per-fact encoding (Indian names, rule kept as "why" for yogas) to keep tokens and cost low. */
export function factLines(facts: Fact[]): string {
  return facts.map((f) => factLine(f, /\.yoga\./.test(f.id))).join("\n");
}

const FACT_HEADER = "FACTS (id | title | evidence | topic polarity | why):";

export function freePrompt(facts: Fact[], L: Labels, rel: Relationship): string {
  return `TASK: the free preview of a compatibility check. Relationship: ${REL[rel]}. People: "${L.a}" (facts chart.a.*) and "${L.b}" (facts chart.b.*). The match score is sealed: never hint at it.
Write:
- roasts: exactly 2, key "a" and key "b". Each roasts that person's OWN chart in 18-30 words and cites only that person's facts (chart.a.* for a, chart.b.* for b).
  Recipe: pick the single most distinctive fact (a yoga, an exalted/debilitated/combust graha, the Chandra nakshatra and its deity or symbol, Manglik), name it with its rashi or nakshatra and what it means in a few plain words, then land one affectionate, easy-to-get roast of what it makes them do. One or two short sentences, one idea, no lists.
  The two roasts must use different facts and different jokes. No digits.
- teasers: exactly 3 titles for locked report sections with ids ${TEASER_IDS.join(", ")} (biggest fight trigger, red flag ranking, survival tip). Max 7 simple words each, curiosity without revealing anything, no digits, no score words.
${FACT_HEADER}
${factLines(facts)}`;
}

export function partPrompt(spec: PartSpec, facts: Fact[], L: Labels, rel: Relationship, header: string): string {
  const secs = (spec.sections ?? []).map((s) => `- ${s.id} ("${SECTION_TITLE[s.id]}"): ${s.min}-${s.max} paragraphs, 25-65 words each${HINT[s.id] ? `. ${HINT[s.id]}` : ""}`).join("\n");
  const extra = [
    spec.verdict ? "- verdict: one paragraph, 20-45 words: the overall call in one breath, naming the two or three strongest facts (best and hardest)." : "",
    spec.story ? `- story: exactly ${spec.story.length} slides in this order of kind: ${spec.story.join(", ")}. Title max 6 words, body 12-28 words, each cites the facts it uses; every body names its graha, yoga or koota. Slides are swipeable Instagram-story cards: punchy, one idea each.` : "",
  ].filter(Boolean).join("\n");
  return `${header}
Relationship: ${REL[rel]}. People: "${L.a}"${L.b ? ` and "${L.b}"` : ""}. They paid for this: depth and precision matter more than jokes, but keep the voice.
PLAIN ENGLISH: many readers are new to Jyotish. Short sentences (most under 15 words), everyday words, every Jyotish word explained in the same sentence the first time ("Bhakoot, which checks if your two Chandra rashis pull in the same direction, ..."). If a sentence needs a second read, rewrite it.
DIGITS: allowed only when copied from a cited fact (koota scores like 6/8, house numbers, bindus, dasha dates). Every other number is rejected.
Every paragraph, in 3-5 short sentences: (1) name the placement, yoga, koota or dasha from the fact, (2) say its classical meaning in plain words (GLOSSARY), (3) say what it looks like in their actual life, (4) when it is a problem, one practical, kind move. No two paragraphs may lean on the same fact unless it is the best one.
${GLOSSARY}
Write these sections:
${secs}
${extra}
${FACT_HEADER}
${factLines(facts)}`;
}

const HINT: Record<string, string> = {
  chemistry: "Lead with the strongest chemistry fact (Shukra-Mangal contacts, Yoni koota, 5th/7th house overlays); say who pulls whom",
  communication: "Use Graha Maitri (whether the lords of the two Chandra rashis are friends), Budh placements and Chandra-to-Chandra facts; describe how they text and argue",
  fights: "First paragraph starts with 'Biggest fight trigger:' and names the most negative fights/red_flag fact with its graha and house; then how the fight actually plays out",
  money: "Only from money facts (2nd/11th overlays, Guru contacts, Dhana yoga); if none fired, say plainly that no money contact fired and keep it about spending styles. Never predict gains or losses",
  next_12_months: "Use the dasha facts: each person's running Mahadasha-Antardasha with its dates, what that lord's theme is, and where the next sub-period changes. Themes only, no events",
  red_flags: "Ranked, most serious first. Each paragraph = one flag named with its fact (graha + house or koota) + 'Fix:' with a practical, kind fix",
  doshas: "Explain Nadi, Bhakoot and Manglik facts calmly: what the dosha classically means, then the cancellation from the facts if any ('cancelled because ...'). If none is present, say which checks came back clean",
  survival_tips: "Each paragraph is one practical tip tied to a specific fact (name it): a habit, a phrase to use, a timing trick from the dasha",
  core: "Lagna, Chandra rashi and nakshatra (with its deity and symbol), Surya: who they are in one picture. Name Chandra's dispositor (the owner of Chandra's rashi) if a fact gives it",
  power: "Rank grahas strongest to weakest using dignity facts (exalted > moolatrikona > own > friend > enemy > debilitated), name combust or vakri ones, and the Ashtakavarga strongest sign if given",
  yogas: "Each present yoga: its name, the exact rule that formed it (the 'why' in the fact) and what it gives. If a yoga is cancelled or weak, say why",
  era: "Current Mahadasha and Antardasha with dates, then the next period; what each lord's theme means for them right now",
  manglik: "Manglik status from the fact with the houses, and every cancellation by name; calm, no fear",
};

const PARA = {
  type: "object", additionalProperties: false, required: ["text", "cites"],
  properties: { text: { type: "string" }, cites: { type: "array", items: { type: "string" } } },
};

export const FREE_SCHEMA = {
  type: "object", additionalProperties: false, required: ["roasts", "teasers"],
  properties: {
    roasts: { type: "array", items: { type: "object", additionalProperties: false, required: ["key", "text", "cites"],
      properties: { key: { type: "string", enum: ["a", "b"] }, text: { type: "string" }, cites: { type: "array", items: { type: "string" } } } } },
    teasers: { type: "array", items: { type: "object", additionalProperties: false, required: ["id", "title"],
      properties: { id: { type: "string", enum: [...TEASER_IDS] }, title: { type: "string" } } } },
  },
};

export function partSchema(spec: PartSpec) {
  const props: Record<string, unknown> = {};
  const required: string[] = [];
  if (spec.sections?.length) {
    required.push("sections");
    props.sections = { type: "array", items: { type: "object", additionalProperties: false, required: ["id", "paragraphs"],
      properties: { id: { type: "string", enum: spec.sections.map((s) => s.id) }, paragraphs: { type: "array", items: PARA } } } };
  }
  if (spec.verdict) { required.push("verdict"); props.verdict = PARA; }
  if (spec.story) {
    required.push("story");
    props.story = { type: "array", items: { type: "object", additionalProperties: false, required: ["kind", "title", "body", "cites"],
      properties: { kind: { type: "string", enum: spec.story }, title: { type: "string" }, body: { type: "string" }, cites: { type: "array", items: { type: "string" } } } } };
  }
  return { type: "object", additionalProperties: false, required, properties: props };
}

/** Facts sent to the model for a paid report: all pair facts + the informative chart facts (keeps tokens low). */
export function promptFacts(facts: Fact[], tier: ContentTier): Fact[] {
  if (tier === "single") return facts;
  return facts.filter((f) => f.scope === "pair" || !/\.(placement|retro|combust|vargottama)/.test(f.id) || f.polarity !== 0 || /placement\.jupiter$/.test(f.id));
}

/**
 * The exact paid-report request (prompt + schema + the anonymous fact pool it is validated against). Pure: used by
 * index.ts and by scripts/prompt-dump.mjs. The model sees "Person A/B" only.
 */
export function reportPrompt(m: MatchV2, tier: ContentTier, rel: Relationship) {
  const facts = factPool(m, ANON, tier);
  const spec = AI_SPEC[tier];
  const g = m.guna_milan;
  const header = tier === "match"
    ? `TASK: the full paid Kundli Milan report. Guna Milan ${g.total}/36 (${g.band}). Quote scores only from the koota facts (koota.*), with their exact numbers.`
    : "TASK: the paid Single Scan, a deep reading (and gentle roast) of Person A's OWN chart. Nobody else is in it.";
  return { prompt: partPrompt(spec, promptFacts(facts, tier), tier === "single" ? { a: ANON.a, b: "" } : ANON, rel, header), schema: partSchema(spec), spec, facts };
}
