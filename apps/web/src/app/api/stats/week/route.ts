import { connection } from "next/server";
import { q } from "@/lib/db";

// GET /api/stats/week → {freeResults7d}: distinct real checks whose free result was viewed in the last 7 days.
// Real data only (PRD 01 §3.3); the UI hides the counter below 1,000. Cached 5 minutes.
export async function GET() {
  await connection(); // real DB count per request (CDN caches it 5 min via Cache-Control)
  try {
    const [r] = await q<{ n: string }>(
      `select count(distinct e.scan_id) as n from events e join scans s on s.id = e.scan_id
        where e.name = 'free_result_view' and e.created_at > now() - interval '7 days'`,
    );
    return Response.json({ freeResults7d: Number(r?.n ?? 0) }, { headers: { "cache-control": "public, max-age=300, s-maxage=300, stale-while-revalidate=60" } });
  } catch (e) {
    console.error("stats/week", e);
    return Response.json({ freeResults7d: 0 }, { headers: { "cache-control": "public, max-age=60" } });
  }
}
