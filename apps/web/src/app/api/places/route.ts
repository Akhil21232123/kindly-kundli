import { astro } from "@/lib/astro";
import { rateLimit } from "@/lib/server";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 2 || q.length > 60) return Response.json([]);
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!rateLimit("places:" + ip, 120, 60_000)) return Response.json({ error: "slow down" }, { status: 429 });
  const places = await astro.places(q);
  return Response.json(places.map((p) => ({ id: p.id, label: `${p.name}, ${p.country}` })));
}
