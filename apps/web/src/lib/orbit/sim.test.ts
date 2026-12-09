/**
 * Determinism + server validation tests for Last Orbit. No framework:
 *   cd apps/web && node --experimental-strip-types src/lib/orbit/sim.test.ts
 */
// @ts-expect-error -- explicit .ts extensions for plain Node
import { MAX_TICKS, createSim, fcos, fsin, replay, scoreOf, step, type SimState } from "./sim.ts";
// @ts-expect-error -- explicit .ts extension for plain Node
import { checkInputs, verifyRun } from "./validate.ts";
// @ts-expect-error -- explicit .ts extension for plain Node
import { dailySeed, istDay, parseSeed, practiceSeed, startToken } from "./seed.ts";
// @ts-expect-error -- explicit .ts extension for plain Node
import { OBITUARIES, OBIT_COUNT, pickObituary } from "./obituaries.ts";

let pass = 0, fail = 0;
function ok(cond: unknown, name: string) {
  if (cond) { pass++; console.log("  ok   " + name); } else { fail++; console.log("  FAIL " + name); }
}

const SECRET = "test-secret";
const NOW = Date.parse("2026-12-09T12:00:00Z");
const today = istDay(NOW);

/** A small look-ahead bot so tests replay real, long-ish runs with plenty of flips. */
function botRun(seed: string, ease: 0 | 1 = 0, maxTicks = 60 * 90) {
  const s = createSim(seed, ease);
  const flips: number[] = [];
  const survives = (st: SimState, flip: boolean) => {
    const c = structuredClone(st);
    step(c, flip);
    let n = 0;
    while (c.alive && n < 45) { step(c, false); n++; }
    return n;
  };
  while (s.alive && s.tick < maxTicks) {
    let f = false;
    if (s.tick % 4 === 0) {
      const stay = survives(s, false);
      if (stay < 45 && survives(s, true) > stay) f = true;
    }
    if (f) flips.push(s.tick);
    step(s, f);
  }
  return { flips, ticks: s.tick, score: scoreOf(s), alive: s.alive, state: s };
}

console.log("math");
let maxErr = 0;
for (let x = -20; x < 20; x += 0.0137) maxErr = Math.max(maxErr, Math.abs(fsin(x) - Math.sin(x)), Math.abs(fcos(x) - Math.cos(x)));
ok(maxErr < 1e-8, `fsin/fcos within 1e-8 of Math (max err ${maxErr.toExponential(2)})`);

console.log("seeds");
ok(dailySeed(today, SECRET) === dailySeed(today, SECRET), "daily seed is the same for every caller on a day");
ok(dailySeed(today, SECRET) !== dailySeed("2026-12-10", SECRET), "daily seed changes each IST day");
ok(dailySeed(today, SECRET) !== dailySeed(today, "other"), "daily seed depends on the server secret");
ok(parseSeed(dailySeed(today, SECRET), SECRET)?.kind === "daily", "daily seed parses");
const forged = dailySeed(today, SECRET).replace(/.$/, (c: string) => (c === "0" ? "1" : "0"));
ok(parseSeed(forged, SECRET) === null, "forged daily seed rejected");
const ps = practiceSeed(SECRET);
ok(parseSeed(ps, SECRET)?.kind === "practice", "server-minted practice seed accepted");
ok(parseSeed("p-aaaaaaaaaa-0123456789", SECRET) === null, "unsigned practice seed rejected");
ok(istDay(Date.parse("2026-12-09T18:31:00Z")) === "2026-12-10", "IST day rolls over at 00:00 IST (18:30 UTC)");

console.log("determinism");
const seed = dailySeed(today, SECRET);
const run = botRun(seed);
ok(run.ticks > 600, `bot survives a real run (${(run.ticks / 60).toFixed(1)} s, ${run.flips.length} flips, score ${run.score})`);
const r1 = replay(seed, run.flips, 0, run.ticks), r2 = replay(seed, run.flips, 0, run.ticks);
ok(r1.score === run.score && r2.score === run.score, "replay score equals live score");
ok(r1.ticks === run.ticks && !r1.state.alive, "replay dies on the same tick");
ok(JSON.stringify(r1.state) === JSON.stringify(run.state), "replay final state is bit-identical to the live state");
const other = replay(practiceSeed(SECRET), run.flips, 0, run.ticks);
ok(JSON.stringify(other.state.debris) !== JSON.stringify(run.state.debris), "different seed gives a different pattern");
const eased = botRun(seed, 1);
ok(replay(seed, eased.flips, 1, eased.ticks).score === eased.score, "eased run replays identically");

