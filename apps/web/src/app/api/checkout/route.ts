import Razorpay from "razorpay";
import { z } from "zod";
import { getServerUser } from "@/lib/auth-server";
import { tierRank } from "@/lib/checks";
import { pool, q } from "@/lib/db";
import { getDiscountPaise } from "@/lib/discounts";
import { squadProductFor } from "@/lib/features/squad";
import { TIERS, type TierId } from "@/lib/pricing";
import { isProduct, PRODUCTS, type ProductId } from "@/lib/products";
import { anonId, mockPayments, rateLimit, track } from "@/lib/server";

// New: { checkId, tier }. Back-compat: { product, targetId } and { scanId } (== compat_scan on that scan).
const Body = z.object({
  checkId: z.string().min(6).max(16).optional(),
  tier: z.enum(["single", "match", "squad"]).optional(),
  product: z.string().optional(),
  targetId: z.string().min(6).max(16).optional(),
  scanId: z.string().min(6).max(16).optional(),
});
const ID = /^[A-Za-z0-9]{6,16}$/;
const TIER_OF_PRODUCT: Partial<Record<ProductId, TierId>> = { single_scan: "single", compat_scan: "match" };
const keyId = () => process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? process.env.RAZORPAY_KEY_ID ?? "";
const notReady = () => Response.json({ error: "UPI payments open in a few hours. Everything free works right now!" }, { status: 503 });
const paymentsReady = () => mockPayments() || !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

async function razorpayOrder(amount: number, receipt: string, notes: Record<string, string>) {
  if (mockPayments()) return `order_mock_${notes.target_id}_${notes.tier ?? notes.product}_${Date.now()}`;
  const rzp = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID!, key_secret: process.env.RAZORPAY_KEY_SECRET! });
  const order = await rzp.orders.create({ amount, currency: "INR", receipt: receipt.slice(0, 40), notes });
  return order.id;
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!rateLimit("checkout:" + ip, 20, 60_000)) return Response.json({ error: "Too many tries. Give it a minute." }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "bad request" }, { status: 400 });
  const d = parsed.data;

  let tier: TierId | undefined = d.tier;
  let checkId = d.checkId;
  if (!checkId && !tier) {
    const product = d.product ?? "compat_scan";
    const t = isProduct(product) ? TIER_OF_PRODUCT[product] : undefined;
    if (t) { tier = t; checkId = d.targetId ?? d.scanId; }
    else return legacyCheckout(product, d.targetId ?? d.scanId);
  }
  if (!checkId || !tier || !ID.test(checkId)) return Response.json({ error: "bad request" }, { status: 400 });
  return checkCheckout(checkId, tier);
}

/** One Razorpay order per (check, tier), reused on re-tap. Price ALWAYS from lib/pricing.ts. */
async function checkCheckout(checkId: string, tier: TierId) {
  const rows = await q<{ paid: boolean; unlocked_tier: TierId | null }>(`select paid, unlocked_tier from scans where id=$1`, [checkId]);
  if (!rows.length) return Response.json({ error: "not found" }, { status: 404 });
  const have: TierId | null = rows[0].unlocked_tier ?? (rows[0].paid ? "match" : null);
  if (tierRank(have) >= tierRank(tier)) return Response.json({ alreadyPaid: true, unlocked: have });
  if (!paymentsReady()) return notReady();

  const [anon, user] = await Promise.all([anonId(true), getServerUser()]);
  const product = TIERS[tier].product as ProductId;
  const listPrice = TIERS[tier].paise; // upgrades (e.g. single → match) pay the full tier price; no proration (kept simple)
  const client = await pool.connect();
  try {
    await client.query("begin");
    // serialise concurrent taps for the same (check, tier): two rapid taps => one order
    await client.query(`select pg_advisory_xact_lock(hashtext($1))`, [`order:${checkId}:${tier}`]);
    const ex = await client.query<{ razorpay_order_id: string; amount_paise: number; discount_paise: number }>(
      `select razorpay_order_id, amount_paise, discount_paise from orders
        where check_id=$1 and tier=$2 and status in ('created','failed') order by created_at desc limit 1`, [checkId, tier]);
    let orderId: string, amount: number, discount: number, reason: string | null = null, reused = false;
    if (ex.rows[0]) {
      ({ razorpay_order_id: orderId, amount_paise: amount, discount_paise: discount } = ex.rows[0]);
      reused = true;
    } else {
      const disc = await getDiscountPaise(anon, product, checkId);
      discount = Math.max(0, Math.min(disc.paise, listPrice - 100)); // never below one rupee
      amount = listPrice - discount;
      reason = disc.reason;
      orderId = await razorpayOrder(amount, `${tier}:${checkId}`, { product, tier, target_id: checkId });
      await client.query(
        `insert into orders(scan_id, target_id, check_id, tier, product, amount_paise, discount_paise, anon_id, user_id, razorpay_order_id)
         values ($1,$1,$1,$2,$3,$4,$5,$6,$7,$8)`,
        [checkId, tier, product, amount, discount, anon, user?.id ?? null, orderId],
      );
    }
    await client.query("commit");
    if (!reused) await track("checkout_opened", { anon, scanId: checkId, props: { product, tier, amount, discount } });
    return Response.json({
      orderId, amount, listPrice, discount, discountReason: reason, currency: "INR", tier, reused,
      mock: mockPayments(), keyId: keyId(), ...(user?.email ? { prefill: { email: user.email } } : {}),
    });
  } catch (e) {
    await client.query("rollback").catch(() => {});
    console.error("checkout", e);
    return Response.json({ error: "Couldn't start payment. You weren't charged." }, { status: 502 });
  } finally {
    client.release();
  }
}

/** Legacy products (Rashi Roast pack, Kalesh Decoder, /squad paywall). Price from PRODUCTS (which reads pricing.ts). */
async function legacyCheckout(product: string, targetId: string | undefined) {
  if (!isProduct(product) || !targetId || !ID.test(targetId)) return Response.json({ error: "bad request" }, { status: 400 });
  const spec = PRODUCTS[product];
  // table name comes from our own constant map, never from the client
  const rows = await q<{ paid: boolean }>(`select paid from ${spec.table} where id=$1`, [targetId]);
  if (!rows.length) return Response.json({ error: "not found" }, { status: 404 });
  if (rows[0].paid) return Response.json({ alreadyPaid: true });
  if (spec.table === "squads" && product !== (await squadProductFor(targetId))) return Response.json({ error: "Squad needs exactly 3 members to unlock." }, { status: 400 });
  if (!paymentsReady()) return notReady();

  const anon = await anonId(true);
  const disc = await getDiscountPaise(anon, product, targetId);
  const discount = Math.max(0, Math.min(disc.paise, spec.paise - 100)); // never below one rupee
  const amount = spec.paise - discount;
  const orderId = await razorpayOrder(amount, `${product}:${targetId}`, { product, target_id: targetId });
  await q(
    `insert into orders(scan_id, target_id, product, amount_paise, discount_paise, anon_id, razorpay_order_id) values ($1,$2,$3,$4,$5,$6,$7)`,
    [null, targetId, product, amount, discount, anon, orderId],
  );
  await track("checkout_opened", { anon, scanId: targetId, props: { product, amount, discount } });
  return Response.json({
    orderId, amount, listPrice: spec.paise, discount, discountReason: disc.reason, currency: "INR", mock: mockPayments(), keyId: keyId(),
  });
}
