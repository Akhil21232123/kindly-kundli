import { q } from "@/lib/db";
import { warmUp } from "@/lib/warm";
import { z } from "zod";
import { createCosmicId, EngineError, getCosmicId, idView } from "@/lib/cosmic";
import { anonId, rateLimit, track } from "@/lib/server";
import { getServerUser } from "@/lib/auth-server";
import { Birth, firstIssue, ID_RE, ipOf, Nick } from "@/lib/features/input";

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
  if (!parsed.success) return Response.json(firstIssue(parsed.error, "Check the details and try again."), { status: 400 });
  const b = parsed.data;
  const anon = (await anonId(true))!;
  const from = b.from ? (await getCosmicId(b.from))?.id ?? null : null;
  try {
    // Intentional caching (owner, 19 Dec): the same person's details entered again on this phone or account open the
    // sky already made (its reading too), so nothing is recomputed, no AI tokens are spent and no duplicate appears.
    const user = await getServerUser().catch(() => null);
    const again = (await q<{ id: string }>(
      `select id from cosmic_ids where (anon_id=$1 or (user_id is not null and user_id=$6)) and lower(nick)=lower($2)
         and input->>'birth_date'=$3 and (input->>'place_id')::int=$4 and coalesce(input->>'birth_time','')=coalesce($5,'')
         and from_id is not distinct from $7 order by created_at desc limit 1`,
      [anon, b.nick, b.birth_date, b.place_id, b.birth_time ?? null, user?.id ?? null, from]))[0];
    const row = (again && await getCosmicId(again.id)) || await createCosmicId({ birth_date: b.birth_date, birth_time: b.birth_time, place_id: b.place_id, place_name: b.place_name }, b.nick, anon, from);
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
