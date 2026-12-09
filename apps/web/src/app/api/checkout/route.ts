import Razorpay from "razorpay";
import { z } from "zod";
import { q } from "@/lib/db";
import { getScan } from "@/lib/scan";
import { anonId, mockPayments, PRICE_PAISE, track } from "@/lib/server";

const Body = z.object({ scanId: z.string().min(6).max(16) });

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "bad request" }, { status: 400 });
  const scan = await getScan(parsed.data.scanId);
  if (!scan) return Response.json({ error: "scan not found" }, { status: 404 });
  if (scan.paid) return Response.json({ alreadyPaid: true });

  const anon = await anonId(true);
  let orderId: string;
  if (mockPayments()) {
    orderId = "order_mock_" + scan.id + "_" + Date.now();
  } else {
    const rzp = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID!, key_secret: process.env.RAZORPAY_KEY_SECRET! });
    // Price is decided on the server, never trusted from the client.
    const order = await rzp.orders.create({ amount: PRICE_PAISE, currency: "INR", receipt: scan.id, notes: { scan_id: scan.id } });
    orderId = order.id;
  }
  await q(`insert into orders(scan_id, amount_paise, razorpay_order_id) values ($1,$2,$3)`, [scan.id, PRICE_PAISE, orderId]);
  await track("checkout_opened", { anon, scanId: scan.id });

  return Response.json({
    orderId, amount: PRICE_PAISE, currency: "INR", mock: mockPayments(),
    keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? process.env.RAZORPAY_KEY_ID ?? "",
  });
}
