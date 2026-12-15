/**
 * Pure: engine /v2/year output + the user's answers → the "Your 2027" content. Free view vs full (paid) view are
 * separated here so the server can send only what's unlocked. The answers only choose EMPHASIS (which life areas a
 * month highlights); the maths never changes.
 */
import { seeded } from "../copy/id-lines";
import { BAND_WORD, FOCUS_HOUSES, FOCUS_LABEL, GRAHA_HI, HOUSE, MONTH_LINE, MONTH_NAMES, RETRO_LINE, SHANI_LINE, THEME, YEAR_LINE } from "./lines";

/** bindus / bindu_strength / av_effect: engine v5 Ashtakavarga weighting (absent on years stored before it). */
export type GrahaRow = { house: number; rashi: string; good: boolean; vedha_by: string | null; effect: number; retrograde: boolean;
  bindus?: number; bindu_strength?: number; av_effect?: number };
export type EngineYear = {
  year: number; moon: { rashi: string; nakshatra: string };
  months: { month: number; score: number; band: string; shani: string | null; grahas: Record<string, GrahaRow>;
    dasha?: { maha: string; antar: string; pratyantar: string } | null;
    lagna?: { houses: Record<string, number>; double_transit: number[] } }[];
  best_month: number; toughest_month: number; year_score: number; year_band: string;
  dominant: Record<string, { house: number; months: number; good: boolean; bindus?: number; rashi?: string }>;
  weighting?: "ashtakavarga" | "house";
  lagna?: { double_transit: { house: number; months: number[] }[] } | null;
  sade_sati: { any: boolean; phases: string[]; by_month: (string | null)[] };
  ingresses: { graha: string; date: string; from: string; to: string; house_from_moon: number }[];
  retrogrades: { graha: string; start: string; end: string | null }[];
  dasha: { maha: string; antar: string; start: string; end: string }[];
  approximate_dasha: boolean;
};
export type Answers = { focus: keyof typeof FOCUS_HOUSES; status?: string; life?: string; lesson?: string };

const WEIGHT: Record<string, number> = { Saturn: 3, Jupiter: 3, Rahu: 2, Ketu: 1.5, Mars: 1.5, Sun: 1, Venus: 1, Mercury: 1 };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Fill a template; "{Area}" = capitalised area. Also capitalises every sentence start. */
const fill = (s: string, lead: string, area: string) =>
  s.replaceAll("{lead}", lead).replaceAll("{Area}", cap(area)).replaceAll("{area}", area)
    .replace(/(^|[.:!?]\s+)([a-z])/g, (_, p: string, c: string) => p + c.toUpperCase());
/** Stable 0..n-1 from a seed string. */
const hashIdx = (s: string, n: number) => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) % n; };
const fmt = (iso: string) => { const [, m, d] = iso.split("-").map(Number); return `${d} ${MONTH_NAMES[m - 1].slice(0, 3)}`; };

/**
 * The graha that drives a month: biggest weighted effect in the month's direction, preferring the user's focus
 * houses and grahas that change sign that month; avoids repeating last month's lead when another graha qualifies.
 */
function leadOf(m: EngineYear["months"][number], focus: number[], want: number, moved: Set<string>, prev: string | null): [string, GrahaRow] {
  const eff = (r: GrahaRow) => r.av_effect ?? r.effect; // Ashtakavarga-weighted when the engine gave bindus
  const score = ([g, r]: [string, GrahaRow]) => WEIGHT[g] * eff(r) * want + (focus.includes(r.house) ? 0.6 : 0) + (moved.has(g) ? 1.2 : 0);
  const rows = (Object.entries(m.grahas) as [string, GrahaRow][]).sort((a, b) => score(b) - score(a));
  const alt = rows.find(([g, r]) => g !== prev && eff(r) * want > 0);
  return rows[0][0] === prev && alt ? alt : rows[0];
}

export type MonthOut = { month: number; name: string; band: string; word: string; line: string; lead: string; area: string; shani: string | null; dates: string[] };
export type YearFree = {
  year: number; band: string; word: string; headline: string; focus: string;
  themes: { graha: string; hi: string; area: string; good: boolean; line: string }[];
  best: MonthOut; toughest: MonthOut;
  shani: string | null; sadeSati: boolean;
  dasha: { maha: string; antar: string; from: string; to: string }[];
  keyDates: string[];
  strip: { month: number; band: string }[];       // 12 bands, no detail (free teaser of the shape of the year)
  moon: { rashi: string; nakshatra: string };
  approximateDasha: boolean;
};
export type YearFull = YearFree & { months: MonthOut[] };

