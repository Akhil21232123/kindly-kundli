import { q } from "@/lib/db";

// Vercel Cron (vercel.json) calls this daily with `Authorization: Bearer ${CRON_SECRET}`.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  // Without CRON_SECRET the endpoint is open, which is harmless: it only clears data already past its 30-day expiry.
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("unauthorized", { status: 401 });
  const [a] = await q<{ n: number }>(`select purge_birth_inputs() as n`);
  const has = await q<{ ok: boolean }>(`select exists(select 1 from pg_proc where proname='purge_feature_inputs') as ok`);
  const b = has[0]?.ok ? (await q<{ n: unknown }>(`select purge_feature_inputs() as n`))[0]?.n : null;
  return Response.json({ scans: a?.n ?? 0, features: b });
}
