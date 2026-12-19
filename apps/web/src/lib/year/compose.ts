/**
 * Pure: engine /v2/year output + the user's answers → the "Your year ahead" content. Free view vs full (paid) view are
 * separated here so the server can send only what's unlocked. The answers only choose EMPHASIS (which graha leads a
 * month's lines); the maths never changes. Every string here is computed-fact wording (lines.ts): the AI reading
 * (writer/year.ts) fills `headline` / `line`; when it can't, the page shows these fact lines instead.
 */
import { AREA_ABOUT, AREA_DEVA, AREA_ORDER, AREA_TITLE, areaFallback, areaHook, evidenceLine, goodDaysLine, monthAdvice, monthHook, monthNames, natalLine, openAreas,
  STRENGTH_WORD, TRAVEL_WORD, travelEvidence, travelHook, travelLine, type AreaKey, type EngineArea, type EngineTravel, type Strength } from "./areas";
import { BAND_WORD, FOCUS_HOUSES, FOCUS_LABEL, GRAHA_HI, HOUSE, MONTH_NAMES, ORD, RETRO_LINE, rowLine, SHANI_LINE, supportWord } from "./lines";

/** bindus / bindu_strength / av_effect: engine v5 Ashtakavarga weighting (absent on years stored before it). */
export type GrahaRow = { house: number; rashi: string; good: boolean; vedha_by: string | null; effect: number; retrograde: boolean;
  bindus?: number; bindu_strength?: number; av_effect?: number };
export type EngineYear = {
  year: number; moon: { rashi: string; nakshatra: string };
  months: { month: number; score: number; band: string; shani: string | null; grahas: Record<string, GrahaRow>;
    dasha?: { maha: string; antar: string; pratyantar: string } | null;
    lagna?: { houses: Record<string, number>; double_transit: number[] }; good_days?: string[] }[];
  best_month: number; toughest_month: number; year_score: number; year_band: string;
  dominant: Record<string, { house: number; months: number; good: boolean; bindus?: number; rashi?: string }>;
  weighting?: "ashtakavarga" | "house";
  lagna?: { double_transit: { house: number; months: number[] }[] } | null;
  sade_sati: { any: boolean; phases: string[]; by_month: (string | null)[] };
  ingresses: { graha: string; date: string; from: string; to: string; house_from_moon: number }[];
  retrogrades: { graha: string; start: string; end: string | null }[];
  dasha: { maha: string; antar: string; start: string; end: string }[];
  approximate_dasha: boolean;
  /** engine v6 (additive): life areas, the travel verdict and good days per month; absent on older rows / engines */
  areas_version?: number; areas?: EngineArea[]; travel?: EngineTravel;
};
export type Answers = { focus: keyof typeof FOCUS_HOUSES; status?: string; life?: string; lesson?: string };
/** The year is made straight from birth details now (owner, 19 Dec: no questions); old rows keep their answers. */
export const NO_ANSWERS: Answers = { focus: "whole" };

const WEIGHT: Record<string, number> = { Saturn: 3, Jupiter: 3, Rahu: 2, Ketu: 1.5, Mars: 1.5, Sun: 1, Venus: 1, Mercury: 1 };
const fmt = (iso: string) => { const [, m, d] = iso.split("-").map(Number); return `${d} ${MONTH_NAMES[m - 1].slice(0, 3)}`; };
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const mon = (iso: string) => MONTH_NAMES[Number(iso.slice(5, 7)) - 1].slice(0, 3);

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

/**
 * line / headline / theme line: the AI's words (null until written, or when it can't be); facts: the computed lines.
 * hook: one computed teaser line (band + lead graha + house), the only month text in the free view.
 * do / avoid / goodDays / period / facts: PAID only (the free view never carries them): do / avoid are the AI's words,
 * or the fixed advice for the lead graha's house.
 */
export type MonthOut = { month: number; name: string; band: string; word: string; line: string | null; hook: string; facts: string[]; lead: string; area: string;
  shani: string | null; dates: string[]; do?: string; avoid?: string; goodDays?: string; period?: string };
