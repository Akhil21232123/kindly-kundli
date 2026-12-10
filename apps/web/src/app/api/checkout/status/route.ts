import Razorpay from "razorpay";
import { q } from "@/lib/db";
import { markPaid, mockPayments, rateLimit } from "@/lib/server";

type Row = { status: "created" | "paid" | "failed" | "refunded"; check_id: string | null; tier: string | null; target_id: string; created_at: Date };

// Throttle Razorpay reconciliation per order (UPI_PENDING polls every 3–5s; the webhook is the primary path).
const lastSync = new Map<string, number>();

// GET /api/checkout/status?orderId= → {status:"created"|"paid"|"failed", checkId, tier}. Used by UPI_PENDING / desktop QR polling.
export async function GET(req: Request) {
  const orderId = new URL(req.url).searchParams.get("orderId") ?? "";
  if (!/^order_[A-Za-z0-9_]{6,64}$/.test(orderId)) return Response.json({ error: "bad request" }, { status: 400 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!rateLimit("ostatus:" + ip, 60, 60_000)) return Response.json({ error: "Slow down." }, { status: 429 });

  let rows = await q<Row>(`select status, check_id, tier, target_id, created_at from orders where razorpay_order_id=$1`, [orderId]);
  if (!rows[0]) return Response.json({ error: "not found" }, { status: 404 });

  // If the webhook hasn't arrived yet, ask Razorpay directly (at most every 4s per order).
  if (rows[0].status === "created" && !mockPayments() && process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
      && Date.now() - (lastSync.get(orderId) ?? 0) > 4000) {
    lastSync.set(orderId, Date.now());
    try {
      const rzp = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
      const pays = await rzp.orders.fetchPayments(orderId);
      const captured = (pays.items ?? []).find((p) => p.status === "captured");
      if (captured) {
        await markPaid(orderId, captured.id, captured.method);
        rows = await q<Row>(`select status, check_id, tier, target_id, created_at from orders where razorpay_order_id=$1`, [orderId]);
      }
    } catch (e) {
      console.error("order status sync", e);
    }
  }
  const r = rows[0];
  const status = r.status === "refunded" ? "failed" : r.status;
  return Response.json(
    { status, ...(r.status === "refunded" ? { refunded: true } : {}), checkId: r.check_id ?? r.target_id, tier: r.tier },
    { headers: { "cache-control": "no-store" } },
  );
}
