import "server-only";
import { connection } from "next/server";
import { q } from "./db";

const ENGINE = process.env.ASTRO_SERVICE_URL?.trim() || (process.env.VERCEL ? "https://kindly-kundli-production.up.railway.app" : "http://127.0.0.1:8000");

/**
 * GET on a write route = warm-up. Forms call it when they open, so the serverless function, its DB pool and the
 * engine are awake before the person presses the button (cold starts were ~2 s of the first request's latency).
 * Does no work and stores nothing.
 */
export async function warmUp() {
  await connection();
  await Promise.allSettled([q("select 1"), fetch(`${ENGINE}/health`, { signal: AbortSignal.timeout(2500), cache: "no-store" })]);
  return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
}
