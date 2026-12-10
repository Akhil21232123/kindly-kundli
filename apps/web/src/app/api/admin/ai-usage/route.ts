import { connection } from "next/server";
import { q } from "@/lib/db";
import { safeEqual } from "@/lib/server";
import { activeProvider, bucketTokens, freeAiAllowed, LIMITS, modelFor, requestsToday } from "@/lib/writer/ai";

// GET /api/admin/ai-usage (header x-admin-token: $ADMIN_TOKEN). 404 when ADMIN_TOKEN is unset.
export async function GET(req: Request) {
  await connection(); // per-request: never prerender (ADMIN_TOKEN is read at request time)
  const token = process.env.ADMIN_TOKEN?.trim();
  if (!token) return new Response("Not found", { status: 404 });
  if (!safeEqual(req.headers.get("x-admin-token") ?? "", token)) return Response.json({ error: "unauthorised" }, { status: 401 });
  const provider = activeProvider();
  const [used, freeOk, days, last24h] = await Promise.all([
    requestsToday(provider),
    freeAiAllowed(),
    q(`select day, provider, requests, free_requests, paid_requests, rate_limited from ai_daily_usage order by day desc, provider limit 14`),
    q(`select kind, provider, count(*)::int as calls, count(*) filter (where ok)::int as ok,
              count(*) filter (where note like 'skipped:%')::int as skipped, count(*) filter (where note like 'rejected:%')::int as rejected,
              coalesce(sum(tokens_in),0)::int as tokens_in, coalesce(sum(tokens_out),0)::int as tokens_out,
              round(coalesce(sum(cost_inr),0)::numeric, 3) as cost_inr, percentile_disc(0.5) within group (order by ms) as p50_ms
         from llm_usage where created_at > now() - interval '24 hours' group by kind, provider order by kind`),
  ]);
  return Response.json({
    provider, models: provider ? { fast: modelFor("fast", provider), report: modelFor("report", provider) } : null,
    limits: { rpm: LIMITS.rpm(), daily: LIMITS.daily(), paidReserve: LIMITS.paidReserve() },
    today: { requests: used, remaining: Math.max(0, LIMITS.daily() - used), freeAiAllowed: freeOk, dayResetsAt: "00:00 America/Los_Angeles" },
    bucketTokens: bucketTokens(), last24h, days,
  }, { headers: { "cache-control": "no-store" } });
}
