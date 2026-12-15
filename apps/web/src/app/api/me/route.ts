import { connection } from "next/server";
import { getServerUser } from "@/lib/auth-server";
import { q } from "@/lib/db";
import { challengeScanId, referralStats } from "@/lib/referral";
import { anonId } from "@/lib/server";
import { getWallet } from "@/lib/wallet";

// GET /api/me → "My stuff" for the current anon cookie. Nicknames only, never birth inputs.
export async function GET() {
  await connection(); // per-request (reads cookies / live counts); never prerendered
  const anon = await anonId(false);
  if (!anon) return Response.json({ scans: [], wallet: { availablePaise: 0, pendingPaise: 0 }, referral: null, challengePath: null });
  const [scans, wallet, referral, cid] = await Promise.all([
    q(`select id, mode, a_nick, b_nick, paid, created_at from scans where anon_id=$1 order by created_at desc limit 50`, [anon]),
    getWallet(anon), getServerUser().then((u) => referralStats(u?.id ?? null)), challengeScanId(anon),
  ]);
  return Response.json({ scans, wallet, referral, challengePath: cid ? `/c/${cid}` : null });
}
