/**
 * Report specs + assembly into the public Report shape (docs/rebuild-contracts.md). Pure.
 * Section ids/titles and the score block are fixed server-side; only paragraph text comes from the writer.
 */
import type { MatchV2 } from "../engine-types";
import { chipsFor, KOOTA_TITLE, type Fact } from "./facts";
import type { PartOut, PartSpec, StorySlide } from "./validate";

export type ContentTier = "single" | "match";

export const SECTION_TITLE: Record<string, string> = {
  chemistry: "Chemistry",
  communication: "Communication",
  fights: "Fights",
  money: "Money together",
  next_12_months: "The next 12 months",
  red_flags: "Red flags + fixes",
  doshas: "Doshas explained",
  survival_tips: "Survival tips",
  core: "Your core trio",
  power: "Planet power ranking",
  yogas: "Yogas you carry",
  era: "Your current era",
  manglik: "Manglik check",
};

export const MATCH_STORY = ["intro", "score", "chemistry", "communication", "fights", "red_flag", "timing", "tip", "verdict"];
export const SINGLE_STORY = ["intro", "core", "power", "yoga", "era", "manglik", "red_flag", "tip", "verdict"];

/** Match report is written in two parallel parts (latency); single in one. */
export const SPECS: Record<ContentTier, PartSpec[]> = {
  match: [
    { sections: [
      { id: "chemistry", min: 1, max: 2 }, { id: "communication", min: 1, max: 2 }, { id: "fights", min: 1, max: 3 },
      { id: "money", min: 1, max: 2 }, { id: "next_12_months", min: 1, max: 3 },
    ] },
    { sections: [{ id: "red_flags", min: 1, max: 3 }, { id: "doshas", min: 1, max: 2 }, { id: "survival_tips", min: 2, max: 3 }],
      verdict: true, story: MATCH_STORY },
  ],
  single: [
    { sections: [
      { id: "core", min: 1, max: 2 }, { id: "power", min: 1, max: 3 }, { id: "yogas", min: 1, max: 2 }, { id: "era", min: 1, max: 2 },
      { id: "manglik", min: 1, max: 1 }, { id: "red_flags", min: 1, max: 2 }, { id: "survival_tips", min: 2, max: 3 },
    ], verdict: true, story: SINGLE_STORY },
  ],
};

/** The AI writes each report in ONE request (minimises requests on rate-limited tiers). */
export const AI_SPEC: Record<ContentTier, PartSpec> = {
  match: { sections: SPECS.match.flatMap((p) => p.sections ?? []), verdict: true, story: MATCH_STORY },
  single: SPECS.single[0],
};

export type Report = {
  tier: "single" | "match" | "squad";
  score: null | { value: number; guna: number; gunaMax: 36; kootas: { id: string; title: string; score: number; max: number; line: string }[] };
  sections: { id: string; title: string; paragraphs: { text: string; chips: string[]; cites: string[] }[] }[];
  verdict: string;
  tips: string[];
  redFlags: { text: string; chips: string[]; cites: string[] }[];
  story: (Omit<StorySlide, "cites"> & { cites: string[] })[];
  squad?: { inviteUrl: string; members?: number };
  timeUnknown: boolean;
  ai: boolean;
  /** content version (writer/index.ts REPORT_V); older cached reports are rewritten once */
  v?: number;
};

function kootaLine(name: string, score: number, max: number): string {
  const r = max ? score / max : 0;
  const t = KOOTA_TITLE[name] ?? name;
  if (r >= 0.99) return `Full marks on ${t.toLowerCase()}.`;
  if (r >= 0.6) return "Solid. More yes than no.";
  if (r > 0) return "Half-half. Workable with effort.";
  return name === "nadi" || name === "bhakoot" ? "Zero here: see Doshas explained for cancellations." : "Zero here. Handle with humour.";
}

export function scoreBlock(m: MatchV2): NonNullable<Report["score"]> {
  const g = m.guna_milan;
  return {
    value: g.score_100, guna: g.total, gunaMax: 36,
    kootas: g.kootas.map((k) => ({ id: k.name, title: KOOTA_TITLE[k.name] ?? k.name, score: k.score, max: k.max, line: kootaLine(k.name, k.score, k.max) })),
  };
}

/** Merge validated parts into the stored report (chips derived here from cited facts, never from the model). */
export function assembleReport(tier: ContentTier, parts: PartOut[], facts: Fact[], m: MatchV2, ai: boolean): Report {
  const byId = new Map(facts.map((f) => [f.id, f]));
  const order = SPECS[tier].flatMap((s) => (s.sections ?? []).map((x) => x.id));
  const all = parts.flatMap((p) => p.sections);
  const sections = order.map((id) => {
    const s = all.find((x) => x.id === id);
    return {
      id, title: SECTION_TITLE[id] ?? id,
      paragraphs: (s?.paragraphs ?? []).map((p) => ({ text: p.text, cites: p.cites, chips: chipsFor(p.cites, byId, { text: p.text }) })),
    };
  });
  const verdictPart = parts.find((p) => p.verdict)?.verdict;
  const story = parts.find((p) => p.story)?.story ?? [];
  const sec = (id: string) => sections.find((s) => s.id === id)?.paragraphs ?? [];
  return {
    tier,
    score: tier === "match" ? scoreBlock(m) : null,
    sections,
    verdict: verdictPart?.text ?? "",
    tips: sec("survival_tips").map((p) => p.text),
    redFlags: sec("red_flags").map((p) => ({ text: p.text, chips: p.chips, cites: p.cites })),
    story,
    timeUnknown: tier === "single" ? !m.a.time_known : !m.a.time_known || !m.b.time_known,
    ai,
  };
}

/** Every cite in a stored report exists in the pool (used by tests and as a last server-side guard). */
export function reportCitesValid(r: Report, facts: Fact[]): boolean {
  const ids = new Set(facts.map((f) => f.id));
  const cites = [
    ...r.sections.flatMap((s) => s.paragraphs.flatMap((p) => p.cites)),
    ...r.story.flatMap((s) => s.cites),
    ...r.redFlags.flatMap((x) => x.cites),
  ];
  const paras = r.sections.flatMap((s) => s.paragraphs);
  return cites.length > 0 && cites.every((c) => ids.has(c)) && paras.every((p) => p.cites.length > 0) && r.story.every((s) => s.cites.length > 0);
}
