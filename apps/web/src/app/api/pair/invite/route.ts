import { z } from "zod";
import { getCosmicId } from "@/lib/cosmic";
import { RELATIONSHIPS } from "@/lib/checks";
import { Birth, ID_RE, ipOf, Nick, firstIssue } from "@/lib/features/input";
import { acceptInvite, createPair, PairError } from "@/lib/pair";
import { anonId, rateLimit } from "@/lib/server";

/** Someone opened /v/<id>: make their sky and the match. The inviter's birth details stay on the server. */
const Body = z.object({
  to: z.string().regex(ID_RE),
  relationship: z.enum(RELATIONSHIPS).default("crush"),
  me: Birth.extend({ nick: Nick, place_name: z.string().trim().max(80).optional() }).optional(),
  /** or: one of the invitee's own skies (made on this phone), instead of typing their details again */
  sky: z.string().regex(ID_RE).optional(),
  consent: z.unknown().optional(),
}).refine((b) => !!b.me !== !!b.sky, { message: "Add your details." });

export async function POST(req: Request) {
  if (!rateLimit("invite:" + ipOf(req), 20, 60_000)) return Response.json({ error: "Too many at once. Try in a minute." }, { status: 429 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json(firstIssue(p.error, "Check your details and try again."), { status: 400 });
  const a = await getCosmicId(p.data.to);
  if (!a) return Response.json({ error: "This invite link doesn't exist." }, { status: 404 });
  const anon = (await anonId(true))!;
  try {
    if (p.data.sky) {
      const mine = await getCosmicId(p.data.sky);
      if (!mine || mine.anon_id !== anon) return Response.json({ error: "That sky isn't on this phone. Add your details instead." }, { status: 404 });
      if (!("birth_date" in mine.input)) return Response.json({ error: "That sky's birth details were auto-deleted after 30 days. Add your details again." }, { status: 410 });
      if (mine.id === a.id) return Response.json({ error: "That's the same sky. Pick yours." }, { status: 400 });
      const { birth_date, birth_time, place_id } = mine.input;
      const checkId = await createPair({ a, b: { nick: mine.nick, input: { birth_date, birth_time, place_id }, cosmicId: mine.id }, relationship: p.data.relationship, anon, via: "invite" });
      return Response.json({ checkId, cosmicId: mine.id });
    }
    const { nick, ...input } = p.data.me!;
    return Response.json(await acceptInvite(a, { nick, input }, p.data.relationship, anon));
  } catch (e) {
    if (e instanceof PairError) return Response.json({ error: e.message }, { status: 410 });
    console.error(e);
    return Response.json({ error: "The stars timed out. Try again." }, { status: 502 });
  }
}
