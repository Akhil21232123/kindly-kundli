import { connection } from "next/server";
import { getServerUser } from "@/lib/auth-server";
import { creditsLeft } from "@/lib/checks";
import { getOrCreateCode, recordDevice, referralStats } from "@/lib/referral";
import { anonId } from "@/lib/server";
import { SITE_URL } from "@/lib/site/url";

// GET /api/referral → my invite link and real referral numbers. Signed out: { signedIn: false } (sign up to get a link).
export async function GET() {
  await connection(); // per-request (reads cookies / live counts); never prerendered
  const user = await getServerUser();
  if (!user) return Response.json({ signedIn: false }, { headers: { "cache-control": "private, no-store" } });
  const [code, stats, credits] = await Promise.all([getOrCreateCode(user.id), referralStats(user.id), anonId(false).then(creditsLeft)]);
  await recordDevice(user.id);
  return Response.json({ signedIn: true, code, link: `${SITE_URL}/r/${code}`, stats, credits }, { headers: { "cache-control": "private, no-store" } });
}
