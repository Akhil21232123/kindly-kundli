import { warmUp } from "@/lib/warm";
import { z } from "zod";
import { createCosmicId, EngineError, getCosmicId, idView } from "@/lib/cosmic";
import { anonId, rateLimit, track } from "@/lib/server";
import { Birth, ID_RE, ipOf, Nick } from "@/lib/features/input";

/** Create a Cosmic ID. No consent checkbox (owner, 11 Dec): the form shows the 18+/30-day notice instead. */
const Body = Birth.extend({
  nick: Nick,
  place_name: z.string().trim().max(80).optional(),
  from: z.string().regex(ID_RE).nullish(),
  consent: z.unknown().optional(),
});

export async function POST(req: Request) {
  if (!rateLimit("id:" + ipOf(req), 20, 60_000)) return Response.json({ error: "Too many skies at once. Try again in a minute." }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const nick = parsed.error.issues.find((i) => i.path[0] === "nick");
    return Response.json({ error: nick?.message ?? "Check the details and try again.", field: nick ? "nick" : undefined }, { status: 400 });
  }
  const b = parsed.data;
  const anon = (await anonId(true))!;
  const from = b.from ? (await getCosmicId(b.from))?.id ?? null : null;
  try {
    const row = await createCosmicId({ birth_date: b.birth_date, birth_time: b.birth_time, place_id: b.place_id, place_name: b.place_name }, b.nick, anon, from);
    await track("id_created", { anon, scanId: row.id, props: { from: !!from, time: !!b.birth_time } });
    return Response.json({ id: row.id, view: await idView(row, anon) });
  } catch (e) {
    if (e instanceof EngineError && e.status === 422) return Response.json({ error: "Pick your birth city from the list.", field: "place" }, { status: 400 });
    console.error(e);
    return Response.json({ error: "The sky is loading slowly. Try again." }, { status: 502 });
  }
}

/** Warm-up ping from the form (see lib/warm.ts). */
export const GET = warmUp;
