import { connection } from "next/server";

/**
 * The visitor's approximate city from Vercel's edge geo headers, for the "your sky tonight" opening and to
 * prefill the birth city. Never stored or logged. Locally (no headers) returns nulls.
 */
export async function GET(req: Request) {
  await connection();
  const h = req.headers;
  const city = h.get("x-vercel-ip-city");
  const lat = Number(h.get("x-vercel-ip-latitude")), lon = Number(h.get("x-vercel-ip-longitude"));
  const ok = Number.isFinite(lat) && Number.isFinite(lon) && (lat !== 0 || lon !== 0);
  return Response.json(
    { city: city ? decodeURIComponent(city) : null, lat: ok ? lat : null, lon: ok ? lon : null, country: h.get("x-vercel-ip-country") },
    { headers: { "cache-control": "private, no-store" } },
  );
}