console.log("server validation");
const token = startToken(seed, NOW - Math.ceil((run.ticks / 60) * 1000) - 500, SECRET);
const good = verifyRun({ seed, flips: run.flips, ticks: run.ticks, claimedScore: run.score, ease: 0, token }, NOW, SECRET);
ok(good.ok && good.score === run.score && good.flags.length === 0, "valid replay accepted and scored identically");
const tamperedScore = verifyRun({ seed, flips: run.flips, ticks: run.ticks, claimedScore: run.score + 500, ease: 0, token }, NOW, SECRET);
ok(!tamperedScore.ok && tamperedScore.reason === "score_mismatch", "tampered score rejected");
const shifted = run.flips.slice(); shifted.splice(Math.floor(shifted.length / 2), 1);
const tamperedInputs = verifyRun({ seed, flips: shifted, ticks: run.ticks, claimedScore: run.score, ease: 0, token }, NOW, SECRET);
ok(!tamperedInputs.ok && tamperedInputs.reason === "replay_mismatch", `tampered inputs rejected (${(tamperedInputs as { reason: string }).reason})`);
const longer = verifyRun({ seed, flips: run.flips, ticks: run.ticks + 300, claimedScore: run.score + 50, ease: 0, token }, NOW, SECRET);
ok(!longer.ok, "claiming to survive longer than the replay is rejected");
const easeLie = verifyRun({ seed, flips: run.flips, ticks: run.ticks, claimedScore: run.score, ease: 1, token }, NOW, SECRET);
ok(!easeLie.ok, "claiming warm-up (ease) on a normal run is rejected: ease is part of the replay");
const spam = Array.from({ length: 20 }, (_, i) => 100 + i * 3);
ok(checkInputs(spam, 400) === "superhuman_input_rate", "20 flips in 1 s rejected as superhuman");
ok(checkInputs(Array.from({ length: 15 }, (_, i) => 100 + i * 4), 400) === null, "15 flips in 1 s allowed");
ok(checkInputs([5, 5], 100) === "bad_flips", "duplicate flip ticks rejected");
ok(checkInputs([], MAX_TICKS + 1) === "run_too_long", "runs over 10 minutes rejected");
const bogus = verifyRun({ seed: "d20261209-0000000000", flips: [], ticks: 100, claimedScore: 16, ease: 0, token }, NOW, SECRET);
ok(!bogus.ok && bogus.reason === "invalid_seed", "unknown seed rejected");
const fast = verifyRun({ seed, flips: run.flips, ticks: run.ticks, claimedScore: run.score, ease: 0, token: startToken(seed, NOW - 1000, SECRET) }, NOW, SECRET);
ok(!fast.ok && fast.reason === "faster_than_real_time", "run submitted faster than it could be played rejected");
const noTok = verifyRun({ seed, flips: run.flips, ticks: run.ticks, claimedScore: run.score, ease: 0, token: null }, NOW, SECRET);
ok(noTok.ok && noTok.flags.includes("no_start_token"), "missing start token accepted but flagged (unranked)");
const oldSeed = dailySeed("2026-12-01", SECRET);
const oldRun = { ...replay(oldSeed, [], 0), flips: [] as number[] }; // no input: dies early
const old = verifyRun({ seed: oldSeed, flips: oldRun.flips, ticks: oldRun.ticks, claimedScore: oldRun.score, ease: 0, token: startToken(oldSeed, NOW - oldRun.ticks * 17 - 1000, SECRET) }, NOW, SECRET);
ok(old.ok && !old.dailyCurrent && old.flags.includes("old_daily_seed"), "last week's daily seed is not current");

console.log("obituaries");
ok(OBIT_COUNT === 120, `120 obituaries (${OBIT_COUNT})`);
const by = (r: string) => OBITUARIES.filter((o: { rarity: string }) => o.rarity === r).length;
ok(by("common") === 72 && by("rare") === 36 && by("legendary") === 12, `rarity split 72/36/12 (${by("common")}/${by("rare")}/${by("legendary")})`);
ok(pickObituary(seed, 1234, 7, "rock").id === pickObituary(seed, 1234, 7, "rock").id, "obituary pick is deterministic");
const seen = new Set<number>();
for (let i = 0; i < 4000; i++) seen.add(pickObituary(seed, i, i % 13, (["rock", "comet", "zigzag", "toaster", "satellite", "chai"] as const)[i % 6]).id);
ok(seen.size >= 110, `picker reaches the library (${seen.size}/120 in 4000 deaths)`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
