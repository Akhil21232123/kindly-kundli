import { buildFreeResult } from "@/lib/check-view";
import { bundleEligible, getCheck, isMatchParty, relOf } from "@/lib/checks";
import { indianDeep } from "@/lib/indian";
import { anonId, rateLimit } from "@/lib/server";
import { getFreeCopy, freeContext } from "@/lib/writer";

// GET /api/check/[id] → FreeResult (the Kundli Milan Rasid). No score data of any kind: no total, no digit, no digit
// count, no koota marks, no pair findings (CLAUDE.md rule 2).
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!rateLimit("checkget:" + ip, 120, 60_000)) return Response.json({ error: "Slow down." }, { status: 429 });
  const row = await getCheck(id);
  if (!row) return Response.json({ error: "Check not found." }, { status: 404 });
  const { L, facts, rel } = freeContext(row);
  const { copy, ai } = await getFreeCopy(row);
  const body = buildFreeResult({
    id: row.id, relationship: rel ?? relOf(row.mode), hideNames: row.hide_names, labels: L, result: row.result,
    copy, facts, unlocked: row.unlocked_tier ?? (row.paid ? "match" : null), ai, bundleOk: await bundleEligible(row.id),
  });
  const party = await isMatchParty(row.id, row.anon_id, await anonId(false));
  return Response.json(indianDeep(body, !party, [row.a_nick, row.b_nick]), { headers: { "cache-control": "private, no-store" } });
}
