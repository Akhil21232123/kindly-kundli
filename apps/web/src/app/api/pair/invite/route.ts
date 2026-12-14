import { z } from "zod";
import { getCosmicId } from "@/lib/cosmic";
import { RELATIONSHIPS } from "@/lib/checks";
import { Birth, ID_RE, ipOf, Nick } from "@/lib/features/input";
import { acceptInvite, PairError } from "@/lib/pair";
import { anonId, rateLimit } from "@/lib/server";

/** Someone opened /v/<id>: make their sky and the match. The inviter's birth details stay on the server. */
const Body = z.object({
  to: z.string().regex(ID_RE),
  relationship: z.enum(RELATIONSHIPS).default("crush"),
  me: Birth.extend({ nick: Nick, place_name: z.string().trim().max(80).optional() }),
  consent: z.unknown().optional(),
});

export async function POST(req: Request) {
  if (!rateLimit("invite:" + ipOf(req), 20, 60_000)) return Response.json({ error: "Too many at once. Try in a minute." }, { status: 429 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: p.error.issues.find((i) => i.path.includes("nick"))?.message ?? "Check your details and try again." }, { status: 400 });
  const a = await getCosmicId(p.data.to);
  if (!a) return Response.json({ error: "This invite link doesn't exist." }, { status: 404 });
  const anon = (await anonId(true))!;
  try {
    const { nick, ...input } = p.data.me;
    return Response.json(await acceptInvite(a, { nick, input }, p.data.relationship, anon));
  } catch (e) {
    if (e instanceof PairError) return Response.json({ error: e.message }, { status: 410 });
    console.error(e);
    return Response.json({ error: "The stars timed out. Try again." }, { status: 502 });
  }
}
