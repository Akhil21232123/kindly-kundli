import { connection } from "next/server";
import { getServerUser } from "@/lib/auth-server";
import { relOf } from "@/lib/checks";
import { q } from "@/lib/db";
import { anonId } from "@/lib/server";

// GET /api/me/checks → "My checks" for this device (anon cookie) and, if signed in, the account.
// Nicknames only (or Person A/B when hidden); never birth details or the exact score.
export async function GET() {
  await connection(); // per-request (reads cookies / live counts); never prerendered
  const [anon, user] = await Promise.all([anonId(false), getServerUser()]);
  if (!anon && !user) return Response.json({ checks: [], signedIn: false });
  const rows = await q<{ id: string; mode: string; a_nick: string; b_nick: string; hide_names: boolean; unlocked_tier: string | null; paid: boolean; engine_version: number; created_at: string }>(
    `select id, mode, a_nick, b_nick, hide_names, unlocked_tier, paid, engine_version, created_at from scans
      where ($1::text is not null and anon_id=$1) or ($2::uuid is not null and user_id=$2)
      order by created_at desc limit 100`,
    [anon, user?.id ?? null],
  );
  return Response.json({
    signedIn: !!user,
    checks: rows.map((r) => ({
      id: r.id,
      relationship: relOf(r.mode),
      names: [r.a_nick, r.b_nick],
      unlocked: r.unlocked_tier ?? (r.paid ? "match" : null),
      href: r.engine_version >= 2 ? `/check/${r.id}` : `/s/${r.id}`,
      createdAt: r.created_at,
    })),
  });
}
