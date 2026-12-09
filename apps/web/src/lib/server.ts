import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { q } from "./db";

export const PRICE_PAISE = 4900; // ₹49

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

/** Idempotent: safe to call from both the client verify call and the webhook. */
export async function markPaid(razorpayOrderId: string, paymentId: string | null) {
  const rows = await q<{ scan_id: string }>(
    `update orders set status='paid', razorpay_payment_id=coalesce(razorpay_payment_id,$2), paid_at=coalesce(paid_at, now())
     where razorpay_order_id=$1 and status in ('created','failed') returning scan_id`,
    [razorpayOrderId, paymentId],
  );
  const scanId = rows[0]?.scan_id;
  if (scanId) {
    await q(`update scans set paid=true where id=$1`, [scanId]);
    await track("payment_success", { scanId });
  }
  return scanId ?? null;
}

const ALLOWED_EVENTS = new Set([
  "landing_view", "input_started", "hook_viewed", "paywall_viewed", "checkout_opened", "payment_success",
  "payment_failed", "report_viewed", "share_tapped", "share_completed", "card_downloaded", "invite_sent", "refund",
]);
export async function track(name: string, o: { anon?: string | null; scanId?: string | null; props?: object } = {}) {
  if (!ALLOWED_EVENTS.has(name)) return;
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
