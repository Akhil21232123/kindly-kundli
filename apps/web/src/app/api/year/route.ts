import { warmUp } from "@/lib/warm";
import { z } from "zod";
import { getCosmicId } from "@/lib/cosmic";
import { anonId, rateLimit, track } from "@/lib/server";
import { ID_RE, ipOf } from "@/lib/features/input";
import { upsertYear, yearView } from "@/lib/year/server";
import { redeemHeldGift } from "@/lib/gift";

const Body = z.object({
  cosmic_id: z.string().regex(ID_RE),
  // optional since 19 Dec (owner: no questionnaire, birth details straight to the forecast)
  answers: z.object({
    focus: z.enum(["love", "career", "self", "peace", "people", "whole"]),
    status: z.enum(["student", "working", "figuring"]).optional(),
    life: z.enum(["single", "situationship", "committed", "complicated", "skip"]).optional(),
    lesson: z.enum(["patience", "letting_go", "saying_no", "trusting_me", "showing_up"]).optional(),
  }).default({ focus: "whole" }),
});

export async function POST(req: Request) {
  if (!rateLimit("year:" + ipOf(req), 20, 60_000)) return Response.json({ error: "Too many at once. Try again in a minute." }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Something was missing. Try again." }, { status: 400 });
  const anon = await anonId(false);
  const c = await getCosmicId(parsed.data.cosmic_id);
  if (!c) return Response.json({ error: "not found" }, { status: 404 });
  if (!anon || anon !== c.anon_id) return Response.json({ error: "Only the owner of this sky can read its year ahead." }, { status: 403 });
  try {
    const row = await upsertYear(c, parsed.data.answers, anon);
    // a gift this person opened (/gift/<id>) unlocks the year ahead they make next
    if (await redeemHeldGift(row, anon)) { row.paid = true; await track("gift_redeemed", { anon, scanId: row.id }); }
    await track("year_created", { anon, scanId: row.id, props: { focus: parsed.data.answers.focus } });
    return Response.json({ id: row.id, view: yearView(row, c.nick, anon) });
  } catch (e) {
    if (e instanceof Error && e.message === "inputs purged") return Response.json({ error: "Birth details on this sky were auto-deleted after 30 days. Make a fresh one." }, { status: 410 });
    console.error(e);
    return Response.json({ error: "The planets are slow right now. Try again." }, { status: 502 });
  }
}

/** Warm-up ping from the form (see lib/warm.ts). */
export const GET = warmUp;
