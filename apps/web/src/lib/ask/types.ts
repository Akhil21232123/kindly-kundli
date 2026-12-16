/** Engine v7 shapes (services/astro/app/ask.py): /v2/ask and /v2/decide. Months are "YYYY-MM". */
export type TopicKey = "career" | "study" | "love" | "marriage" | "money" | "business" | "travel" | "family" | "self";
export type Strength = "strong" | "good" | "mixed" | "demanding" | "quiet";

export type Evidence = {
  kind: "gochar" | "inward" | "drishti" | "karaka" | "dasha" | "double";
  graha: string | null; months: string[]; weight: number; effect: "supports" | "tests" | "mixed" | "blocked";
  house?: number; from?: string; rashi?: string; classically_good?: boolean; bindus?: number; vedha_months?: string[];
  level?: "maha" | "antar" | "pratyantar"; links?: string[]; dignity?: string; rule: string;
};
export type NatalEvidence = {
  kind: "lord" | "occupant" | "sav" | "karaka_natal" | "yoga"; graha?: string; house?: number; lord_in?: number;
  dignity?: string; combust?: boolean; neecha_bhanga?: boolean; bindus?: number; name?: string; planets?: string[]; effect: string; rule: string;
};
export type DashaNow = { level: "maha" | "antar" | "pratyantar"; graha: string; links: string[]; dignity: string };
export type VargaRow = { graha: string; role: string; rashi: string; dignity: "exalted" | "debilitated" | "own" | null; vargottama?: boolean };
export type TiltSignal = { signal: string; graha: string | null; house?: number; dignity?: string };
export type Hook =
  | { kind: "gochar" | "inward" | "drishti"; graha: string; house: number; from: string; count: number; of: number; effect: string }
  | { kind: "double"; house: number; from: "lagna"; count: number; of: number }
  | { kind: "dasha"; graha: string; level: string; links: string[]; of: number };

export type TopicReading = {
  key: TopicKey; title: string; houses: number[]; main: number[]; karakas: string[]; reference: "lagna" | "chandra";
  strength: Strength; score: number; promise: number; promise_word: "strong" | "steady" | "needs effort";
  peak: string[]; hard: string[]; monthly: number[]; evidence: Evidence[]; natal: NatalEvidence[];
  dasha: { now: DashaNow[]; antar_changes: { ym: string; maha: string; antar: string; links: string[]; dignity: string }[]; pratyantar_linked: string[] } | null;
  double_transit: { house: number; months: string[] }[];
  shani_phase: { phase: string; months: string[] }[];
  yogas: { name: string; planets: string[]; rule: string | null }[];
  hook: Hook | null;
  navamsa?: { grahas: VargaRow[]; reference: string; rule: string };
  d10?: { grahas: VargaRow[]; rule: string } | null;
  tilt?: { tilt: "job" | "business" | "both"; job: TiltSignal[]; business: TiltSignal[]; reference: string };
  travel?: { verdict: "abroad" | "long" | "short" | "quiet"; abroad: string[]; long: string[]; short: string[]; promise_strong: boolean; lord12: string; lord9: string; approximate: boolean; rule: string };
};

type Base = {
  version: number; start: string; months: number; window: string[]; time_known: boolean;
  moon: { rashi: string; nakshatra: string }; lagna: string | null; approximate_dasha: boolean;
};
export type EngineAsk = Base & { topic: TopicKey; reading: TopicReading };
export type Remedy = { graha: string; why: string; day: string; mantra: string; charity: string; colour: string; habit: string };
export type EngineDecide = Base & {
  sections: Record<"career" | "business" | "study" | "love" | "marriage" | "money" | "travel" | "family", TopicReading>;
  moves: { best: { ym: string; band: string; peaks: string[] }[]; light: { ym: string; band: string }[]; bands: string[]; rule: string };
  remedies: Remedy[];
};
