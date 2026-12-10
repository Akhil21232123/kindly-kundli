import { claimForUser, getServerUser } from "@/lib/auth-server";
import { anonId, track } from "@/lib/server";

// POST /api/me/claim → attach this device's anonymous checks/orders to the signed-in account.
export async function POST() {
  const user = await getServerUser();
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });
  const anon = await anonId(false);
  const r = await claimForUser(user.id, anon);
  if (r.checks) await track("checks_claimed", { anon, props: { checks: r.checks } });
  return Response.json(r);
}
