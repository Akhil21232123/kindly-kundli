import { z } from "zod";
import { hmac, markPaid, safeEqual } from "@/lib/server";

const Body = z.object({
  razorpay_order_id: z.string(),
  razorpay_payment_id: z.string(),
  razorpay_signature: z.string(),
});

// Called by the browser right after Razorpay checkout succeeds. The webhook is the backup.
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "bad request" }, { status: 400 });
  const { razorpay_order_id: o, razorpay_payment_id: p, razorpay_signature: sig } = parsed.data;
  const expected = hmac(process.env.RAZORPAY_KEY_SECRET!, `${o}|${p}`);
  if (!safeEqual(expected, sig)) return Response.json({ error: "signature mismatch" }, { status: 400 });
  const scanId = await markPaid(o, p);
  return Response.json({ ok: true, scanId });
}
