import { authAvailable } from "@/lib/auth-server";
import Razorpay from "razorpay";
import { cookies } from "next/headers";
import { z } from "zod";
import { getServerUser } from "@/lib/auth-server";
import { compUnlock, isComp } from "@/lib/comp";
import { tierRank, bundleEligible } from "@/lib/checks";
import { pool, q } from "@/lib/db";
import { getDiscountPaise } from "@/lib/discounts";
import { SPLIT_SOLD, splitParts, TIERS, type TierId } from "@/lib/pricing";
import { isProduct, PRODUCTS, type ProductId } from "@/lib/products";
import { attributeReferral, REF_COOKIE } from "@/lib/referral";
import { anonId, mockPayments, rateLimit, track } from "@/lib/server";

// { checkId, tier: "match"|"bundle", split?: true } for a check; { product, targetId } for row products (year_full)
// and the pack (match_pack3); back-compat { scanId } (== compat_scan on that check). Legacy single/squad: refused.
const Body = z.object({
  checkId: z.string().min(6).max(16).optional(),
  tier: z.string().optional(),
  split: z.boolean().optional(),
  product: z.string().optional(),
  targetId: z.string().min(6).max(16).optional(),
  scanId: z.string().min(6).max(16).optional(),
  /** the sealed section the buyer tapped (LockedSeal.tsx checkoutContext), analytics only */
  origin: z.string().regex(/^[a-z0-9_]{1,40}$/).optional(),
});
const ID = /^[A-Za-z0-9]{6,16}$/;
const TIER_OF_PRODUCT: Partial<Record<ProductId, TierId>> = { compat_scan: "match", match_bundle: "bundle" };
const keyId = () => process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? process.env.RAZORPAY_KEY_ID ?? "";
const notReady = () => Response.json({ error: "UPI payments are opening soon. Everything free works right now." }, { status: 503 });
const paymentsReady = () => mockPayments() || !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
// Sign-up before paying (owner, 15 Dec) is enforced here too, not only by the browser gate.
const signupFirst = () => Response.json({ error: "Sign up with Google first, then pay.", signup: true }, { status: 401 });
const notSold = () => Response.json({ error: "That isn't sold any more." }, { status: 400 });

async function razorpayOrder(amount: number, receipt: string, notes: Record<string, string>) {
  if (mockPayments()) return `order_mock_${notes.target_id}_${notes.tier ?? notes.product}${notes.split ? "_p" + notes.split : ""}_${Date.now()}`;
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
  if (d.origin) await track("checkout_origin", { anon: await anonId(false), scanId: d.targetId ?? d.checkId ?? d.scanId ?? null, props: { origin_section: d.origin, product: d.product ?? d.tier ?? null } });
  // a friend's invite (aa_ref cookie) that sign-up didn't pick up (already signed in): attribute before the order exists
  if ((await cookies()).get(REF_COOKIE)) await attributeReferral(await anonId(true), (await getServerUser())?.id ?? null);

  let tier = d.tier as TierId | undefined;
  let checkId = d.checkId;
  if (!checkId && !tier) {
    const product = d.product ?? "compat_scan";
    if (!isProduct(product)) return product in PRODUCTS ? notSold() : Response.json({ error: "bad request" }, { status: 400 });
    const t = TIER_OF_PRODUCT[product];
    if (t) { tier = t; checkId = d.targetId ?? d.scanId; }
    else if (product === "match_pack3") return packCheckout(d.targetId ?? d.scanId);
    else return rowCheckout(product, d.targetId ?? d.scanId);
  }
  if (!checkId || !tier || !ID.test(checkId) || !(tier in TIERS)) return Response.json({ error: "bad request" }, { status: 400 });
  if (!TIERS[tier].sold) return notSold();
  if (d.split && tier !== "match") return Response.json({ error: "Only the match can be split." }, { status: 400 });
  if (tier === "bundle" && !(await bundleEligible(checkId))) return Response.json({ error: "The bundle needs both of you to have your own sky. Send them your link first." }, { status: 400 });
  return checkCheckout(checkId, tier, !!d.split);
}

type Open = { razorpay_order_id: string; amount_paise: number; discount_paise: number; split_part: number | null };