/** A month shown in the free view: its hook only, with why it is shown (this month, next month, best, toughest). */
export type MonthPeek = { month: number; name: string; band: string; word: string; tags: string[]; line: string };
/**
 * One life area. Locked cards carry ONLY the title, strength and peak-month names: their reading, evidence and hard
 * months are never sent to the browser before payment (the page draws placeholder bars instead).
 */
export type AreaCard = {
  key: AreaKey; title: string; deva: string; about: string; strength: Strength; word: string; peaks: string[]; open: boolean;
  possible?: string; succeed?: string; hard?: string[]; evidence?: string[]; natal?: string[];
  /** locked cards only: one true teaser sentence from the area's strongest evidence (or the travel window) */
  hook?: string;
  travel?: { word: string; line: string; evidence: string[] }; ai?: boolean;
};
export type YearFree = {
  year: number; band: string; word: string; headline: string | null; shape: string; focus: string;
  themes: { graha: string; hi: string; area: string; good: boolean; line: string | null; fact: string }[];
  best: MonthOut; toughest: MonthOut;
  shani: string | null; sadeSati: boolean;
  dasha: { maha: string; antar: string; from: string; to: string }[];
  keyDates: string[];
  strip: { month: number; band: string }[];       // 12 bands, no detail (free teaser of the shape of the year)
  moon: { rashi: string; nakshatra: string };
  approximateDasha: boolean;
  /** true when the AI wrote the free text (set by yearView) */
  ai: boolean;
  /** life areas (engine v6); null on rows from an older engine */
  areas: AreaCard[] | null;
  lockedAreas: number;
  /** free view: this month and next (January and February before 2027 starts), best and toughest, as hooks */
  peek: MonthPeek[];
};
export type YearFull = YearFree & { months: MonthOut[]; monthsAi: boolean; areasAi: boolean };

/** The area cards: all open when `full`, else the two `openAreas` picks; locked ones carry no reading at all. */
export function composeAreas(y: EngineYear, a: Answers, full: boolean): AreaCard[] | null {
  if (!y.areas?.length) return null;
  const open = new Set(full ? AREA_ORDER : openAreas(y.areas, a.focus, a.status));
  const used = new Set<string>(); // hook lines already given to another locked card
  return AREA_ORDER.map((k) => y.areas!.find((x) => x.key === k)).filter((x): x is EngineArea => !!x).map((x) => {
    const card: AreaCard = { key: x.key, title: AREA_TITLE[x.key], deva: AREA_DEVA[x.key], about: AREA_ABOUT[x.key], strength: x.strength,
      word: STRENGTH_WORD[x.strength], peaks: monthNames(x.peak_months), open: open.has(x.key) };
    if (!card.open) {
      const hook = (x.key === "travel" && y.travel ? travelHook(y.travel) : null) ?? areaHook(x, used);
      return hook ? { ...card, hook } : card;
    }
    const tl = x.key === "travel" && y.travel ? travelLine(y.travel) : undefined;
    const fb = areaFallback(x, tl, full);
    const named = new Set<string>();
    return { ...card, possible: fb.possible, succeed: fb.succeed, hard: monthNames(x.hard_months), ai: false,
      evidence: x.evidence.slice(0, 6).map((e) => evidenceLine(e, named, full)),
      natal: x.natal.map(natalLine).filter((l): l is string => !!l).slice(0, 4),
      ...(x.key === "travel" && y.travel ? { travel: { word: TRAVEL_WORD[y.travel.verdict], line: tl!, evidence: travelEvidence(y.travel) } } : {}) };
  });
}

/** A month's drivers, biggest weighted effect first (Ashtakavarga-weighted when the engine gave bindus). */
export function driversOf(m: EngineYear["months"][number], n = 3): [string, GrahaRow][] {
  return (Object.entries(m.grahas) as [string, GrahaRow][])
    .sort(([a, x], [b, y]) => WEIGHT[b] * Math.abs(y.av_effect ?? y.effect) - WEIGHT[a] * Math.abs(x.av_effect ?? x.effect)).slice(0, n);
}

