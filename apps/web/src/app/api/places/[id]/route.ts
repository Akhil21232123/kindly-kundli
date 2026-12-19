import { astro } from "@/lib/astro";
import { rateLimit } from "@/lib/server";

// GET /api/places/<id> → { tz }: the time zone the chart will use for this birth city (shown under the city field).
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return Response.json({ error: "bad id" }, { status: 400 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!rateLimit("place:" + ip, 120, 60_000)) return Response.json({ error: "slow down" }, { status: 429 });
  try {
    const p = await astro.place(id);
    return Response.json({ tz: p.tz }, { headers: { "cache-control": "public, max-age=86400" } });
  } catch {
    return Response.json({ error: "unknown place" }, { status: 404 });
  }
}
