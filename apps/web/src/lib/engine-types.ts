/** Shapes returned by the astro service's POST /v2/match and /v2/chart (docs/engine-v2.md). Types only. */

export type Topic =
  | "chemistry" | "communication" | "emotions" | "fights" | "money"
  | "long_term" | "family" | "timing" | "red_flag" | "strength";

export type Finding = {
  id: string;
  topic: Topic;
  polarity: number;
  weight: number;
  title: string;
  evidence: string[];
  needs_birth_time: boolean;
  confidence: "high" | "medium" | "low";
};

export type PlanetV2 = {
  planet: string; sign: string; rashi?: string; sign_index: number; degree: number;
  nakshatra: string; pada: number; house: number | null; dignity: string;
  retrograde: boolean; combust: boolean; navamsa_sign?: string;
};

export type Yoga = {
  name: string; present: boolean; evaluated: boolean; rule: string; evidence: string[];
  strength?: string | null; planet?: string; planets?: string[]; cancelled?: boolean | null; needs_birth_time?: boolean;
};

/** Engine v5 (additive, absent on charts stored before it deployed). */
export type Ashtakavarga = { bav: Record<string, number[]>; sav: number[]; lagna_included: boolean; par: number; sav_par: number };
export type NakshatraInfo = {
  nakshatra: string; index: number; pada: number; lord: string; deity: string; symbol: string; theme: string;
  gana: string; pada_navamsa: string; pada_navamsa_rashi: string;
};
export type Dispositor = { of: string; lord: string; sign: string; rashi: string; house_from_moon: number; house: number | null; dignity?: string | null; own_sign: boolean };

export type DashaNow = {
  maha: string; antar: string; maha_start: string; maha_end: string;
  start: string; end: string; approximate: boolean;
};

export type ChartV2 = {
  time_known: boolean;
  sun_sign_western: string;
  sun_sign_vedic: string;
  moon: {
    rashi: string; sign: string; sign_index: number; nakshatra: string; nakshatra_index: number; pada: number;
    uncertain: { nakshatra: boolean; rashi: boolean };
    yoni?: string; gana?: string;
  };
  lagna: { sign: string; rashi: string; sign_index: number } | null;
  planets: PlanetV2[];
  mangal_dosh: { flag: boolean };
  yogas?: Yoga[];
  manglik?: {
    flag: boolean; effective: boolean; from_lagna: boolean | null; from_moon: boolean; from_venus: boolean;
    houses?: { lagna: number | null; moon: number; venus: number };
    cancellations: { rule: string; evidence: string[] | string }[];
  };
  navamsa?: { vargottama?: string[] };
  ashtakavarga?: Ashtakavarga;
  moon_nakshatra?: NakshatraInfo;
  lagna_nakshatra?: NakshatraInfo | null;
  moon_dispositor?: Dispositor;
  lagna_lord?: { planet: string; sign: string; rashi: string; house: number; dignity: string } | null;
  house_lords?: { house: number; sign: string; lord: string; lord_in_house: number }[] | null;
  /** Display-only real-sky positions at birth (engine ≥ v4): apparent RA/Dec in degrees, Rahu excluded. */
  sky?: { jd: number; lst: number; lat: number; bodies: Record<string, [ra: number, dec: number]> };
  ayanamsa?: number;
  dasha?: {
    approximate: boolean;
    current: DashaNow | null;
    antardashas?: { maha: string; start: string; end: string; antardashas: { lord: string; start: string; end: string }[] }[];
  };
};

export type KootaV = { name: string; score: number; max: number; detail: unknown };

export type GunaMilan = {
  total: number; max: 36; score_100: number; band: "low" | "average" | "good" | "excellent";
  kootas: KootaV[]; doshas: { nadi: boolean; bhakoot: boolean }; mangal: { a: boolean; b: boolean }; uncertain: boolean;
};

export type DoshaCancel = { present: boolean; cancelled: boolean; reason: string | null };

export type MatchV2 = {
  a: ChartV2;
  b: ChartV2;
  guna_milan: GunaMilan;
  compatibility: {
    findings: Finding[];
    summary: { chemistry_index: number; total?: number };
    dosha_cancellations: { nadi: DoshaCancel; bhakoot: DoshaCancel; adjusted_total: number };
    dasha_overlap: { date: string; a: DashaNow | null; b: DashaNow | null; phase: string };
    manglik: unknown;
  };
};
