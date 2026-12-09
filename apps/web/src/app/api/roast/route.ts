import { z } from "zod";
import { q } from "@/lib/db";
import { anonId, rateLimit, shortId, track } from "@/lib/server";
import { astroX } from "@/lib/features/astro";
import { ID_RE, ipOf, PersonBody, strip } from "@/lib/features/input";

const Body = PersonBody.extend({
  intensity: z.enum(["mild", "medium", "spicy"]),
  subject: z.enum(["self", "friend"]).default("self"),
  from: z.string().regex(ID_RE).nullish(),
  consent: z.literal(true), // 18+ (and, for a friend, their okay to use their details)
});

export async function POST(req: Request) {
  if (!rateLimit("roast:" + ipOf(req), 20, 60_000)) return Response.json({ error: "Too many roasts. Let the burn cool for a minute." }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues.find((i) => i.path[0] === "nick")?.message ?? "Check the details and try again." }, { status: 400 });
  const b = parsed.data;

  let chart;
  try {
    chart = await astroX.chart(strip(b));
  } catch (e) {
    console.error(e);
    return Response.json({ error: "The stars are buffering. Try again." }, { status: 502 });
  }
  const from = b.from ? (await q<{ id: string }>(`select id from roasts where id=$1`, [b.from]))[0]?.id ?? null : null;
  const anon = await anonId(true);
  const id = shortId(8);
  await q(`insert into roasts(id, anon_id, nick, subject, intensity, input, chart, from_id) values ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [id, anon, b.nick, b.subject, b.intensity, strip(b), chart, from]);
  await track("roast_created", { anon, scanId: id, props: { intensity: b.intensity, subject: b.subject, from: !!from } });
  return Response.json({ id });
}