/** The month "now" is in this reading's year (India time): January (`before`) until the year starts, null after it. */
export type Now = { month: number; before: boolean } | null;
export function nowMonth(year: number, today = new Date()): Now {
  const ist = new Date(today.getTime() + 330 * 60_000);
  const yy = ist.getUTCFullYear();
  return yy < year ? { month: 1, before: true } : yy === year ? { month: ist.getUTCMonth() + 1, before: false } : null;
}

export function composeYear(y: EngineYear, a: Answers, full: boolean, now: Now = nowMonth(y.year)): YearFree | YearFull {
  const focus = FOCUS_HOUSES[a.focus] ?? FOCUS_HOUSES.whole;
  const shaniFirst = new Set<number>();
  y.months.forEach((m, i) => { if (m.shani && (i === 0 || y.months[i - 1].shani !== m.shani)) shaniFirst.add(i); });
  const leads: (string | null)[] = [];
  const month = (i: number, seq = false): MonthOut => {
    const m = y.months[i];
    const good = m.band === "strong" || m.band === "good";
    const moved = new Set(y.ingresses.filter((g) => Number(g.date.slice(5, 7)) === i + 1).map((g) => g.graha));
    const [lead, row] = leadOf(m, focus, good ? 1 : -1, moved, seq && i > 0 ? leads[i - 1] : null);
    if (seq) leads[i] = lead;
    const others = driversOf(m, 3).filter(([g]) => g !== lead).slice(0, 2);
    const dates: string[] = [];
    for (const g of y.ingresses) if (Number(g.date.slice(5, 7)) === i + 1 && g.graha !== "Mars")
      dates.push(`${fmt(g.date)}: ${GRAHA_HI[g.graha]} enters ${g.to} (${ORD(g.house_from_moon)} from Chandra: ${HOUSE[g.house_from_moon].short})`);
    for (const r of y.retrogrades) if (Number(r.start.slice(5, 7)) === i + 1 && r.start.startsWith(String(y.year)) && RETRO_LINE[r.graha])
      dates.push(`${fmt(r.start)}${r.end ? `–${fmt(r.end)}` : ""}: ${RETRO_LINE[r.graha]}`);
    const up = (row.av_effect ?? row.effect) > 0;
    const adv = monthAdvice(row.house, up);
    const hook = monthHook(MONTH_NAMES[i], BAND_WORD[m.band], lead, row.house, up, row.bindus);
    return {
      month: i + 1, name: MONTH_NAMES[i], band: m.band, word: BAND_WORD[m.band], line: null, hook,
      facts: full ? [rowLine(lead, row), ...others.map(([g, r]) => rowLine(g, r))] : [],
      lead: GRAHA_HI[lead], area: HOUSE[row.house].area, shani: m.shani && (!seq || shaniFirst.has(i)) ? SHANI_LINE[m.shani] : null, dates,
      // the detailed month (what to do, avoid, good days, the running periods) is the paid part
      ...(full ? { do: adv.do, avoid: adv.avoid } : {}),
      ...(full && m.good_days?.length ? { goodDays: goodDaysLine(m.good_days) } : {}),
      ...(full && m.dasha ? { period: `${GRAHA_HI[m.dasha.maha]} Mahadasha · ${GRAHA_HI[m.dasha.antar]} Antardasha · ${GRAHA_HI[m.dasha.pratyantar]} Pratyantardasha` } : {}),
    };
  };
  const themes = (["Jupiter", "Saturn", "Rahu", "Ketu"] as const).map((g) => {
    const d = y.dominant[g];
    const rx = y.retrogrades.filter((r) => r.graha === g && r.start.startsWith(String(y.year))).map((r) => `vakri ${mon(r.start)}${r.end ? ` to ${mon(r.end)}` : ""}`);
    const moves = y.ingresses.filter((x) => x.graha === g).map((x) => `enters ${x.to} in ${mon(x.date)}`);
    const sup = supportWord(d.bindus);
    const fact = `${d.rashi ? `In ${d.rashi}, ` : ""}${ORD(d.house)} from your Chandra for ${d.months} month${d.months === 1 ? "" : "s"}: ${d.good ? "classically favourable" : "classically testing"}${sup ? `, ${sup}` : ""}.${[...moves, ...rx].length ? ` ${cap([...moves, ...rx].join("; "))}.` : ""}`;
    return { graha: g, hi: GRAHA_HI[g], area: HOUSE[d.house].area, good: d.good, line: null, fact: cap(fact) };
  });
  const shaniPhase = y.sade_sati.by_month.find(Boolean) ?? null;
  const keyDates = [
    ...y.ingresses.filter((g) => g.graha === "Saturn" || g.graha === "Jupiter" || g.graha === "Rahu").map((g) => [g.date, `${fmt(g.date)}: ${GRAHA_HI[g.graha]} enters ${g.to}`]),
    ...y.retrogrades.filter((r) => r.graha === "Mercury" && r.start.startsWith(String(y.year))).map((r) => [r.start, `${fmt(r.start)}: Budh turns vakri`]),
  ].sort((a, b) => a[0].localeCompare(b[0])).slice(0, 7).map((x) => x[1]);
  // The year's one-line shape, straight from the facts: the band, then what defines it (a Shani phase, else the slow
  // graha with the biggest weighted pull), then the best and toughest months.
  const big = (["Saturn", "Jupiter", "Rahu", "Ketu"] as const).map((g) => ({ g, d: y.dominant[g] })).sort((p, q) => WEIGHT[q.g] * q.d.months - WEIGHT[p.g] * p.d.months)[0];
  const defining = shaniPhase ? SHANI_LINE[shaniPhase].split(":")[0] : `${GRAHA_HI[big.g]} ${ORD(big.d.house)} from your Chandra (${HOUSE[big.d.house].area})`;
  const shape = `A ${BAND_WORD[y.year_band].toLowerCase()} year, shaped by ${defining}. Best month ${MONTH_NAMES[y.best_month - 1]}, toughest ${MONTH_NAMES[y.toughest_month - 1]}.`;
  const free: YearFree = {
    year: y.year, band: y.year_band, word: BAND_WORD[y.year_band], headline: null, shape, focus: FOCUS_LABEL[a.focus] ?? FOCUS_LABEL.whole,
    themes, best: month(y.best_month - 1), toughest: month(y.toughest_month - 1),
    shani: shaniPhase ? SHANI_LINE[shaniPhase] : null, sadeSati: y.sade_sati.any,
    dasha: y.dasha.map((d) => ({ maha: GRAHA_HI[d.maha], antar: GRAHA_HI[d.antar], from: d.start, to: d.end })),
    keyDates, strip: y.months.map((m) => ({ month: m.month, band: m.band })),
    moon: y.moon, approximateDasha: y.approximate_dasha, ai: false,
    areas: composeAreas(y, a, full), lockedAreas: 0, peek: [],
  };
  // free month hooks: this month and the next, then the best and toughest (each month once, in calendar order)
  const tags = new Map<number, string[]>();
  const tag = (m: number | null, t: string) => { if (m && m >= 1 && m <= 12) tags.set(m, [...(tags.get(m) ?? []), t]); };
  if (now) { tag(now.month, now.before ? "Your year opens" : "This month"); tag(now.month + 1, now.before ? "Then" : "Next month"); }
  tag(y.best_month, "Your best month"); tag(y.toughest_month, "Your toughest month");
  free.peek = [...tags.entries()].sort((p, q) => p[0] - q[0]).map(([mo, t]) => {
    const m = mo === y.best_month ? free.best : mo === y.toughest_month ? free.toughest : month(mo - 1);
    return { month: mo, name: m.name, band: m.band, word: m.word, tags: t, line: m.hook };
  });
  free.lockedAreas = free.areas?.filter((x) => !x.open).length ?? 0;
  return full ? { ...free, months: y.months.map((_, i) => month(i, true)), monthsAi: false, areasAi: false } : free;
}
