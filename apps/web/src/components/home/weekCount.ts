import "server-only";
import { cacheLife } from "next/cache";
import { q } from "@/lib/db";

/** The counter only shows at ≥ 1,000 real free results in 7 days (PRD 00 §6.3, PRD 01 AC-9). */
export const COUNTER_FLOOR = 1000;

/**
 * Real 7-day `free_result_view` count (same query as GET /api/stats/week), cached 5 minutes-ish so the home
 * page shell stays static and the counter is in the first HTML (no layout shift). Any failure → 0 (hidden).
 */
export async function getWeekCount(): Promise<number> {
  "use cache";
  cacheLife("minutes");
  try {
    const query = q<{ n: string }>(
      `select count(distinct e.scan_id) as n from events e join scans s on s.id = e.scan_id
        where e.name = 'free_result_view' and e.created_at > now() - interval '7 days'`,
    );
    const timeout = new Promise<{ n: string }[]>((res) => setTimeout(() => res([]), 1500));
    const [r] = await Promise.race([query, timeout]);
    return Number(r?.n ?? 0) || 0;
  } catch {
    return 0;
  }
}
