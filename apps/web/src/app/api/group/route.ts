import { z } from "zod";
import { getServerUser } from "@/lib/auth-server";
import { Birth, ID_RE, ipOf, Nick, firstIssue } from "@/lib/features/input";
import { cleanNick } from "@/lib/features/safety";
import { createGroup, GroupError, mySky } from "@/lib/group";
import { anonId, rateLimit } from "@/lib/server";

/** New friend group: a name and the creator's sky (one of theirs on this phone, or new details). */
const Body = z.object({
  name: z.string().trim().min(1, "Add a group name.").max(32, "Keep the group name to 32 characters.").refine(cleanNick, "Pick a different group name."),
  sky: z.string().regex(ID_RE).optional(),
  me: Birth.extend({ nick: Nick, place_name: z.string().trim().max(80).optional() }).optional(),
  consent: z.unknown().optional(),
}).refine((b) => !!b.me !== !!b.sky, { message: "Add your details." });

export async function POST(req: Request) {
  if (!rateLimit("group:" + ipOf(req), 10, 60_000)) return Response.json({ error: "Too many at once. Try in a minute." }, { status: 429 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json(firstIssue(p.error, "Check the details and try again."), { status: 400 });
  const [anon, user] = await Promise.all([anonId(true), getServerUser().catch(() => null)]);
  try {
    const sky = await mySky(anon!, p.data.sky, p.data.me);
    const id = await createGroup(p.data.name, sky, anon!, user?.id ?? null);
    return Response.json({ id });
  } catch (e) {
    if (e instanceof GroupError) return Response.json({ error: e.message }, { status: e.status });
    console.error("group create", e);
    return Response.json({ error: "The stars timed out. Try again." }, { status: 502 });
  }
}
