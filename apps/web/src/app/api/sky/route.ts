import { connection } from "next/server";
import { sky } from "@/lib/astro";

// GET /api/sky → today's sidereal planet longitudes (Swiss Ephemeris, Lahiri) for the home dial. CDN-cached 10 min.
export async function GET() {
  await connection();
  try {
    const bodies = await sky();
    return Response.json({ at: new Date().toISOString(), ayanamsa: "Lahiri", bodies },
      { headers: { "cache-control": "public, max-age=300, s-maxage=600, stale-while-revalidate=300" } });
  } catch {
    return Response.json({ error: "sky unavailable" }, { status: 503 });
  }
}
