import { z } from "zod";
import { q } from "@/lib/db";
import type { TierId } from "@/lib/pricing";
import { rateLimit, reconcileCheck, track } from "@/lib/server";

const Body = z.object({ checkId: z.string().regex(/^[A-Za-z0-9]{6,16}$/) });

// POST /api/checkout/reconcile {checkId} → "I paid, still locked": re-checks this check's open orders with Razorpay
// and unlocks anything captured. Returns the current unlock state. Throttled hard (it calls Razorpay).
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: "bad request" }, { status: 400 });
  if (!rateLimit("reconcile:" + ip, 6, 60_000) || !rateLimit("reconcile:" + p.data.checkId, 6, 60_000)) {
    return Response.json({ error: "Checked just now. Give it a minute." }, { status: 429 });
  }
  const fixed = await reconcileCheck(p.data.checkId);
  const rows = await q<{ unlocked_tier: TierId | null; paid: boolean }>(`select unlocked_tier, paid from scans where id=$1`, [p.data.checkId]);
  if (!rows[0]) return Response.json({ error: "not found" }, { status: 404 });
  await track("payment_reconcile", { scanId: p.data.checkId, props: { fixed } });
  return Response.json({ unlocked: rows[0].unlocked_tier ?? (rows[0].paid ? "match" : null), fixed });
}
