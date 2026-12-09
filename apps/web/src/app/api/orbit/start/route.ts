import { anonId, rateLimit, track } from "@/lib/server";
import { parseSeed, startToken } from "@/lib/orbit/seed";

// POST /api/orbit/start {seed, mode} -> {token}. Fire-and-forget from the client: the run starts
// instantly; the token later proves the run wasn't submitted faster than real time.
export async function POST(req: Request) {
  const anon = await anonId(true);
  const b = (await req.json().catch(() => ({}))) as { seed?: string; mode?: string; ease?: number };
  const info = parseSeed(b.seed);
  if (!info || !b.seed) return Response.json({ error: "invalid_seed" }, { status: 400 });
  if (rateLimit("orbit-start:" + anon, 60, 60_000))
    await track("orbit_run_start", { anon, props: { mode: info.kind === "daily" ? (b.mode === "duel" ? "duel" : "daily") : b.mode === "duel" ? "duel" : "practice", ease: b.ease ? 1 : 0 } });
  return Response.json({ token: startToken(b.seed) });
}
