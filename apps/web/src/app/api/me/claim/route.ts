import { adoptAccount, getServerUser } from "@/lib/auth-server";
import { track } from "@/lib/server";

// POST /api/me/claim → make this phone the signed-in account's (moves this phone's skies, matches and orders).
export async function POST() {
  const user = await getServerUser();
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });
  const r = await adoptAccount(user.id);
  if (r.checks) await track("checks_claimed", { anon: r.anon, props: { checks: r.checks } });
  return Response.json({ checks: r.checks, orders: r.orders, moved: r.moved });
}
