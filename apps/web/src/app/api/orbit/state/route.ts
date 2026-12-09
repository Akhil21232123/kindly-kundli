import { q } from "@/lib/db";
import { dailySeed, istDay, practiceSeed } from "@/lib/orbit/seed";
import { cosmicWeather, getPlayer, getStreak, missionState, personalBest, unlocks } from "@/lib/orbit/server";
import { anonId, rateLimit } from "@/lib/server";

// GET /api/orbit/state?duel=<runId>  -> everything the game screen needs in one call.
export async function GET(req: Request) {
  const anon = (await anonId(true))!;
  if (!rateLimit("orbit-state:" + anon, 60, 60_000)) return Response.json({ error: "slow down" }, { status: 429 });
  const day = istDay();
  const duelId = new URL(req.url).searchParams.get("duel");
  const [player, streak, missions, pb, items, weather] = await Promise.all([
    getPlayer(anon), getStreak(anon), missionState(anon), personalBest(anon), unlocks(anon), cosmicWeather(),
  ]);
  let duel = null;
  if (duelId && /^[A-Za-z0-9]{4,16}$/.test(duelId)) {
    const d = await q<{ id: string; seed: string; score: number; display_name: string | null; sign: number | null; expires: Date; mine: boolean }>(
      `select r.id, r.seed, r.score, p.display_name, r.sign, r.created_at + interval '24 hours' expires, r.anon_id = $2 mine
         from orbit_runs r left join orbit_players p on p.anon_id = r.anon_id
        where r.id = $1 and r.created_at > now() - interval '24 hours'`, [duelId, anon]);
    if (d[0]) duel = { runId: d[0].id, seed: d[0].seed, score: d[0].score, name: d[0].display_name ?? "A friend", sign: d[0].sign, expires: d[0].expires, mine: d[0].mine };
  }
  return Response.json({
    day, dailySeed: dailySeed(day), practiceSeeds: Array.from({ length: 6 }, () => practiceSeed()),
    player: { name: player.display_name, sign: player.sign, hidden: player.hidden, equipped: player.equipped, freezes: player.freeze_tokens },
    streak: streak.streak, playedToday: streak.playedToday, missions, pb: pb.best, dailyPb: pb.daily, unlocks: items, weather, duel,
  }, { headers: { "cache-control": "no-store" } });
}
