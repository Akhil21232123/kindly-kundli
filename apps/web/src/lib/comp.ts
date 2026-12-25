/**
 * Owner accounts (24 Dec): signed in with one of these emails, every paid reading opens at no charge. The unlock
 * goes through the normal order path (an order row with amount 0 and a `comp_` id, then markPaid), so everything that
 * a paid order opens, this opens, and it shows up in orders as a comp, never as revenue. Only a Supabase-verified
 * account counts (Google, or an email code), never a typed address. Override with COMP_EMAILS (comma-separated).
 */
import { q } from "@/lib/db";
import { markPaid, track } from "@/lib/server";

const LIST = (process.env.COMP_EMAILS ?? "akhil2321a@gmail.com").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);

export const isComp = (user: { email: string | null } | null) => !!user?.email && LIST.includes(user.email.toLowerCase());

export async function compUnlock(o: { product: string; targetId: string; checkId?: string; tier?: string; anon: string | null; userId: string; listPrice: number }) {
  // already opened for this owner: nothing to do (a second tap must not make a second order)
  const done = await q(`select 1 from orders where razorpay_order_id like 'comp\\_%' and status='paid' and product=$1 and target_id=$2 limit 1`, [o.product, o.targetId]);
  if (done.length) return;
  const orderId = `comp_${o.product}_${o.targetId}_${Date.now()}`;
  await q(
    `insert into orders(scan_id, target_id, check_id, tier, product, amount_paise, discount_paise, anon_id, user_id, razorpay_order_id)
     values ($1,$2,$3,$4,$5,0,$6,$7,$8,$9)`,
    [o.checkId ?? null, o.targetId, o.checkId ?? null, o.tier ?? null, o.product, o.listPrice, o.anon, o.userId, orderId],
  );
  // razorpay_payment_id is unique, so each comp uses its own order id (a fixed id failed every comp after the first)
  await markPaid(orderId, orderId, "comp");
  await track("comp_unlock", { anon: o.anon, scanId: o.targetId, props: { product: o.product } });
}
