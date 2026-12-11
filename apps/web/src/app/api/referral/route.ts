import { connection } from "next/server";
import { challengeScanId, referralStats } from "@/lib/referral";
import { anonId } from "@/lib/server";
import { getWallet } from "@/lib/wallet";

// GET /api/referral → my referral stats, wallet and challenge link path.
export async function GET() {
  await connection(); // per-request (reads cookies / live counts); never prerendered
  const anon = await anonId(false);
  if (!anon) return Response.json({ stats: { friendsJoined: 0, friendsBought: 0, earnedPaise: 0, milestoneReached: false }, wallet: { availablePaise: 0, pendingPaise: 0 }, challengePath: null });
  const [stats, wallet, cid] = await Promise.all([referralStats(anon), getWallet(anon), challengeScanId(anon)]);
  return Response.json({ stats, wallet, challengePath: cid ? `/c/${cid}` : null });
}
