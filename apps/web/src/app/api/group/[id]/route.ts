import { z } from "zod";
import { Birth, ID_RE, ipOf, Nick, firstIssue } from "@/lib/features/input";
import { getGroup, GroupError, joinGroup, leaveGroup, matchInGroup, mySky, GROUP_MAX } from "@/lib/group";
import { anonId, rateLimit } from "@/lib/server";

/** join (my sky, or new details) · leave ("Remove me") · match (open my individual match with member `with`). */
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("join"), sky: z.string().regex(ID_RE).optional(), me: Birth.extend({ nick: Nick, place_name: z.string().trim().max(80).optional() }).optional(), consent: z.unknown().optional() }),
  z.object({ action: z.literal("leave") }),
  z.object({ action: z.literal("match"), with: z.number().int().min(0).max(GROUP_MAX - 1) }),
]);

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!rateLimit("groupact:" + ipOf(req), 20, 60_000)) return Response.json({ error: "Too many at once. Try in a minute." }, { status: 429 });
  const { id } = await ctx.params;
  const g = await getGroup(id);
  if (!g) return Response.json({ error: "This group doesn't exist." }, { status: 404 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json(firstIssue(p.error, "Check your details and try again."), { status: 400 });
  const anon = (await anonId(true))!;
  try {
    switch (p.data.action) {
      case "join": {
        if (!!p.data.me === !!p.data.sky) return Response.json({ error: "Add your details." }, { status: 400 });
        await joinGroup(g, await mySky(anon, p.data.sky, p.data.me), anon);
        return Response.json({ ok: true });
      }
      case "leave":
        await leaveGroup(g, anon);
        return Response.json({ ok: true });
      case "match":
        return Response.json({ checkId: await matchInGroup(g, anon, p.data.with) });
    }
  } catch (e) {
    if (e instanceof GroupError) return Response.json({ error: e.message }, { status: e.status });
    console.error("group", e);
    return Response.json({ error: "The stars timed out. Try again." }, { status: 502 });
  }
}
