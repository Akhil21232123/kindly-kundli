import { q } from "@/lib/db";
import { anonId } from "@/lib/server";

// DPDP: the creator can delete a scan (and both people's details) any time.
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const anon = await anonId(false);
  if (!anon) return Response.json({ error: "not yours" }, { status: 403 });
  const rows = await q(`delete from scans where id=$1 and anon_id=$2 returning id`, [id, anon]);
  return rows.length ? Response.json({ ok: true }) : Response.json({ error: "not found" }, { status: 404 });
}
