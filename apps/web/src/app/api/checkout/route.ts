import Razorpay from "razorpay";
import { z } from "zod";
import { q } from "@/lib/db";
import { getDiscountPaise } from "@/lib/discounts";
import { squadProductFor } from "@/lib/features/squad";
import { isProduct, PRODUCTS } from "@/lib/products";
import { anonId, mockPayments, track } from "@/lib/server";

// Back-compat: { scanId } == { product: "compat_scan", targetId: scanId }
const Body = z.object({
  product: z.string().optional(),
  targetId: z.string().min(6).max(16).optional(),
  scanId: z.string().min(6).max(16).optional(),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "bad request" }, { status: 400 });
  const product = parsed.data.product ?? "compat_scan";
  const targetId = parsed.data.targetId ?? parsed.data.scanId;
  if (!isProduct(product) || !targetId || !/^[A-Za-z0-9]+$/.test(targetId)) return Response.json({ error: "bad request" }, { status: 400 });

  const spec = PRODUCTS[product];
  // table name comes from our own constant map, never from the client
  const rows = await q<{ paid: boolean }>(`select paid from ${spec.table} where id=$1`, [targetId]);
  if (!rows.length) return Response.json({ error: "not found" }, { status: 404 });
  if (rows[0].paid) return Response.json({ alreadyPaid: true });
  if (spec.table === "squads" && product !== (await squadProductFor(targetId))) return Response.json({ error: "Squad needs 3–6 members, and the price must match the size" }, { status: 400 });

  if (!mockPayments() && !(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET)) {
    return Response.json({ error: "UPI payments open in a few hours. Everything free works right now!" }, { status: 503 });
  }
  const anon = await anonId(true);
  const disc = await getDiscountPaise(anon, product, targetId);
  const discount = Math.max(0, Math.min(disc.paise, spec.paise - 100)); // never below ₹1
  const amount = spec.paise - discount;

  let orderId: string;
  if (mockPayments()) {
    orderId = `order_mock_${targetId}_${Date.now()}`;
  } else {
    const rzp = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID!, key_secret: process.env.RAZORPAY_KEY_SECRET! });
    const order = await rzp.orders.create({ amount, currency: "INR", receipt: `${product}:${targetId}`.slice(0, 40), notes: { product, target_id: targetId } });
    orderId = order.id;
  }
  await q(
    `insert into orders(scan_id, target_id, product, amount_paise, discount_paise, anon_id, razorpay_order_id) values ($1,$2,$3,$4,$5,$6,$7)`,
    [product === "compat_scan" ? targetId : null, targetId, product, amount, discount, anon, orderId],
  );
  await track("checkout_opened", { anon, scanId: targetId, props: { product, amount, discount } });

  return Response.json({
    orderId, amount, listPrice: spec.paise, discount, discountReason: disc.reason, currency: "INR", mock: mockPayments(),
    keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? process.env.RAZORPAY_KEY_ID ?? "",
  });
}
