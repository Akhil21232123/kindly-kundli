import { z } from "zod";
import { getServerUser } from "@/lib/auth-server";
import { getCosmicId } from "@/lib/cosmic";
import { acceptCrush, askCrush, CrushError, declineCrush, getCrush, isSender, revealCrush } from "@/lib/crush";
import { Birth, ID_RE, ipOf, Nick, firstIssue } from "@/lib/features/input";
import { anonId, rateLimit } from "@/lib/server";

/**
 * One anonymous crush link. Recipient: accept (their details, or one of their skies on this phone), decline ("Not
 * interested": closes it and deletes their side), ask ("I'd like to know who"). Sender: reveal (show my name).
 */
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("accept"), me: Birth.extend({ nick: Nick, place_name: z.string().trim().max(80).optional() }).optional(), sky: z.string().regex(ID_RE).optional(), consent: z.unknown().optional() }),
  z.object({ action: z.literal("decline") }),
  z.object({ action: z.literal("ask") }),
  z.object({ action: z.literal("reveal") }),
]);

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!rateLimit("crushact:" + ipOf(req), 20, 60_000)) return Response.json({ error: "Too many at once. Try in a minute." }, { status: 429 });
  const { id } = await ctx.params;
  const c = await getCrush(id);
  if (!c) return Response.json({ error: "This link doesn't exist." }, { status: 404 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json(firstIssue(p.error, "Check your details and try again."), { status: 400 });
  const [anon, user] = await Promise.all([anonId(true), getServerUser().catch(() => null)]);
  const a = anon!;
  try {
    switch (p.data.action) {
      case "accept": {
        const d = p.data;
        if (!!d.me === !!d.sky) return Response.json({ error: "Add your details." }, { status: 400 });
        if (d.sky) {
          const mine = await getCosmicId(d.sky);
          if (!mine || mine.anon_id !== a) return Response.json({ error: "That sky isn't on this phone. Add your details instead." }, { status: 404 });
          return Response.json({ checkId: await acceptCrush(c, a, { sky: mine }) });
        }
        const { nick, ...input } = d.me!;
        return Response.json({ checkId: await acceptCrush(c, a, { nick, input }) });
      }
      case "decline":
        if (isSender(c, a, user?.id ?? null)) return Response.json({ error: "This is your own link." }, { status: 400 });
        await declineCrush(c, a);
        return Response.json({ ok: true });
      case "ask":
        await askCrush(c, a);
        return Response.json({ ok: true });
      case "reveal":
        if (!isSender(c, a, user?.id ?? null)) return Response.json({ error: "Only the person who sent this link can do that." }, { status: 403 });
        if (c.status === "declined") return Response.json({ error: "This link is closed." }, { status: 410 });
        await revealCrush(c);
        return Response.json({ ok: true });
    }
  } catch (e) {
    if (e instanceof CrushError) return Response.json({ error: e.message }, { status: e.status });
    console.error("crush", e);
    return Response.json({ error: "The stars timed out. Try again." }, { status: 502 });
  }
}
