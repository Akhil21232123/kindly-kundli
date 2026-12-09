/**
 * Single source of truth for everything we sell. Prices are server-side only.
 * `table` is the table whose row (id = target_id) gets `paid = true` on payment.
 * Every such table MUST have columns: id text primary key, paid boolean not null default false.
 */
export const PRODUCTS = {
  compat_scan:   { paise: 4900,  label: "Full kalesh report", table: "scans" },
  roast_pack:    { paise: 2900,  label: "Rashi Roast pack", table: "roasts" },
  kalesh_decode: { paise: 2900,  label: "Kalesh Decoder", table: "decodes" },
  squad_small:   { paise: 9900,  label: "Squad report (3 people)", table: "squads" },
  squad_large:   { paise: 14900, label: "Squad report (4–6 people)", table: "squads" },
} as const;

export type ProductId = keyof typeof PRODUCTS;
export const isProduct = (p: string): p is ProductId => p in PRODUCTS;
export const rupees = (paise: number) => `₹${Math.round(paise / 100)}`;