export function composeYear(y: EngineYear, a: Answers, seed: string, full: boolean): YearFree | YearFull {
  const focus = FOCUS_HOUSES[a.focus] ?? FOCUS_HOUSES.self;
  const shaniFirst = new Set<number>();
  y.months.forEach((m, i) => { if (m.shani && (i === 0 || y.months[i - 1].shani !== m.shani)) shaniFirst.add(i); });
  const leads: (string | null)[] = [];
  const used: Record<string, number> = {};
  const month = (i: number, seq = false): MonthOut => {
    const m = y.months[i];
    const good = m.band === "strong" || m.band === "good";
    const moved = new Set(y.ingresses.filter((g) => Number(g.date.slice(5, 7)) === i + 1).map((g) => g.graha));
    const [lead, row] = leadOf(m, focus, good ? 1 : -1, moved, seq && i > 0 ? leads[i - 1] : null);
    if (seq) leads[i] = lead;
    const area = HOUSE[row.house].area;
    const bank = MONTH_LINE[m.band];
    const k = seq ? (used[m.band] = (used[m.band] ?? -1) + 1) : 0;
    const line = bank[(hashIdx(seed + m.band, bank.length) + k + (seq ? 0 : i)) % bank.length];
    const dates: string[] = [];
    for (const g of y.ingresses) if (Number(g.date.slice(5, 7)) === i + 1 && g.graha !== "Mars")
      dates.push(`${fmt(g.date)}: ${GRAHA_HI[g.graha]} ${g.to} mein (${HOUSE[g.house_from_moon].short})`);
    for (const r of y.retrogrades) if (Number(r.start.slice(5, 7)) === i + 1 && r.start.startsWith(String(y.year)) && RETRO_LINE[r.graha])
      dates.push(`${fmt(r.start)}${r.end ? `–${fmt(r.end)}` : ""}: ${RETRO_LINE[r.graha]}`);
    return {
      month: i + 1, name: MONTH_NAMES[i], band: m.band, word: BAND_WORD[m.band],
      line: fill(line, GRAHA_HI[lead], area),
      lead: GRAHA_HI[lead], area, shani: m.shani && (!seq || shaniFirst.has(i)) ? SHANI_LINE[m.shani] : null, dates,
    };
  };
  const themes = (["Jupiter", "Saturn", "Rahu", "Ketu"] as const).map((g) => {
    const d = y.dominant[g];
    // Ashtakavarga support of the sign it transits (engine v5): said in words, no digits
    const sup = d.bindus == null ? "" : d.bindus >= 5 ? ` ${d.rashi} mein ${GRAHA_HI[g]} ko Ashtakavarga ka strong support hai, toh asar zyada dikhega.`
      : d.bindus <= 2 ? ` ${d.rashi} mein ${GRAHA_HI[g]} ke Ashtakavarga bindu kam hain, toh asar halka rahega.` : "";
    return { graha: g, hi: GRAHA_HI[g], area: HOUSE[d.house].area, good: d.good, line: fill(THEME[g][d.good ? 0 : 1], GRAHA_HI[g], HOUSE[d.house].area) + sup };
  });
  const shaniPhase = y.sade_sati.by_month.find(Boolean) ?? null;
  const keyDates = [
    ...y.ingresses.filter((g) => g.graha === "Saturn" || g.graha === "Jupiter" || g.graha === "Rahu").map((g) => [g.date, `${fmt(g.date)}: ${GRAHA_HI[g.graha]} enters ${g.to}`]),
    ...y.retrogrades.filter((r) => r.graha === "Mercury" && r.start.startsWith(String(y.year))).map((r) => [r.start, `${fmt(r.start)}: Budh vakri`]),
  ].sort((a, b) => a[0].localeCompare(b[0])).slice(0, 7).map((x) => x[1]);
  const free: YearFree = {
    year: y.year, band: y.year_band, word: BAND_WORD[y.year_band],
    headline: seeded(YEAR_LINE[y.year_band], seed, "year"), focus: FOCUS_LABEL[a.focus] ?? FOCUS_LABEL.self,
    themes, best: month(y.best_month - 1), toughest: month(y.toughest_month - 1),
    shani: shaniPhase ? SHANI_LINE[shaniPhase] : null, sadeSati: y.sade_sati.any,
    dasha: y.dasha.map((d) => ({ maha: GRAHA_HI[d.maha], antar: GRAHA_HI[d.antar], from: d.start, to: d.end })),
    keyDates, strip: y.months.map((m) => ({ month: m.month, band: m.band })),
    moon: y.moon, approximateDasha: y.approximate_dasha,
  };
  return full ? { ...free, months: y.months.map((_, i) => month(i, true)) } : free;
}
