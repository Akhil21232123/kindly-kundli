import { z } from "zod";
import { getServerUser } from "@/lib/auth-server";
import { getCosmicId } from "@/lib/cosmic";
import { ID_RE, ipOf } from "@/lib/features/input";
import { upsertDecision } from "@/lib/ask/server";
import { anonId, rateLimit, track } from "@/lib/server";

// POST /api/decide {cosmic_id} → {id}. Computes the Big Decisions facts for the next 24 months (engine /v2/decide);
// one report per person per start month. Nothing of the report is returned: /decide/<id> shows the preview.
const Body = z.object({ cosmic_id: z.string().regex(ID_RE) });

export async function POST(req: Request) {
  if (!rateLimit("decide:" + ipOf(req), 10, 60_000)) return Response.json({ error: "Too many at once. Try again in a minute." }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Pick whose report it is." }, { status: 400 });
  const [anon, user] = await Promise.all([anonId(true), getServerUser().catch(() => null)]);
  const c = await getCosmicId(parsed.data.cosmic_id);
  if (!c) return Response.json({ error: "not found" }, { status: 404 });
  if (anon !== c.anon_id) return Response.json({ error: "You can only open a report for a sky you made." }, { status: 403 });
  try {
    const row = await upsertDecision(c, anon!, user?.id ?? null);
    await track("decide_created", { anon, scanId: row.id });
    return Response.json({ id: row.id });
  } catch (e) {
    if (e instanceof Error && e.message === "inputs purged") return Response.json({ error: "Birth details on this sky were auto-deleted after 30 days. Make a fresh one." }, { status: 410 });
    console.error("decide", e);
    return Response.json({ error: "The planets are slow right now. Try again." }, { status: 502 });
  }
}
