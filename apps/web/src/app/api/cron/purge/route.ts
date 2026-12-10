import { q } from "@/lib/db";
import { rateLimit } from "@/lib/server";

// Vercel Cron (vercel.json) calls this daily with `Authorization: Bearer ${CRON_SECRET}`.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  // With CRON_SECRET: bearer required. Without it: only Vercel Cron's user agent, at most a few runs a minute
  // (the job only clears data already past its 30-day expiry, so this just stops it being used as a DB load lever).
  if (secret ? req.headers.get("authorization") !== `Bearer ${secret}` : !/vercel-cron/i.test(req.headers.get("user-agent") ?? ""))
    return new Response("unauthorized", { status: 401 });
  if (!rateLimit("cron:purge", 3, 60_000)) return new Response("slow down", { status: 429 });
  const [a] = await q<{ n: number }>(`select purge_birth_inputs() as n`);
  const has = await q<{ ok: boolean }>(`select exists(select 1 from pg_proc where proname='purge_feature_inputs') as ok`);
  const b = has[0]?.ok ? (await q<{ n: unknown }>(`select purge_feature_inputs() as n`))[0]?.n : null;
  return Response.json({ scans: a?.n ?? 0, features: b });
}
