import { buildMarksheet } from "@/lib/check-view";
import { getCheck, isMatchParty, tierRank } from "@/lib/checks";
import { indianDeep } from "@/lib/indian";
import { q } from "@/lib/db";
import { SQUAD_MAX, squadInviteUrl } from "@/lib/features/squad";
import { anonId, background, rateLimit, track } from "@/lib/server";
import { getReport } from "@/lib/writer";
import { labelsFor } from "@/lib/writer/facts";

// GET /api/check/[id]/report → 402 unless unlocked; else {status:"ready", ...Report} or {status:"generating"} (poll ~1s).
// Single tier (legacy) → person A's own-chart report (score: null). Match/bundle → full report + `sheet` (the Guna
// Marksheet: kootas with remarks, Mangal Dosh, Nadi/Bhakoot, next-12-months timeline). Legacy squad → + squad.inviteUrl.
// Anyone with the link gets it once the check is unlocked: the match opens for both people.
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!rateLimit("report:" + ip, 120, 60_000)) return Response.json({ error: "Slow down." }, { status: 429 });
  const row = await getCheck(id);
  if (!row) return Response.json({ error: "Check not found." }, { status: 404 });
  const tier = row.unlocked_tier ?? (row.paid ? "match" : null);
  if (!tier || tierRank(tier) < 1) return Response.json({ error: "Unlock to see the full report.", unlocked: null }, { status: 402 });

  const st = await getReport(row, tier, background);
  const headers = { "cache-control": "private, no-store" };
  if (st.status === "generating") return Response.json({ status: "generating", tier, retryAfterMs: 1000 }, { status: 200, headers });

  if (st.firstServe) {
    background(async () => {
      const o = await q<{ amount_paise: number; paid_at: Date; anon_id: string | null }>(
        `select amount_paise, paid_at, anon_id from orders where check_id=$1 and status='paid' order by paid_at desc limit 1`, [row.id]);
      await track("report_unlocked", {
        anon: o[0]?.anon_id ?? row.anon_id, scanId: row.id,
        props: { tier, amount: o[0]?.amount_paise ?? null, ms_from_payment: o[0] ? Date.now() - new Date(o[0].paid_at).getTime() : null, ai: st.report.ai },
      });
    });
  }
  let squad: { inviteUrl: string; members: number; max: number } | undefined;
  if (tier === "squad" && row.squad_id) {
    const n = await q<{ n: number }>(`select count(*)::int as n from squad_members where squad_id=$1`, [row.squad_id]);
    squad = { inviteUrl: squadInviteUrl(row.squad_id), members: n[0]?.n ?? 0, max: SQUAD_MAX };
  }
  const sheet = st.report.score ? buildMarksheet({ id: row.id, result: row.result, labels: labelsFor(row) }) : null;
  // Indian names for everyone; exact degrees and dates only for the two people in the match (QA v4.1 M1, B2)
  const party = await isMatchParty(row.id, row.anon_id, await anonId(false));
  const body = indianDeep({ status: "ready", ...st.report, tier, sheet, ...(squad ? { squad } : {}) }, !party, [row.a_nick, row.b_nick]);
  return Response.json(body, { headers });
}
