import { connection } from "next/server";
import { creditsLeft, splitState } from "@/lib/checks";
import { q } from "@/lib/db";
import type { TierId } from "@/lib/pricing";
import { anonId, rateLimit } from "@/lib/server";

// GET /api/checkout/state?checkId= → { unlocked, split: {paid, next, nextPaise}, credits, opened }. Payment state only:
// never any score data. `credits` = this browser's unspent 3-match-pack credits. Polled on return from a UPI app.
// `opened` = real count of paid matches site-wide (social proof, rule 5), null below OPENED_MIN; cached 10 min.
const OPENED_MIN = 100;
let opened: { n: number | null; at: number } = { n: null, at: 0 };
async function openedCount(): Promise<number | null> {
  if (Date.now() - opened.at < 600_000) return opened.n;
  try {
    const r = await q<{ n: string }>(`select count(*) n from scans where paid or unlocked_tier is not null`);
    const n = Number(r[0]?.n ?? 0);
    opened = { n: n >= OPENED_MIN ? n : null, at: Date.now() };
  } catch { opened = { n: null, at: Date.now() }; }
  return opened.n;
}
export async function GET(req: Request) {
  await connection(); // per-request (reads cookies / live payment state); never prerendered
  const checkId = new URL(req.url).searchParams.get("checkId") ?? "";
  if (!/^[A-Za-z0-9]{6,16}$/.test(checkId)) return Response.json({ error: "bad request" }, { status: 400 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!rateLimit("pstate:" + ip, 90, 60_000)) return Response.json({ error: "Slow down." }, { status: 429 });
  const rows = await q<{ unlocked_tier: TierId | null; paid: boolean }>(`select unlocked_tier, paid from scans where id=$1`, [checkId]);
  if (!rows[0]) return Response.json({ error: "not found" }, { status: 404 });
  const [split, credits, n] = await Promise.all([splitState(checkId), anonId(false).then(creditsLeft), openedCount()]);
  return Response.json(
    { unlocked: rows[0].unlocked_tier ?? (rows[0].paid ? "match" : null), split, credits, opened: n },
    { headers: { "cache-control": "private, no-store" } },
  );
}
