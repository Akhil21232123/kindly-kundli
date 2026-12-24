/**
 * THE single price source (PRD 00 #1, PRD 01 AC-35). Every ₹ amount shown anywhere is read from here.
 * A test (scripts/check-prices.mjs) fails the build if a component hard-codes a ₹ amount.
 *
 * Prices (owner, 22 Dec, "post-launch changes" v2.0: Try now → preview → micro-unlock):
 *   Kundli in detail ₹39 · Match in detail ₹39 (opens for both; no split) · Your year ahead in full ₹49 (gift ₹49) ·
 *   Numerology in detail ₹29 · Ask one question ₹29 · Big Decisions ₹149 (24 Dec) · My day today: completely free.
 *   Packs (match + both years, 3-match pack, year + Daily pass) and the Daily day / 30-day pass are no longer sold.
 *   Orders paid at older prices keep what they opened (lib/checks.ts covers a tier by paid parts, not by amount).
 */

/** Paise. Server-side truth for every amount charged (CLAUDE.md rule 3). */
export const PRICE = {
  match: 3900,
  year: 4900,
  /** Kundli in detail: doshas, the full dasha timeline, yogas (the chart page's sealed blocks). */
  kundli: 3900,
  /** Numerology in detail: Lo Shu grid, pinnacles, remedies. */
  numerology: 2900,
  // not sold since 22 Dec (kept so old orders resolve and the numbers below stay real)
  bundle: 14900,
  pack3: 19900,
  /** Your year ahead full year + the 30-day Daily pass for the same person (owner, 16 Dec). */
  yearDaily: 14900,
  /** Daily Kalesh full day report: one day, one person (owner, 16 Dec). */
  dailyDay: 1000,
  /** 30-day Daily pass: the same person, 30 days from today, one-time, no auto-debit. */
  dailyPass: 9900,
} as const;
export const DAILY_PASS_DAYS = 30;

/**
 * Tiers that unlock a check (orders.tier / scans.unlocked_tier). `single` and `squad` are LEGACY: old paid rows
 * still carry them and keep their report, but they are not sold (`sold: false`).
 */
export type TierId = "single" | "match" | "squad" | "bundle";

export const TIERS: Record<TierId, {
  id: TierId; paise: number; name: string; people: string; blurb: string; perPerson?: string; product: string; sold: boolean;
}> = {
  match:  { id: "match",  paise: PRICE.match,  name: "Full Match", people: "Opens for both of you", blurb: "Exact score · Guna Marksheet (all 8 kootas) · doshas · fights · red flags · survival tips · next 12 months", product: "compat_scan", sold: true },
  bundle: { id: "bundle", paise: PRICE.bundle, name: "Match + both years ahead", people: "Opens for both of you", blurb: "The full match, plus each person's full year ahead", product: "match_bundle", sold: false },
  // legacy, not sold (old rows only)
  single: { id: "single", paise: 2900, name: "Single Scan", people: "1 person", blurb: "Your own chart, fully roasted", product: "single_scan", sold: false },
  squad:  { id: "squad",  paise: 6900, name: "Squad", people: "Up to 3 people", blurb: "Up to 3 people", product: "squad_small", sold: false },
};
/** What a check paywall offers, in display order. */
export const TIER_ORDER: TierId[] = ["match"];
export const DEFAULT_TIER: TierId = "match";

/** Show "Most picked" only when verified by real data (PRD 02 AC-23). */
export const MOST_PICKED_VERIFIED = false;


export const rupees = (paise: number) => `₹${Math.round(paise / 100)}`;
export const tierPrice = (t: TierId) => rupees(TIERS[t].paise);

/** What the bundle's parts cost bought one by one (match + two 2027s): "separately ₹297". */
export const BUNDLE_SEPARATE_PAISE = PRICE.match + 2 * PRICE.year;
/** Split pay: two orders on one check. Part 1 rounds up to a whole rupee, part 2 is the rest (₹50 / ₹49). */
export const splitParts = (paise: number): [number, number] => {
  const first = Math.ceil(paise / 200) * 100;
  return [first, paise - first];
};
export const PACK3_MATCHES = 3;

/** Display strings, all derived from PRICE. */
export const PRICE_TEXT = {
  match: rupees(PRICE.match),
  year: rupees(PRICE.year),
  bundle: rupees(PRICE.bundle),
  bundleSeparate: rupees(BUNDLE_SEPARATE_PAISE),
  pack3: rupees(PRICE.pack3),
  pack3Each: rupees(Math.round(PRICE.pack3 / PACK3_MATCHES)),
  dailyDay: rupees(PRICE.dailyDay),
  dailyPass: rupees(PRICE.dailyPass),
  /** what 30 single days would cost: "30 days for ₹99 instead of ₹300" (real arithmetic, not an anchor) */
  dailyPassSeparate: rupees(PRICE.dailyDay * DAILY_PASS_DAYS),
  split: splitParts(PRICE.match).map(rupees) as [string, string],
  yearDaily: rupees(PRICE.yearDaily),
  /** what the 2027 and the 30-day pass cost bought one by one (real arithmetic) */
  yearDailySeparate: rupees(PRICE.year + PRICE.dailyPass),
  /** what three single matches cost: the pack's real saving */
  pack3Separate: rupees(PRICE.match * PACK3_MATCHES),
  kundli: rupees(PRICE.kundli),
  numerology: rupees(PRICE.numerology),
};
/** Split pay is off since 22 Dec (₹39 is one person's payment). The code path stays for old half-paid matches. */
export const SPLIT_SOLD = false;
/** Packs and the paid Daily are off since 22 Dec (owner). */
export const PACKS_SOLD = false;

/** The four readings in the header, menu and footer, single format: Free or ₹ amount (PRD 01 §3.1). `short`: desktop nav. */
export const MENU = [
  { href: "/", name: "Your kundli", short: "Kundli", price: `Try now · ${PRICE_TEXT.kundli}` },
  { href: "/check", name: "Kundli milan", short: "Match", price: `Try now · ${PRICE_TEXT.match}` },
  { href: "/forecast", name: "Your year ahead", short: "Year ahead", price: `Try now · ${PRICE_TEXT.year}` },
  { href: "/daily", name: "Daily Kalesh", short: "Daily", price: "Free to use" },
] as const;

/**
 * Life-decision readings (owner, 16 Dec): "Ask one question" (one topic, the next 12 months) and the "Big Decisions"
 * report (career, studies, relationships and marriage timing, money habits, where to live, best months, remedies; the
 * next 24 months). Server-side prices like everything above.
 */
// owner, 24 Dec: Ask one question ₹29, Big Decisions ₹149 (both keep a free preview from the chart)
export const PRICE_DEEP = { ask: 2900, decide: 14900 } as const;
export const PRICE_DEEP_TEXT = { ask: rupees(PRICE_DEEP.ask), decide: rupees(PRICE_DEEP.decide) };
/** Second row of the menu and footer: the paid-only readings. */
export const MENU_DEEP = [
  { href: "/ask", name: "Ask one question", short: "Ask", price: PRICE_DEEP_TEXT.ask },
  { href: "/decide", name: "Big Decisions report", short: "Decisions", price: PRICE_DEEP_TEXT.decide },
] as const;
