import { connection } from "next/server";
import { authAvailable, getServerUser } from "@/lib/auth-server";

// GET /api/me/account → { auth: sign-in offered here?, user: { email } | null }. Drives the header account chip,
// "Save this to your account" and the sign-up step before payment (lib/use-signup-gate.ts).
export async function GET() {
  await connection();
  const auth = authAvailable();
  const user = auth ? await getServerUser() : null;
  return Response.json({ auth, user: user ? { email: user.email } : null }, { headers: { "cache-control": "private, no-store" } });
}
