import { TIERS, rupees as fmtRupees } from "./pricing";

/**
 * Everything we sell, server-side. Every price comes from lib/pricing.ts (the single price source).
 * `table` is the table whose row (id = target_id) gets `paid = true` on payment for legacy products.
 * Check tiers (single_scan / compat_scan / squad on a check) are unlocked via orders.tier instead (lib/checks.ts).
 * Every such table MUST have columns: id text primary key, paid boolean not null default false.
 */
export const PRODUCTS = {
  single_scan:   { paise: TIERS.single.paise, label: "Single Scan", table: "scans" },
  compat_scan:   { paise: TIERS.match.paise,  label: "Full Match report", table: "scans" },
  roast_pack:    { paise: TIERS.single.paise, label: "Rashi Roast pack", table: "roasts" },
  kalesh_decode: { paise: TIERS.single.paise, label: "Kalesh Decoder", table: "decodes" },
  // One squad price: ₹69 tier for up to 3 people. 4–6 person squads are not sold (PRD 00 §6.1).
  squad_small:   { paise: TIERS.squad.paise,  label: "Squad report (up to 3 people)", table: "squads" },
} as const;

export type ProductId = keyof typeof PRODUCTS;
export const isProduct = (p: string): p is ProductId => p in PRODUCTS;
export const rupees = fmtRupees;
