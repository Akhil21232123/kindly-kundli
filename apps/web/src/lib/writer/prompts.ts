/**
 * Prompts and JSON schemas for the AI writer. Pure. The model receives ONLY computed facts
 * (ids + titles + evidence, built with the ANON labels "Person A"/"Person B"), and the relationship type.
 * Never nicknames, birth dates, times or places; real labels are substituted back server-side.
 */
import type { Fact, Labels } from "./facts";
import type { Relationship } from "./fallback";
import { SECTION_TITLE, type ContentTier } from "./report";
import type { PartSpec } from "./validate";
import { TEASER_IDS } from "./validate";

export const STYLE = `You write copy for AstroApocalypse, an entertainment-only Vedic astrology app for Indian Gen Z.
Voice: funny, warm, roast-y but kind. Light Hinglish is welcome (yaar, scene, kalesh, bas, pakka). Short punchy sentences, mobile-first.
HARD RULES (breaking any = output rejected):
1. Use ONLY the facts given. Every paragraph/slide cites 1-4 fact ids in "cites", copied exactly. Never state a placement, yoga, period, date, score or dosha that is not in a cited fact's title or evidence.
2. Roast the stars, never the person: no jokes about body, looks, weight, skin, height, caste, religion, gender, sexuality or family. No slurs, no swearing.
3. No predictions about health, illness, fertility, children, death, marriage outcomes (will/won't marry, divorce, breakup) or losing money. Talk about vibes and themes, not events.
4. Never mention Varna or any caste label.
5. Refer to people only by the labels given. Do not invent names.
6. It's for entertainment: playful, never fatalistic. Explain doshas calmly, always with their cancellations when the facts give them.
Output JSON only, matching the schema.`;

const REL: Record<Relationship, string> = {
  partner: "a couple", crush: "a crush (not together yet)", ex: "exes (keep it light, no 'get back together' predictions)",
  bestie: "best friends (platonic)", cofounder: "startup cofounders (platonic, work)", roommate: "roommates (platonic)",
};

/** Compact one-line-per-fact encoding to keep tokens (and cost) low. */
export function factLines(facts: Fact[]): string {
  return facts
    .map((f) => `${f.id} | ${f.title} | ${f.evidence.filter((e) => !e.startsWith("rule:")).join("; ")} | ${f.topic} ${f.polarity > 0 ? "+" : ""}${f.polarity}${f.confidence === "high" ? "" : ` (${f.confidence} confidence)`}`)
    .join("\n");
}

export function freePrompt(facts: Fact[], L: Labels, rel: Relationship): string {
  return `Relationship: ${REL[rel]}. People: "${L.a}" (facts chart.a.*), "${L.b}" (facts chart.b.*).
Write:
- roasts: exactly 2, key "a" and key "b". Each roasts that person's OWN chart in max 30 words, cites only that person's facts. No digits.
- teasers: exactly 3 titles for locked report sections with ids ${TEASER_IDS.join(", ")} (meaning: biggest fight trigger, red flag ranking, survival tip). Max 7 words each, tease without revealing anything, no digits.
FACTS (id | title | evidence | topic polarity):
${factLines(facts)}`;
}

export function partPrompt(spec: PartSpec, facts: Fact[], L: Labels, rel: Relationship, header: string): string {
  const secs = (spec.sections ?? []).map((s) => `- ${s.id} ("${SECTION_TITLE[s.id]}"): ${s.min}-${s.max} paragraphs, 15-60 words each${HINT[s.id] ? `. ${HINT[s.id]}` : ""}`).join("\n");
  const extra = [
    spec.verdict ? "- verdict: one paragraph, 15-45 words, the overall call, cites the strongest facts." : "",
    spec.story ? `- story: exactly ${spec.story.length} slides in this order of kind: ${spec.story.join(", ")}. Title max 6 words, body max 25 words, each cites facts.` : "",
  ].filter(Boolean).join("\n");
  return `${header}
Relationship: ${REL[rel]}. People: "${L.a}"${L.b ? ` and "${L.b}"` : ""}.
Write these sections:
${secs}
${extra}
FACTS (id | title | evidence | topic polarity):
${factLines(facts)}`;
}

const HINT: Record<string, string> = {
  fights: "First paragraph starts with 'Biggest fight trigger:' and names the most negative fights/red_flag fact",
  money: "Only from money facts; if none, say no money contact fired and keep it light. Never predict loss",
  next_12_months: "Use the dasha facts with their dates; themes only, no events",
  red_flags: "Ranked, most serious first. Each paragraph = one flag + 'Fix:' with a practical fix",
  doshas: "Explain Nadi/Bhakoot/Manglik facts calmly, include cancellations",
  survival_tips: "Each paragraph is one practical tip tied to a fact",
  power: "Rank planets strongest to weakest using dignity facts",
  era: "Current and next dasha with dates; themes only",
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