/**
 * One open Razorpay order per (check, tier, split part), reused on re-tap (and by whoever opens the pay link).
 * Price ALWAYS from lib/pricing.ts. Split pay: part 1 rounds up to a whole rupee, part 2 is the rest (splitParts); a split request gets the
 * lowest part not yet paid. Once any part of the match is paid, a full-match request is served the remaining part,
 * so nobody overpays.
 */
async function checkCheckout(checkId: string, tier: TierId, split: boolean) {
  const rows = await q<{ paid: boolean; unlocked_tier: TierId | null }>(`select paid, unlocked_tier from scans where id=$1`, [checkId]);
  if (!rows.length) return Response.json({ error: "not found" }, { status: 404 });
  const have: TierId | null = rows[0].unlocked_tier ?? (rows[0].paid ? "match" : null);
  if (tierRank(have) >= tierRank(tier)) return Response.json({ alreadyPaid: true, unlocked: have });
  if (!paymentsReady()) return notReady();

  const [anon, user] = await Promise.all([anonId(true), getServerUser()]);
  if (authAvailable() && !user && !mockPayments()) return signupFirst(); // mock (local tests only) skips
  const product = TIERS[tier].product as ProductId;
  const listPrice = TIERS[tier].paise; // upgrades pay the full tier price; no proration (kept simple)
  if (user && isComp(user)) { // owner account (lib/comp.ts): opens with no payment
    await compUnlock({ product, targetId: checkId, checkId, tier, anon, userId: user.id, listPrice });
    return Response.json({ alreadyPaid: true, unlocked: tier, comp: true });
  }
  const client = await pool.connect();
  try {
    await client.query("begin");
    // serialise concurrent taps for the same (check, tier): two rapid taps => one order
    await client.query(`select pg_advisory_xact_lock(hashtext($1))`, [`order:${checkId}:${tier}`]);
    let part: 1 | 2 | null = null;
    if (tier === "match") {
      const paidParts = (await client.query<{ split_part: number }>(
        `select split_part from orders where check_id=$1 and tier='match' and status='paid' and split_part is not null`, [checkId])).rows.map((r) => r.split_part);
      if ((split && SPLIT_SOLD) || paidParts.length) part = paidParts.includes(1) ? 2 : 1; // split is off since 22 Dec; a half already paid still gets its other half
      if (paidParts.includes(1) && paidParts.includes(2)) { await client.query("commit"); return Response.json({ alreadyPaid: true, unlocked: "match" }); }
    } else {
      const half = await client.query(`select 1 from orders where check_id=$1 and tier='match' and status='paid' and split_part is not null limit 1`, [checkId]);
      if (half.rows.length) { await client.query("commit"); return Response.json({ error: "Half the match is already paid. Pay the other half to open it.", splitPending: true }, { status: 409 }); }
    }
    // an open order made at an older price is not reused (prices changed 16 Dec): a fresh one is made at today's price
    const ex = await client.query<Open>(
      `select razorpay_order_id, amount_paise, discount_paise, split_part from orders
        where check_id=$1 and tier=$2 and split_part is not distinct from $3 and status in ('created','failed')
          and amount_paise + discount_paise = $4
        order by created_at desc limit 1`, [checkId, tier, part, part ? splitParts(listPrice)[part - 1] : listPrice]);
    let orderId: string, amount: number, discount: number, reason: string | null = null, reused = false;
    if (ex.rows[0]) {
      ({ razorpay_order_id: orderId, amount_paise: amount, discount_paise: discount } = ex.rows[0]);
      reused = true;
    } else if (part) {
      // split parts carry no wallet/coin/friend discounts: each part is exactly its share of the price
      amount = splitParts(listPrice)[part - 1];
      discount = 0;
      orderId = await razorpayOrder(amount, `${tier}:${checkId}:p${part}`, { product, tier, target_id: checkId, split: String(part) });
      await client.query(
        `insert into orders(scan_id, target_id, check_id, tier, product, amount_paise, discount_paise, anon_id, user_id, razorpay_order_id, split_part)
         values ($1,$1,$1,$2,$3,$4,0,$5,$6,$7,$8)`,
        [checkId, tier, product, amount, anon, user?.id ?? null, orderId, part],
      );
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
    if (!reused) await track("checkout_opened", { anon, scanId: checkId, props: { product, tier, amount, discount, ...(part ? { split: part } : {}) } });
    return Response.json({
      orderId, amount, listPrice, discount, discountReason: reason, currency: "INR", tier, reused, split: part,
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

/** 3-match pack: credits go to this browser (anon cookie). `targetId` = the check it was bought from (reference only). */
async function packCheckout(targetId: string | undefined) {
  if (targetId && !ID.test(targetId)) return Response.json({ error: "bad request" }, { status: 400 });
  if (!paymentsReady()) return notReady();
  const [anon, user] = await Promise.all([anonId(true), getServerUser()]);
  if (authAvailable() && !user && !mockPayments()) return signupFirst(); // mock (local tests only) skips
  if (!anon) return Response.json({ error: "bad request" }, { status: 400 });
  const spec = PRODUCTS.match_pack3;
  const target = targetId ?? "pack3";
  const open = await q<{ razorpay_order_id: string; amount_paise: number }>(
    `select razorpay_order_id, amount_paise from orders where product='match_pack3' and anon_id=$1 and status in ('created','failed')
       and amount_paise = $2 and created_at > now() - interval '1 day' order by created_at desc limit 1`, [anon, spec.paise]);
  let orderId = open[0]?.razorpay_order_id, amount = open[0]?.amount_paise ?? spec.paise;
  if (!orderId) {
    orderId = await razorpayOrder(spec.paise, `pack3:${target}`, { product: "match_pack3", target_id: target });
    await q(`insert into orders(scan_id, target_id, product, amount_paise, discount_paise, anon_id, user_id, razorpay_order_id) values (null,$1,'match_pack3',$2,0,$3,$4,$5)`,
      [target, spec.paise, anon, user?.id ?? null, orderId]);
    amount = spec.paise;
    await track("checkout_opened", { anon, scanId: targetId ?? null, props: { product: "match_pack3", amount } });
  }
  return Response.json({ orderId, amount, listPrice: spec.paise, discount: 0, discountReason: null, currency: "INR", mock: mockPayments(), keyId: keyId() });
}

/** Row products (Your year ahead full year). Price from PRODUCTS (which reads pricing.ts). */
async function rowCheckout(product: ProductId, targetId: string | undefined) {
  const spec = PRODUCTS[product];
  if (!spec.table || !targetId || !ID.test(targetId)) return Response.json({ error: "bad request" }, { status: 400 });
  // table name comes from our own constant map, never from the client
  const rows = await q<{ paid: boolean }>(`select paid from ${spec.table} where id=$1`, [targetId]);
  if (!rows.length) return Response.json({ error: "not found" }, { status: 404 });
  if (rows[0].paid) return Response.json({ alreadyPaid: true });
  if (!paymentsReady()) return notReady();

  const [anon, user] = await Promise.all([anonId(true), getServerUser()]);
  if (authAvailable() && !user && !mockPayments()) return signupFirst(); // mock (local tests only) skips
  if (user && isComp(user)) { // owner account (lib/comp.ts): opens with no payment
    await compUnlock({ product, targetId, anon, userId: user.id, listPrice: spec.paise });
    return Response.json({ alreadyPaid: true, comp: true });
  }
  const open = await q<{ razorpay_order_id: string; amount_paise: number; discount_paise: number }>(
    `select razorpay_order_id, amount_paise, discount_paise from orders where product=$1 and target_id=$2 and status in ('created','failed')
       and anon_id is not distinct from $3 and amount_paise + discount_paise = $4 order by created_at desc limit 1`, [product, targetId, anon, spec.paise]);
  if (open[0]) {
    return Response.json({ orderId: open[0].razorpay_order_id, amount: open[0].amount_paise, listPrice: spec.paise, discount: open[0].discount_paise,
      discountReason: null, currency: "INR", reused: true, mock: mockPayments(), keyId: keyId() });
  }
  const disc = await getDiscountPaise(anon, product, targetId);
  const discount = Math.max(0, Math.min(disc.paise, spec.paise - 100)); // never below one rupee
  const amount = spec.paise - discount;
  const orderId = await razorpayOrder(amount, `${product}:${targetId}`, { product, target_id: targetId });
  await q(
    `insert into orders(scan_id, target_id, product, amount_paise, discount_paise, anon_id, user_id, razorpay_order_id) values ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [null, targetId, product, amount, discount, anon, user?.id ?? null, orderId],
  );
  await track("checkout_opened", { anon, scanId: targetId, props: { product, amount, discount } });
  return Response.json({
    orderId, amount, listPrice: spec.paise, discount, discountReason: disc.reason, currency: "INR", mock: mockPayments(), keyId: keyId(),
  });
}
