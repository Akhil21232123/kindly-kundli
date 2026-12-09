import { z } from "zod";
import { astro, type PersonInput } from "@/lib/astro";
import { q } from "@/lib/db";
import { ensureReferral } from "@/lib/referral";
import { anonId, rateLimit, shortId, track } from "@/lib/server";

const Body = z.object({
  scanId: z.string().regex(/^[A-Za-z0-9]{6,16}$/),
  mode: z.enum(["partner", "crush", "ex", "friend", "cofounder", "roommate"]),
  me: z.object({
    nick: z.string().trim().min(1).max(24),
    birth_date: z.iso.date(),
    birth_time: z.string().regex(/^\d{2}:\d{2}$/).nullable(),
    place_id: z.number().int().positive(),
  }),
  consent: z.literal(true),
});

// POST /api/referral/challenge: the friend's half only. The sharer's birth input never leaves the server.
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!rateLimit("challenge:" + ip, 20, 60_000)) return Response.json({ error: "Too many checks. Breathe. Try in a minute." }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Check your details and try again." }, { status: 400 });
  const { scanId, mode, me } = parsed.data;

  const rows = await q<{ nick: string; input: PersonInput | Record<string, never>; hide_names: boolean; purge_at: string }>(
    `select case owner_side when 'b' then b_nick else a_nick end as nick,
            case owner_side when 'b' then b_input else a_input end as input,
            hide_names, inputs_purge_at as purge_at
       from scans where id=$1`,
    [scanId],
  );
  const src = rows[0];
  if (!src) return Response.json({ error: "Challenge not found." }, { status: 404 });
  if (!("birth_date" in src.input)) return Response.json({ error: "This challenge expired." }, { status: 410 });

  const sharer = src.input as PersonInput;
  const friend: PersonInput = { birth_date: me.birth_date, birth_time: me.birth_time, place_id: me.place_id };
  let result;
  try {
    result = await astro.match(sharer, friend);
  } catch (e) {
    console.error(e);
    return Response.json({ error: "The stars are buffering. Try again." }, { status: 502 });
  }

  const anon = (await anonId(true))!;
  const id = shortId(8);
  // The copied sharer input must not outlive the original: purge at the earlier of the two dates.
  await q(
    `insert into scans(id, anon_id, mode, a_nick, b_nick, hide_names, a_input, b_input, result, ref_scan_id, owner_side, inputs_purge_at)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'b', least($11::timestamptz, now() + interval '30 days'))`,
    [id, anon, mode, src.nick, me.nick, src.hide_names, sharer, friend, result, scanId, src.purge_at],
  );
  await ensureReferral(anon);
  await track("challenge_accepted", { anon, scanId: id, props: { mode, ref: scanId } });
  return Response.json({ id });
}
