import { q } from "@/lib/db";
import { earnCoins } from "@/lib/engagement/coins";
import { dailyRankOf } from "@/lib/orbit/boards";
import { OBIT_COUNT, pickObituary } from "@/lib/orbit/obituaries";
import { istDay } from "@/lib/orbit/seed";
import { getPlayer, getStreak, grantUnlocks, lifetime, markDay, missionState, personalBest } from "@/lib/orbit/server";
import { TICK_HZ } from "@/lib/orbit/sim";
import { verifyRun } from "@/lib/orbit/validate";
import { anonId, rateLimit, shortId, track } from "@/lib/server";

const QUICK_DEATH_TICKS = 8 * TICK_HZ;

/**
 * POST /api/orbit/run  {seed, flips[], ticks, claimedScore, ease, token, duelOf?}
 * The server replays seed + flip ticks with the same sim.ts and uses ITS score. The client's
 * claimed score is only compared: a mismatch is rejected and logged in orbit_rejects.
 */
export async function POST(req: Request) {
  const anon = (await anonId(true))!;
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!rateLimit("orbit-run:" + anon, 40, 60_000) || !rateLimit("orbit-run-ip:" + ip, 200, 60_000))
    return Response.json({ ok: false, reason: "rate_limited" }, { status: 429 });

  const b = (await req.json().catch(() => null)) as {
    seed?: string; flips?: number[]; ticks?: number; claimedScore?: number; ease?: number; token?: string; duelOf?: string;
  } | null;
  if (!b || typeof b.seed !== "string") return Response.json({ ok: false, reason: "bad_request" }, { status: 400 });

  const v = verifyRun({
    seed: b.seed, flips: b.flips as number[], ticks: b.ticks as number,
    claimedScore: b.claimedScore as number, ease: (b.ease === 1 ? 1 : b.ease === 0 || b.ease == null ? 0 : 2) as 0 | 1, token: b.token,
  });
  const reject = async (reason: string, status: number, computed?: number) => {
    await q(`insert into orbit_rejects (anon_id, seed, reason, claimed, computed) values ($1,$2,$3,$4,$5)`,
      [anon, b.seed!.slice(0, 40), reason, Number.isInteger(b.claimedScore) ? b.claimedScore : null, computed ?? null]);
    await track("orbit_reject", { anon, props: { reason } });
    return Response.json({ ok: false, reason }, { status });
  };
  if (!v.ok) return reject(v.reason, v.status, v.score);

  // Mode: duel (friend's seed, 24h), today's daily, or practice.
  let mode: "daily" | "practice" | "duel" = v.seedKind === "daily" ? "daily" : "practice";
  let duel: { id: string; anon_id: string; score: number; display_name: string | null } | null = null;
  if (typeof b.duelOf === "string" && /^[A-Za-z0-9]{4,16}$/.test(b.duelOf)) {
    const d = await q<{ id: string; anon_id: string; score: number; seed: string; fresh: boolean; display_name: string | null }>(
      `select r.id, r.anon_id, r.score, r.seed, r.created_at > now() - interval '24 hours' fresh, p.display_name
         from orbit_runs r left join orbit_players p on p.anon_id = r.anon_id where r.id = $1`, [b.duelOf]);
    if (d[0] && d[0].seed === b.seed && d[0].fresh) {
      duel = d[0];
      if (!(v.seedKind === "daily" && v.dailyCurrent)) mode = "duel";
    }
  }
  if (mode === "daily" && !v.dailyCurrent) return reject("seed_not_today", 400, v.score);

  const flags = [...v.flags];
  const ease = b.ease === 1 ? 1 : 0;
  if (ease) {
    // Warm-up mode must follow 3 quick deaths in a row; it's never ranked either way.
    const last = await q<{ ticks: number }>(`select ticks from orbit_runs where anon_id=$1 order by created_at desc limit 3`, [anon]);
    flags.push(last.length === 3 && last.every((r) => r.ticks < QUICK_DEATH_TICKS) ? "warmup" : "ease_unverified");
  }
  const ranked = mode === "daily" && ease === 0 && !flags.some((f) => ["no_start_token", "stale_start_token", "ease_unverified"].includes(f));

  const player = await getPlayer(anon);
  const prevBest = await personalBest(anon);
  const obit = pickObituary(b.seed, v.ticks, b.flips!.length, v.killer);
  const id = shortId(8);
  const day = mode === "daily" ? v.day! : istDay();
  await q(
    `insert into orbit_runs (id, anon_id, seed, mode, day, duel_of, flips, ticks, score, claimed_score, ease, stats, killer, obit_id, sign, ranked, flags)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`,
    [id, anon, b.seed, mode, day, duel?.id ?? null, b.flips, v.ticks, v.score, b.claimedScore, ease, v.stats, v.killer, obit.id, player.sign, ranked, flags],
  );
  const newObit = (await q(`insert into orbit_codex (anon_id, obit_id, run_id) values ($1,$2,$3) on conflict do nothing returning 1`, [anon, obit.id, id])).length > 0;
  const firstToday = !(await getStreak(anon)).playedToday;
  const { usedFreeze } = await markDay(anon);
  const { streak } = await getStreak(anon);

  let coins = 0;
  if (firstToday) coins += (await earnCoins(anon, 2, "orbit_daily", `orbit_daily:${anon}:${istDay()}`).catch(() => false)) ? 2 : 0;

  if (duel && duel.anon_id !== anon) {
    await q(`insert into orbit_friends (anon_id, friend_id) values ($1,$2),($2,$1) on conflict do nothing`, [anon, duel.anon_id]);
  }

  const life = await lifetime(anon);
  const newUnlocks = await grantUnlocks(anon, life);
  const rank = ranked ? await dailyRankOf(anon, day) : null;
  const missions = await missionState(anon);

  await track("orbit_death", {
    anon, props: { score: v.score, seconds: Math.round(v.ticks / TICK_HZ), mode, ranked, killer: v.killer, obit: obit.id, rarity: obit.rarity, near: v.stats.nearMisses },
  });

  return Response.json({
    ok: true, runId: id, score: v.score, ticks: v.ticks, mode, ranked, flags,
    obit, newObit, codexCount: life.codex, codexTotal: OBIT_COUNT,
    pb: prevBest.best, dailyPb: prevBest.daily, rank, streak, usedFreeze, coins, newUnlocks, missions,
    named: !!player.display_name && !player.hidden,
    duel: duel ? { runId: duel.id, theirScore: duel.score, name: duel.display_name ?? "your friend", won: v.score > duel.score } : null,
  });
}
