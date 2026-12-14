import { z } from "zod";
import { redeemCredit } from "@/lib/checks";
import { anonId, background, rateLimit, track } from "@/lib/server";

const Body = z.object({ checkId: z.string().regex(/^[A-Za-z0-9]{6,16}$/) });

// POST /api/checkout/redeem {checkId} → spend one 3-match-pack credit on this check. Idempotent per check.
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!rateLimit("redeem:" + ip, 10, 60_000)) return Response.json({ error: "Slow down." }, { status: 429 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: "bad request" }, { status: 400 });
  const anon = await anonId(false);
  if (!anon) return Response.json({ error: "No match credits on this device." }, { status: 402 });
  const r = await redeemCredit(anon, p.data.checkId);
  if (!r.unlocked) return Response.json({ error: "No match credits left on this device." }, { status: 402 });
  if (r.spent) {
    const checkId = p.data.checkId;
    background(async () => {
      await track("credit_redeemed", { anon, scanId: checkId });
      const w = await import("@/lib/writer");
      await w.prewarmReport(checkId, "match", background);
    });
  }
  return Response.json({ ok: true, unlocked: r.unlocked, spent: r.spent });
}
