import { markPaid, mockPayments } from "@/lib/server";

// LOCAL DEV ONLY: simulates a successful payment. Hard-disabled in production builds.
export async function POST(req: Request) {
  if (!mockPayments()) return Response.json({ error: "not found" }, { status: 404 });
  const { orderId } = (await req.json()) as { orderId: string };
  if (!orderId?.startsWith("order_mock_")) return Response.json({ error: "bad order" }, { status: 400 });
  const scanId = await markPaid(orderId, "pay_mock_" + Date.now());
  return Response.json({ ok: true, scanId });
}
