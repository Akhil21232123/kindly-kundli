import { z } from "zod";
import { q } from "@/lib/db";
import { anonId, rateLimit, shortId, track } from "@/lib/server";
import { astroX } from "@/lib/features/astro";
import { ipOf, Nick, PersonBody, strip } from "@/lib/features/input";

const Body = z.object({ name: Nick, me: PersonBody, consent: z.literal(true) });

export async function POST(req: Request) {
  if (!rateLimit("squad:" + ipOf(req), 10, 60_000)) return Response.json({ error: "Slow down. Try in a minute." }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Name the squad and fill your details." }, { status: 400 });
  const { name, me } = parsed.data;
  let chart;
  try {
    chart = await astroX.chart(strip(me));
  } catch (e) {
    console.error(e);
    return Response.json({ error: "The stars are buffering. Try again." }, { status: 502 });
  }
  const anon = (await anonId(true))!;
  const id = shortId(8);
  await q(`insert into squads(id, anon_id, name) values ($1,$2,$3)`, [id, anon, name]);
  await q(`insert into squad_members(squad_id, position, anon_id, nick, input, chart) values ($1,0,$2,$3,$4,$5)`, [id, anon, me.nick, strip(me), chart]);
  await track("squad_created", { anon, scanId: id });
  return Response.json({ id });
}
