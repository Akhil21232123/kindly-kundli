import { buildFreeResult } from "@/lib/check-view";
import { getCheck, relOf } from "@/lib/checks";
import { rateLimit } from "@/lib/server";
import { getFreeCopy, freeContext } from "@/lib/writer";

// GET /api/check/[id] → FreeResult. Never includes any part of the score (score: {sealed:true}), kootas or pair findings.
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
    copy, facts, unlocked: row.unlocked_tier ?? (row.paid ? "match" : null), ai, created: row.created_at,
  });
  return Response.json(body, { headers: { "cache-control": "private, no-store" } });
}
