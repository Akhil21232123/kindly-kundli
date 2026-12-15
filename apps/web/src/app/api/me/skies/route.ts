import { connection } from "next/server";
import { getServerUser } from "@/lib/auth-server";
import { listMySkies } from "@/lib/cosmic";
import { q } from "@/lib/db";
import { ID_RE } from "@/lib/features/input";
import { anonId } from "@/lib/server";

// GET /api/me/skies[?check=<id>] → { skies: MySky[], mine: <my sky in that match> | null }. Nicknames + rashi only.
export async function GET(req: Request) {
  await connection();
  const [anon, user] = await Promise.all([anonId(false), getServerUser()]);
  const skies = await listMySkies(anon, user?.id ?? null);
  const check = new URL(req.url).searchParams.get("check");
  let mine: string | null = null;
  if (check && ID_RE.test(check) && (anon || user)) {
    const r = await q<{ id: string }>(
      `select c.id from scans s join cosmic_ids c on c.id in (s.a_cosmic_id, s.b_cosmic_id)
        where s.id = $1 and (c.anon_id = $2 or (c.user_id is not null and c.user_id = $3)) order by (c.id = s.a_cosmic_id) desc limit 1`,
      [check, anon ?? "-", user?.id ?? null]);
    mine = r[0]?.id ?? null;
  }
  return Response.json({ skies, mine }, { headers: { "cache-control": "private, no-store" } });
}
