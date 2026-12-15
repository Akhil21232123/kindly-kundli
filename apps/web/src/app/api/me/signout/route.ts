import { supabaseServer } from "@/lib/auth-server";
import { ANON_COOKIE } from "@/lib/server";
import { cookies } from "next/headers";

// POST /api/me/signout → end the session and forget the account's identity on this phone (fresh anonymous visitor).
export async function POST() {
  const sb = await supabaseServer();
  await sb?.auth.signOut().catch(() => {});
  (await cookies()).delete(ANON_COOKIE);
  return Response.json({ ok: true });
}
