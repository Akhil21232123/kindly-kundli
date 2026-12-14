import { connection } from "next/server";
import { creditsLeft, splitState } from "@/lib/checks";
import { q } from "@/lib/db";
import type { TierId } from "@/lib/pricing";
import { anonId, rateLimit } from "@/lib/server";

// GET /api/checkout/state?checkId= → { unlocked, split: {paid, next, nextPaise}, credits }. Payment state only:
// never any score data. `credits` = this browser's unspent 3-match-pack credits. Polled on return from a UPI app.
export async function GET(req: Request) {
  await connection(); // per-request (reads cookies / live payment state); never prerendered
  const checkId = new URL(req.url).searchParams.get("checkId") ?? "";
  if (!/^[A-Za-z0-9]{6,16}$/.test(checkId)) return Response.json({ error: "bad request" }, { status: 400 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!rateLimit("pstate:" + ip, 90, 60_000)) return Response.json({ error: "Slow down." }, { status: 429 });
  const rows = await q<{ unlocked_tier: TierId | null; paid: boolean }>(`select unlocked_tier, paid from scans where id=$1`, [checkId]);
  if (!rows[0]) return Response.json({ error: "not found" }, { status: 404 });
  const [split, credits] = await Promise.all([splitState(checkId), anonId(false).then(creditsLeft)]);
  return Response.json(
    { unlocked: rows[0].unlocked_tier ?? (rows[0].paid ? "match" : null), split, credits },
    { headers: { "cache-control": "private, no-store" } },
  );
}
