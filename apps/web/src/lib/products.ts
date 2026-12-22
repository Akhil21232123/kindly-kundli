import { PRICE, PRICE_DEEP, TIERS, rupees as fmtRupees } from "./pricing";

/**
 * Everything we sell, server-side. Every price comes from lib/pricing.ts (the single price source).
 * `table`: the table whose row (id = target_id) gets `paid = true` on payment (row products). Such tables MUST have
 * columns: id text primary key, paid boolean not null default false. Check tiers (compat_scan, match_bundle) unlock
 * via orders.tier instead (lib/checks.ts); the pack grants match credits (no table).
 * `sold: false` = legacy: old paid orders still resolve, new checkouts are refused (owner, 14 Dec).
 */
export const PRODUCTS = {
  compat_scan:   { paise: PRICE.match,  label: "Full Match report", table: "scans", sold: true },
  match_bundle:  { paise: PRICE.bundle, label: "Full Match + both people's year ahead", table: "scans", sold: false },
  // `years` is created by migration 0009 (Your year ahead): years(id text pk, paid boolean ...)
  year_full:     { paise: PRICE.year,   label: "Your year ahead, in full", table: "years", sold: true },
  match_pack3:   { paise: PRICE.pack3,  label: "3-match pack", table: null, sold: false },
  // Gift a year ahead (migration 0015): a `gifts` row; the friend's next year ahead opens in full (lib/gift.ts)
  year_gift:     { paise: PRICE.year,   label: "Gift: someone's year ahead, full year", table: "gifts", sold: true },
  // Daily Kalesh (migration 0016): a `daily_passes` row; entitlement is read through the paid order (lib/engagement/daily-pass.ts)
  // Daily is completely free since 22 Dec (owner): no longer sold, old passes still resolve
  daily_day:     { paise: PRICE.dailyDay,  label: "Daily Kalesh: full day report", table: "daily_passes", sold: false },
  daily_pass30:  { paise: PRICE.dailyPass, label: "Daily Kalesh: 30-day pass", table: "daily_passes", sold: false },
  // Your year ahead + 30-day Daily pass (migration 0018): opens the `years` row; markPaid also starts the 30-day pass for the
  // same person (daily_passes.order_id, lib/engagement/daily-pass.ts)
  year_daily:    { paise: PRICE.yearDaily, label: "Your year ahead + 30-day Daily pass", table: "years", sold: false },
  // Kundli in detail / Numerology in detail (22 Dec, migration 0020): `paid` on the sky / the numerology reading
  kundli_detail: { paise: PRICE.kundli, label: "Your kundli in detail", table: "cosmic_ids", sold: true },
  numerology_detail: { paise: PRICE.numerology, label: "Numerology in detail", table: "numerology_readings", sold: true },
  // Ask one question / Big Decisions (migration 0017): a `questions` / `decisions` row, owner-only, opened by markPaid
  ask_question:  { paise: PRICE_DEEP.ask,    label: "Ask one question", table: "questions", sold: true },
  decide_report: { paise: PRICE_DEEP.decide, label: "Big Decisions report", table: "decisions", sold: true },
  // legacy, not sold
  single_scan:   { paise: TIERS.single.paise, label: "Single Scan", table: "scans", sold: false },
  roast_pack:    { paise: TIERS.single.paise, label: "Rashi Roast pack", table: "roasts", sold: false },
  kalesh_decode: { paise: TIERS.single.paise, label: "Kalesh Decoder", table: "decodes", sold: false },
  squad_small:   { paise: TIERS.squad.paise,  label: "Squad report (up to 3 people)", table: "squads", sold: false },
} as const satisfies Record<string, { paise: number; label: string; table: string | null; sold: boolean }>;

export type ProductId = keyof typeof PRODUCTS;
/** Known AND currently sold. Checkout and /api/price accept only these. */
export const isProduct = (p: string): p is ProductId => p in PRODUCTS && PRODUCTS[p as ProductId].sold;
export const rupees = fmtRupees;
