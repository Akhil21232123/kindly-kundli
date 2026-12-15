import { connection } from "next/server";
import { authAvailable, getServerUser } from "@/lib/auth-server";
import { getOrCreateCode } from "@/lib/referral";

// GET /api/me/account → { auth: sign-in offered here?, user: { email } | null, ref: invite code | null }. Drives the
// header account chip, "Save this to your account", the sign-up step before payment (lib/use-signup-gate.ts) and the
// sharer's ?ref= on every share link (lib/share.ts).
export async function GET() {
  await connection();
  const auth = authAvailable();
  const user = auth ? await getServerUser() : null;
  const ref = user ? await getOrCreateCode(user.id).catch(() => null) : null;
  return Response.json({ auth, user: user ? { email: user.email } : null, ref }, { headers: { "cache-control": "private, no-store" } });
}
