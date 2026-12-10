import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { after } from "next/server";
import { q } from "./db";
import { unlockCheck } from "./checks";
import { onOrderPaid } from "./discounts";
import { TIERS, type TierId } from "./pricing";
import { PRODUCTS, type ProductId } from "./products";

/** Full Match price, from the single price source (lib/pricing.ts). */
export const PRICE_PAISE = TIERS.match.paise;

/** Run work after the response when inside a request; otherwise just start it. Never throws. */
export function background(fn: () => Promise<unknown>) {
  const run = () => fn().catch((e) => console.error("background", e));
  try { after(run); } catch { void run(); }
}

export const mockPayments = () =>
  process.env.MOCK_PAYMENTS === "true" && process.env.NODE_ENV !== "production";

export function shortId(len = 8) {
  const abc = "23456789abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";
  const bytes = crypto.randomBytes(len);
  return Array.from(bytes, (b) => abc[b % abc.length]).join("");
}

export async function anonId(create = true): Promise<string | null> {
  const jar = await cookies();
  const existing = jar.get("kk_anon")?.value;
  if (existing || !create) return existing ?? null;
  const id = crypto.randomUUID();
  jar.set("kk_anon", id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 365, path: "/" });
  return id;
}

export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
export const hmac = (secret: string, data: string) => crypto.createHmac("sha256", secret).update(data).digest("hex");

/** Idempotent: safe to call from both the client verify call and the webhook (only the created/failed -> paid
 *  transition does anything). Check orders unlock their tier on the check; legacy products set `paid` on their table.
 *  Returns the paid target id (check/scan/roast/decode/squad id). */
export async function markPaid(razorpayOrderId: string, paymentId: string | null, method?: string | null) {
  const rows = await q<{ id: number; anon_id: string | null; product: ProductId; target_id: string; discount_paise: number; tier: TierId | null; check_id: string | null; amount_paise: number }>(
    `update orders set status='paid', razorpay_payment_id=coalesce(razorpay_payment_id,$2), paid_at=coalesce(paid_at, now())
     where razorpay_order_id=$1 and status in ('created','failed')
     returning id, anon_id, product, target_id, discount_paise, tier, check_id, amount_paise`,
    [razorpayOrderId, paymentId],
  );
  const o = rows[0];
  if (!o) return null;
  if (o.tier && o.check_id) {
    await unlockCheck(o.check_id, o.tier);
    if (o.tier === "squad") await import("./features/squad").then((m) => m.ensureCheckSquad(o.check_id!)).catch((e) => console.error("squad attach", e));
    const checkId = o.check_id, tier = o.tier;
    background(() => import("./writer").then((w) => w.prewarmReport(checkId, tier, background)));
  } else {
    const spec = PRODUCTS[o.product as ProductId];
    if (spec) await q(`update ${spec.table} set paid=true where id=$1`, [o.target_id]);
  }
  await onOrderPaid(o);
  if (o.anon_id) await import("./engagement/progress").then((m) => m.recordAction(o.anon_id!, "payment_success", { product: o.product, orderId: o.id })).catch((e) => console.error("xp", e));
  await track("payment_success", {
    anon: o.anon_id, scanId: o.target_id,
    props: { product: o.product, tier: o.tier, amount: o.amount_paise, ...(method ? { method: String(method).slice(0, 16) } : {}) },
  });
  return o.target_id;
}

// Event names: lowercase snake_case, no PII in props.
export async function track(name: string, o: { anon?: string | null; scanId?: string | null; props?: object } = {}) {
  if (!/^[a-z][a-z0-9_]{2,40}$/.test(name)) return;
  try {
    await q(`insert into events(name, anon_id, scan_id, props) values ($1,$2,$3,$4)`, [name, o.anon ?? null, o.scanId ?? null, o.props ?? {}]);
  } catch (e) {
    console.error("track failed", e);
  }
}

// Simple per-instance limiter. Swap for Upstash Redis when running >1 instance.
const hits = new Map<string, { n: number; t: number }>();
export function rateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || now - h.t > windowMs) { hits.set(key, { n: 1, t: now }); return true; }
  h.n++;
  return h.n <= max;
}
