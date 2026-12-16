/**
 * Daily Kalesh v2: the engine's complete day for one city (services/astro/app/daily.py, GET /engage/day). Pure types
 * and small display helpers; safe on client and server. Nothing here computes astrology: the engine did.
 */
export type At = { time: string; next_day?: true };
export type Span = { start: string; end: string; next_day?: true; starts_next_day?: true };
export type Chog = Span & { name: "Amrit" | "Shubh" | "Labh" | "Char" | "Udveg" | "Kaal" | "Rog"; lord: string; quality: "best" | "good" | "fine" | "avoid"; use: string; overlaps?: string[] };
export type Doings = { good_for: string[]; avoid: string[] };
export type TaraInfo = { tara: string; index: number; count: number; quality: "mixed" | "good" | "tense" | "best"; meaning: string };
export type ChandraBala = { house: number; quality: "good" | "neutral" | "weak" | "chandrashtama" };

export type DayReport = {
  date: string;
  city: { name: string; tz: string };
  approx: boolean;
  sunrise: string; sunset: string; next_sunrise: string; day_length_min: number;
  vara: { name: string; lord: string; nature: string; focus: string; colour: string; hex: string; mantra: string; daana: string };
  tithi: { index: number; name: string; paksha: "Shukla" | "Krishna"; class: string; meaning: string; ends?: At; next?: { index: number; name: string; paksha: string; class: string } } & Doings;
  nakshatra: { name: string; index: number; pada: number; lord: string; nature: string; label: string; ends?: At;
    next?: { name: string; index: number; lord: string; nature: string; label: string } & Doings } & Doings;
  yoga: { name: string; index: number; inauspicious: boolean; ends?: At; next?: { name: string; inauspicious: boolean } };
  karana: { name: string; vishti: boolean; fixed: boolean };
  karanas: (Span & { name: string; vishti: boolean; fixed: boolean })[];
  bhadra: (Span & { name: string })[];
  moon_sign: { rashi: string; sign_index: number; changes?: At; next?: { rashi: string; sign_index: number } };
  kaal: { rahu_kaal: Span; yamaganda: Span; gulika: Span };
  abhijit: Span & { valid: boolean; note?: string };
  choghadiya: { day: Chog[]; night: Chog[] };
  best_window: (Span & { name: string; quality: string }) | null;
  good_windows: (Span & { name: string })[];
  disha_shool: { direction: string; remedy: string; free: string[]; lord_direction?: string };
  people: {
    by_rashi: { from?: At; moon_rashi: string; chandrashtama: string; allies: string; easy: string[]; weak: string[] }[];
    by_nakshatra: { today: string; tense: Record<"Vipat" | "Pratyari" | "Naidhana", string[]>; supportive: Record<"Sampat" | "Sadhaka" | "Mitra" | "Parama Mitra", string[]> };
  };
  ingress: { graha: string; from: string; to: string; sign_index: number }[];
  stations: { graha: string; turns: "retrograde" | "direct" }[];
  personal?: {
    moon_rashi: string; chandra_bala: ChandraBala; chandra_bala_later?: ChandraBala & { from: At; transit_rashi: string };
    chandrashtama: { today: boolean; ends?: At; starts?: At };
    janma_nakshatra?: string; tara_bala?: TaraInfo; tara_bala_later?: TaraInfo & { from: At };
  };
};

/** "14:02" → "2:02 pm"; `next_day` adds "(tomorrow)" only where it helps. */
export function hm(t: string) {
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}
export const at = (a: At | undefined) => (a ? `${hm(a.time)}${a.next_day ? " (after midnight)" : ""}` : "");
export const span = (s: Span) => `${hm(s.start)}–${hm(s.end)}`;

export const ORD = (n: number) => n + (n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th");

/** Whose day, as stored on a pass row: 'c:<sky>' or 'r:<moon>:<nak|x>'. */
export const subjectOf = (c: { skyId: string | null; moon: number; nak: number | null }) =>
  c.skyId ? `c:${c.skyId}` : `r:${c.moon}:${c.nak ?? "x"}`;

/** The free page's teaser: section names only (what the full report contains). */
export const REPORT_SECTIONS = [
  "Overview of the day", "Hour by hour", "Do today", "Avoid today", "People: who to avoid, who to seek",
  "Work and study", "Love and friends", "Money habits", "Mood and energy", "Remedy of the day",
] as const;
