import { q } from "@/lib/db";
import { checkNickname } from "@/lib/engagement/nickname";
import { anonId, rateLimit } from "@/lib/server";

// Nickname is set ONCE (public boards show nicknames only).
export async function POST(req: Request) {
  const anon = (await anonId(true))!;
  if (!rateLimit("nick:" + anon, 10, 60_000)) return Response.json({ error: "Slow down." }, { status: 429 });
  const body = (await req.json().catch(() => ({}))) as { nickname?: unknown };
  const c = checkNickname(typeof body.nickname === "string" ? body.nickname : "");
  if (!c.ok) return Response.json({ error: c.error }, { status: 400 });
  const cur = await q<{ nickname: string | null }>(`select nickname from engagement_profiles where anon_id=$1`, [anon]);
  if (cur[0]?.nickname) return Response.json({ error: "Nickname already set.", nickname: cur[0].nickname }, { status: 409 });
  try {
    await q(`insert into engagement_profiles(anon_id, nickname) values ($1,$2)
             on conflict (anon_id) do update set nickname=$2, updated_at=now() where engagement_profiles.nickname is null`, [anon, c.nick]);
  } catch {
    return Response.json({ error: "Taken. Try another." }, { status: 409 });
  }
  return Response.json({ nickname: c.nick });
}
