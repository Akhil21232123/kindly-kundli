import { z } from "zod";
import { q } from "@/lib/db";
import { anonId, rateLimit, track } from "@/lib/server";
import { astroX } from "@/lib/features/astro";
import { ipOf, PersonBody, strip } from "@/lib/features/input";
import { getSquad, joinLocked, recompute, SQUAD_MAX } from "@/lib/features/squad";

const Body = z.object({ me: PersonBody, consent: z.literal(true) });

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!rateLimit("sjoin:" + ipOf(req), 20, 60_000)) return Response.json({ error: "Slow down. Try in a minute." }, { status: 429 });
  const s = await getSquad(id);
  if (!s) return Response.json({ error: "Squad not found." }, { status: 404 });
  if (await joinLocked(s)) return Response.json({ error: "This squad's report is already unlocked. Start your own squad!" }, { status: 409 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Fill your details and tick the box." }, { status: 400 });
  const { me } = parsed.data;

  const anon = (await anonId(true))!;
  const members = await q<{ anon_id: string }>(`select anon_id from squad_members where squad_id=$1`, [id]);
  if (members.some((m) => m.anon_id === anon)) return Response.json({ error: "You're already in this squad.", already: true }, { status: 409 });
  if (members.length >= SQUAD_MAX) return Response.json({ error: `Squad is full (${SQUAD_MAX} max).` }, { status: 409 });

  let chart;
  try {
    chart = await astroX.chart(strip(me));
  } catch (e) {
    console.error(e);
    return Response.json({ error: "The stars are buffering. Try again." }, { status: 502 });
  }
  // position = next free slot; the unique (squad_id, position) constraint stops two simultaneous joins taking the same slot
  const ins = await q(
    `insert into squad_members(squad_id, position, anon_id, nick, input, chart)
     select $1, coalesce(max(position)+1, 0), $2, $3, $4, $5 from squad_members where squad_id=$1
     having count(*) < ${SQUAD_MAX}
     on conflict do nothing returning position`,
    [id, anon, me.nick, strip(me), chart],
  );
  if (!ins.length) return Response.json({ error: "Someone joined at the same time. Try again." }, { status: 409 });
  await recompute(id);
  await track("squad_joined", { anon, scanId: id, props: { position: (ins[0] as { position: number }).position } });
  return Response.json({ id });
}
