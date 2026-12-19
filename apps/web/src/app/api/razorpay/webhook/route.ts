import { relockCheck } from "@/lib/checks";
import { relockYears } from "@/lib/year/server";
import { q } from "@/lib/db";
import { giftsAfterRefund } from "@/lib/gift";
import { reverseReferralForOrder } from "@/lib/referral";
import { hmac, markPaid, safeEqual, track } from "@/lib/server";

// Razorpay Dashboard → Webhooks → URL: https://<domain>/api/razorpay/webhook
// Events: payment.captured, order.paid, payment.failed, refund.processed
export async function POST(req: Request) {
  const raw = await req.text(); // signature is over the RAW body
  const sig = req.headers.get("x-razorpay-signature") ?? "";
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !safeEqual(hmac(secret, raw), sig)) return Response.json({ error: "bad signature" }, { status: 400 });

  const body = JSON.parse(raw);
  const eventId = req.headers.get("x-razorpay-event-id") ?? `${body.event}:${body.created_at}`;
  const fresh = await q(`insert into webhook_events(id, event, payload) values ($1,$2,$3) on conflict do nothing returning id`, [eventId, body.event, body]);
  if (!fresh.length) return Response.json({ ok: true, duplicate: true }); // already handled

  const payment = body.payload?.payment?.entity;
  switch (body.event) {
    case "payment.captured":
    case "order.paid":
      if (payment?.order_id) await markPaid(payment.order_id, payment.id, payment.method);
      break;
    case "payment.failed":
      if (payment?.order_id) await q(`update orders set status='failed' where razorpay_order_id=$1 and status='created'`, [payment.order_id]);
      break;
    case "refund.processed": {
      const pid = body.payload?.refund?.entity?.payment_id;
      const rows = await q<{ id: number; scan_id: string; check_id: string | null; target_id: string; product: string }>(`update orders set status='refunded' where razorpay_payment_id=$1 returning id, scan_id, check_id, target_id, product`, [pid]);
      if (rows[0]) await reverseReferralForOrder(Number(rows[0].id));
      if (rows[0]?.check_id) await relockCheck(rows[0].check_id); // refunded tier stops unlocking the report
      if (rows[0]) await relockYears(rows[0].target_id, rows[0].check_id); // and a refunded year ahead / bundle stops opening the year
      if (rows[0]) await giftsAfterRefund(rows[0]); // a refunded gift re-locks its year; other gifted years stay open
      if (rows[0]) await q(`update match_credits set credits = used where order_id=$1`, [rows[0].id]); // refunded pack: unspent credits go
      // refunded Daily report / pass: access is read through the paid order, so it is already gone; mark the row too
      if (rows[0]?.product.startsWith("daily_")) await q(`update daily_passes set paid=false where id=$1`, [rows[0].target_id]);
      // refunded question / Big Decisions report: it closes again (the row is only ever opened by its own order)
      if (rows[0]?.product === "ask_question") await q(`update questions set paid=false where id=$1`, [rows[0].target_id]);
      if (rows[0]?.product === "decide_report") await q(`update decisions set paid=false where id=$1`, [rows[0].target_id]);
      if (rows[0]?.product === "year_daily") await q(`update daily_passes set paid=false where order_id=$1`, [rows[0].id]);
      if (rows[0]) await track("refund", { scanId: rows[0].scan_id });
      break;
    }
  }
  return Response.json({ ok: true });
}
