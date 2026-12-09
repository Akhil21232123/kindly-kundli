/**
 * Server-authoritative run validation. Pure (no DB) so sim.test.ts can run it under plain Node.
 * The API route adds the DB-dependent checks (rate limit, ease eligibility, duel lookup).
 */
// @ts-expect-error -- explicit .ts extension so `node --experimental-strip-types` can run the test
import { MAX_FLIPS_PER_SEC, MAX_TICKS, TICK_HZ, replay, type Kind, type Stats } from "./sim.ts";
// @ts-expect-error -- explicit .ts extension for plain Node
import { dailyIsCurrent, parseSeed, readStartToken } from "./seed.ts";

export type RunSubmission = {
  seed: string; flips: number[]; ticks: number; claimedScore: number; ease: 0 | 1; token?: string | null;
};
export type Verified = {
  ok: true; score: number; ticks: number; stats: Stats; killer: Kind | null;
  seedKind: "daily" | "practice"; day: string | null; dailyCurrent: boolean;
  flags: string[]; // soft problems: run is stored but not ranked
};
export type Rejected = { ok: false; reason: string; status: number; score?: number };

/** Hard input checks: shape, monotonic ticks, length, superhuman flip rate. */
export function checkInputs(flips: unknown, ticks: unknown): string | null {
  if (!Number.isInteger(ticks) || (ticks as number) < 1) return "bad_ticks";
  if ((ticks as number) > MAX_TICKS) return "run_too_long";
  if (!Array.isArray(flips) || flips.length > (MAX_TICKS / TICK_HZ) * MAX_FLIPS_PER_SEC) return "bad_flips";
  let prev = -1, lo = 0;
  for (let j = 0; j < flips.length; j++) {
    const f = flips[j];
    if (!Number.isInteger(f) || f <= prev || f >= (ticks as number)) return "bad_flips";
    prev = f;
    while (f - flips[lo] >= TICK_HZ) lo++;
    if (j - lo + 1 > MAX_FLIPS_PER_SEC) return "superhuman_input_rate";
  }
  return null;
}

export function verifyRun(sub: RunSubmission, now = Date.now(), secret?: string): Verified | Rejected {
  const info = parseSeed(sub.seed, secret);
  if (!info) return { ok: false, reason: "invalid_seed", status: 400 };
  const bad = checkInputs(sub.flips, sub.ticks);
  if (bad) return { ok: false, reason: bad, status: 400 };
  if (sub.ease !== 0 && sub.ease !== 1) return { ok: false, reason: "bad_ease", status: 400 };

  const r = replay(sub.seed, sub.flips, sub.ease, sub.ticks);
  // The replay must die exactly on the claimed tick, having used every flip.
  if (r.state.alive || r.ticks !== sub.ticks || r.consumed !== sub.flips.length)
    return { ok: false, reason: "replay_mismatch", status: 409, score: r.score };
  if (!Number.isInteger(sub.claimedScore) || sub.claimedScore !== r.score)
    return { ok: false, reason: "score_mismatch", status: 409, score: r.score };

  const flags: string[] = [];
  const started = readStartToken(sub.token, sub.seed, secret);
  if (started == null) flags.push("no_start_token");
  else {
    const playedMs = (sub.ticks / TICK_HZ) * 1000;
    const wallMs = now - started;
    if (wallMs < playedMs * 0.9 - 1500) return { ok: false, reason: "faster_than_real_time", status: 409, score: r.score };
    if (wallMs > 60 * 60 * 1000) flags.push("stale_start_token");
  }
  const dailyCurrent = info.kind === "daily" && dailyIsCurrent(info.day, now);
  if (info.kind === "daily" && !dailyCurrent) flags.push("old_daily_seed");
  if (r.ticks > 5 * 60 * TICK_HZ) flags.push("outlier_review"); // ranked, but surfaced for review

  return {
    ok: true, score: r.score, ticks: r.ticks, stats: r.state.stats, killer: r.state.killer,
    seedKind: info.kind, day: info.kind === "daily" ? info.day : null, dailyCurrent, flags,
  };
}
