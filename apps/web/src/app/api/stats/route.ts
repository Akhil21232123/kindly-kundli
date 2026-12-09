import { q } from "@/lib/db";

// Real social proof only. The UI hides the number below 100.
export async function GET() {
  const [r] = await q<{ n: string }>(`select count(*) as n from scans`);
  return Response.json({ scans: Number(r.n) }, { headers: { "cache-control": "public, s-maxage=300" } });
}
