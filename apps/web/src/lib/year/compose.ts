/**
 * Pure: engine /v2/year output + the user's answers → the "Your 2027" content. Free view vs full (paid) view are
 * separated here so the server can send only what's unlocked. The answers only choose EMPHASIS (which life areas a
 * month highlights); the maths never changes.
 */
import { seeded } from "../copy/id-lines";
import { BAND_WORD, FOCUS_HOUSES, FOCUS_LABEL, GRAHA_HI, HOUSE, MONTH_LINE, MONTH_NAMES, RETRO_LINE, SHANI_LINE, THEME, YEAR_LINE } from "./lines";

export type GrahaRow = { house: number; rashi: string; good: boolean; vedha_by: string | null; effect: number; retrograde: boolean };
export type EngineYear = {
  year: number; moon: { rashi: string; nakshatra: string };
  months: { month: number; score: number; band: string; shani: string | null; grahas: Record<string, GrahaRow> }[];
  best_month: number; toughest_month: number; year_score: number; year_band: string;
  dominant: Record<string, { house: number; months: number; good: boolean }>;
  sade_sati: { any: boolean; phases: string[]; by_month: (string | null)[] };
  ingresses: { graha: string; date: string; from: string; to: string; house_from_moon: number }[];
  retrogrades: { graha: string; start: string; end: string | null }[];
  dasha: { maha: string; antar: string; start: string; end: string }[];
  approximate_dasha: boolean;
};
export type Answers = { focus: keyof typeof FOCUS_HOUSES; status?: string; life?: string; lesson?: string };

const WEIGHT: Record<string, number> = { Saturn: 3, Jupiter: 3, Rahu: 2, Ketu: 1.5, Mars: 1.5, Sun: 1, Venus: 1, Mercury: 1 };
const fill = (s: string, lead: string, area: string) => s.replaceAll("{lead}", lead).replaceAll("{area}", area);
const fmt = (iso: string) => { const [, m, d] = iso.split("-").map(Number); return `${d} ${MONTH_NAMES[m - 1].slice(0, 3)}`; };

/** The graha that drives a month: biggest weighted effect, preferring the user's focus houses on ties. */
function leadOf(m: EngineYear["months"][number], focus: number[], want: number): [string, GrahaRow] {
  const rows = Object.entries(m.grahas);
  rows.sort(([a, ra], [b, rb]) => {
    const sa = WEIGHT[a] * ra.effect * want + (focus.includes(ra.house) ? 0.6 : 0);
    const sb = WEIGHT[b] * rb.effect * want + (focus.includes(rb.house) ? 0.6 : 0);
    return sb - sa;
  });
  return rows[0] as [string, GrahaRow];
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
  const month = (i: number): MonthOut => {
    const m = y.months[i];
    const good = m.band === "strong" || m.band === "good";
    const [lead, row] = leadOf(m, focus, good ? 1 : -1);
    const area = HOUSE[row.house].area;
    const dates: string[] = [];
    for (const g of y.ingresses) if (Number(g.date.slice(5, 7)) === i + 1 && g.graha !== "Mars")
      dates.push(`${fmt(g.date)}: ${GRAHA_HI[g.graha]} ${g.to} mein (${HOUSE[g.house_from_moon].short})`);
    for (const r of y.retrogrades) if (Number(r.start.slice(5, 7)) === i + 1 && r.start.startsWith(String(y.year)) && RETRO_LINE[r.graha])
      dates.push(`${fmt(r.start)}${r.end ? `–${fmt(r.end)}` : ""}: ${RETRO_LINE[r.graha]}`);
    return {
      month: i + 1, name: MONTH_NAMES[i], band: m.band, word: BAND_WORD[m.band],
      line: fill(seeded(MONTH_LINE[m.band], seed, `m${i}`), GRAHA_HI[lead], area),
      lead: GRAHA_HI[lead], area, shani: m.shani ? SHANI_LINE[m.shani] : null, dates,
    };
  };
  const themes = (["Jupiter", "Saturn", "Rahu", "Ketu"] as const).map((g) => {
    const d = y.dominant[g];
    return { graha: g, hi: GRAHA_HI[g], area: HOUSE[d.house].area, good: d.good, line: fill(THEME[g][d.good ? 0 : 1], GRAHA_HI[g], HOUSE[d.house].area) };
  });
  const shaniPhase = y.sade_sati.by_month.find(Boolean) ?? null;
  const keyDates = [
    ...y.ingresses.filter((g) => g.graha === "Saturn" || g.graha === "Jupiter" || g.graha === "Rahu").map((g) => `${fmt(g.date)}: ${GRAHA_HI[g.graha]} enters ${g.to}`),
    ...y.retrogrades.filter((r) => r.graha === "Mercury" && r.start.startsWith(String(y.year))).map((r) => `${fmt(r.start)}: Budh vakri`),
  ].slice(0, 6);
  const free: YearFree = {
    year: y.year, band: y.year_band, word: BAND_WORD[y.year_band],
    headline: seeded(YEAR_LINE[y.year_band], seed, "year"), focus: FOCUS_LABEL[a.focus] ?? FOCUS_LABEL.self,
    themes, best: month(y.best_month - 1), toughest: month(y.toughest_month - 1),
    shani: shaniPhase ? SHANI_LINE[shaniPhase] : null, sadeSati: y.sade_sati.any,
    dasha: y.dasha.map((d) => ({ maha: GRAHA_HI[d.maha], antar: GRAHA_HI[d.antar], from: d.start, to: d.end })),
    keyDates, strip: y.months.map((m) => ({ month: m.month, band: m.band })),
    moon: y.moon, approximateDasha: y.approximate_dasha,
  };
  return full ? { ...free, months: y.months.map((_, i) => month(i)) } : free;
}
