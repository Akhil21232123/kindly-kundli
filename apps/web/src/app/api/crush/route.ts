import { z } from "zod";
import { getServerUser } from "@/lib/auth-server";
import { getCosmicId } from "@/lib/cosmic";
import { createCrush, CrushError } from "@/lib/crush";
import { ID_RE, ipOf } from "@/lib/features/input";
import { anonId, rateLimit } from "@/lib/server";

/** Sender: a new anonymous crush-check link from one of their skies. `reveal` (default off): show my name. */
const Body = z.object({ from: z.string().regex(ID_RE), reveal: z.boolean().default(false) });

export async function POST(req: Request) {
  if (!rateLimit("crush:" + ipOf(req), 10, 60 * 60_000)) return Response.json({ error: "Too many links for now. Try again later." }, { status: 429 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: "bad request" }, { status: 400 });
  const [anon, user] = await Promise.all([anonId(false), getServerUser().catch(() => null)]);
  const from = await getCosmicId(p.data.from);
  if (!from) return Response.json({ error: "not found" }, { status: 404 });
  if (!anon || anon !== from.anon_id) return Response.json({ error: "Only the owner of this sky can send a link." }, { status: 403 });
  try {
    const id = await createCrush(from, anon, user?.id ?? null, p.data.reveal);
    return Response.json({ id, path: `/k/${id}` });
  } catch (e) {
    if (e instanceof CrushError) return Response.json({ error: e.message }, { status: e.status });
    console.error("crush create", e);
    return Response.json({ error: "Couldn't make the link. Try again." }, { status: 502 });
  }
}
