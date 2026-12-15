import { warmUp } from "@/lib/warm";
import { z } from "zod";
import { getCosmicId } from "@/lib/cosmic";
import { RELATIONSHIPS } from "@/lib/checks";
import { Birth, ID_RE, ipOf, Nick } from "@/lib/features/input";
import { createPair, PairError } from "@/lib/pair";
import { anonId, rateLimit } from "@/lib/server";

/** Owner of a Cosmic ID adds the other person's details → a match. */
const Body = z.object({
  from: z.string().regex(ID_RE),
  relationship: z.enum(RELATIONSHIPS),
  b: Birth.extend({ nick: Nick }),
  consent: z.unknown().optional(),
});

export async function POST(req: Request) {
  if (!rateLimit("pair:" + ipOf(req), 20, 60_000)) return Response.json({ error: "Too many at once. Try in a minute." }, { status: 429 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: p.error.issues.find((i) => i.path.includes("nick"))?.message ?? "Check their details and try again." }, { status: 400 });
  const anon = await anonId(false);
  const a = await getCosmicId(p.data.from);
  if (!a) return Response.json({ error: "not found" }, { status: 404 });
  if (!anon || anon !== a.anon_id) return Response.json({ error: "Only the owner of this sky can add someone." }, { status: 403 });
  try {
    const { nick, ...input } = p.data.b;
    const id = await createPair({ a, b: { nick, input }, relationship: p.data.relationship, anon, via: "add" });
    return Response.json({ id });
  } catch (e) {
    if (e instanceof PairError) return Response.json({ error: e.message }, { status: 410 });
    console.error(e);
    return Response.json({ error: "The stars timed out. Try again." }, { status: 502 });
  }
}

/** Warm-up ping from the form (see lib/warm.ts). */
export const GET = warmUp;
