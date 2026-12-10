/**
 * THE single price source (PRD 00 #1, PRD 01 AC-35). Every ₹ amount shown anywhere is read from here.
 * A test (scripts/check-prices.mjs) fails the build if a component hard-codes a ₹ amount.
 */
export type TierId = "single" | "match" | "squad";

export const TIERS: Record<TierId, {
  id: TierId; paise: number; name: string; people: string; blurb: string; perPerson?: string; product: string;
}> = {
  single: { id: "single", paise: 2900, name: "Single Scan", people: "1 person", blurb: "Your own chart, fully roasted", product: "single_scan" },
  match:  { id: "match",  paise: 4900, name: "Full Match",  people: "2 people", blurb: "Exact score · all 8 kootas · fights · red flags · survival tips · story mode · HD cards", product: "compat_scan" },
  squad:  { id: "squad",  paise: 6900, name: "Squad",       people: "Up to 3 people", blurb: "Up to 3 people · find the glue and the chaos agent", perPerson: "₹23 each", product: "squad_small" },
};
export const TIER_ORDER: TierId[] = ["single", "match", "squad"];
export const DEFAULT_TIER: TierId = "match";

/** Show "Most picked" only when verified by real data (PRD 02 AC-23). */
export const MOST_PICKED_VERIFIED = false;

/** 24-hour refund promise: owner approved (Dec 10). */
export const REFUND_POLICY_ENABLED = true;

export const rupees = (paise: number) => `₹${Math.round(paise / 100)}`;
export const tierPrice = (t: TierId) => rupees(TIERS[t].paise);

/** Products in the menu/nav, single format: Free or ₹ amount (PRD 01 §3.1). */
export const MENU = [
  { href: "/#check", name: "Compatibility", price: `Free · ${tierPrice("match")}` },
  { href: "/roast", name: "Rashi Roast", price: tierPrice("single") },
  { href: "/decode", name: "Kalesh Decoder", price: tierPrice("single") },
  { href: "/squad", name: "Squad", price: tierPrice("squad") },
  { href: "/daily", name: "Daily Kalesh", price: "Free" },
  { href: "/orbit", name: "Last Orbit", price: "Free game" },
] as const;
