/**
 * LAST ORBIT: the whole game simulation. Pure and deterministic.
 *
 * - Fixed timestep: one call to step() = one tick = 1/60 s of real time.
 * - Seeded PRNG (xmur3 + sfc32). No Math.random, no Date, no I/O.
 * - No Math.sin/cos/atan2/pow/exp (their precision differs between JS engines). Only + - * /,
 *   Math.sqrt (IEEE correctly rounded), Math.floor and Math.imul, so Chrome, Safari and the
 *   Node server compute bit-identical results.
 * - The client records the tick of every flip; the server calls replay() with the same seed and
 *   flip ticks and computes the score itself.
 *
 * Shared by the browser (components/orbit) and the server (lib/orbit/validate.ts). Keep it
 * import-free so `node --experimental-strip-types` can run sim.test.ts.
 */

export const TICK_HZ = 60;
export const MAX_TICKS = 10 * 60 * TICK_HZ; // 10 minutes
export const MAX_FLIPS_PER_SEC = 15;

// World units. The renderer scales so ~VIEW_R fits the shorter half-dimension.
export const PLANET_R = 56;
export const ORBIT_R = 96;
export const MASCOT_R = 11;
export const SPAWN_R = 300;
export const VIEW_R = 182;
export const WARN_TICKS = 18; // 0.3 s telegraph
export const NEAR_GAP = 15; // a pass within this many units (edge to edge) is a near-miss
export const RAGE_TICKS = 300; // 5 s Cosmic Rage
export const SLOWMO_TICKS = 22;
export const EFFECT_TICKS = 420; // crate effects last 7 s
export const EASE_SECONDS = 20;

const PI = 3.141592653589793;
export const TAU = 2 * PI;
const HALF_PI = PI / 2;
const OMEGA = 2.5 / TICK_HZ; // rad per tick

// ---------- deterministic math ----------
const C3 = -1 / 6, C5 = 1 / 120, C7 = -1 / 5040, C9 = 1 / 362880, C11 = -1 / 39916800, C13 = 1 / 6227020800;
export function fsin(x: number): number {
  x = x - TAU * Math.floor((x + PI) / TAU); // [-PI, PI)
  if (x > HALF_PI) x = PI - x;
  else if (x < -HALF_PI) x = -PI - x;
  const x2 = x * x;
  return x * (1 + x2 * (C3 + x2 * (C5 + x2 * (C7 + x2 * (C9 + x2 * (C11 + x2 * C13))))));
}
export const fcos = (x: number) => fsin(x + HALF_PI);

// ---------- PRNG ----------
export type Rng = { a: number; b: number; c: number; d: number };
export function rngFrom(seed: string): Rng {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  const next = () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  };
  const r = { a: next(), b: next(), c: next(), d: next() };
  for (let i = 0; i < 12; i++) rand(r);
  return r;
}
export function rand(r: Rng): number {
  r.a >>>= 0; r.b >>>= 0; r.c >>>= 0; r.d >>>= 0;
  let t = (r.a + r.b) | 0;
  r.a = r.b ^ (r.b >>> 9);
  r.b = (r.c + (r.c << 3)) | 0;
  r.c = (r.c << 21) | (r.c >>> 11);
  r.d = (r.d + 1) | 0;
  t = (t + r.d) | 0;
  r.c = (r.c + t) | 0;
  return (t >>> 0) / 4294967296;
}

// ---------- types ----------
export type Kind = "rock" | "comet" | "zigzag" | "toaster" | "satellite" | "chai";
export const KINDS: Kind[] = ["rock", "comet", "zigzag", "toaster", "satellite", "chai"];
export type Effect = "lowgrav" | "bighead" | "disco";
export const EFFECTS: Effect[] = ["lowgrav", "bighead", "disco"];
export const EFFECT_LABEL: Record<Effect, string> = {
  lowgrav: "LOW GRAVITY: everything is floaty",
  bighead: "BIG HEAD MODE: ego boost",
  disco: "DISCO PLANET: doom, but make it party",
};

export type Debris = {
  id: number; kind: Kind; r: number;
  x: number; y: number; // current position
  bx: number; by: number; // base point on the straight path (zigzag wobbles around it)
  vx: number; vy: number; // units per tick at time-scale 1
  nx: number; ny: number; // unit normal for zigzag
  amp: number; phase: number;
  warn: number; age: number;
  close: boolean; nearDone: boolean;
  spin: number; // cosmetic rotation seed
};
export type Crate = { x: number; y: number; wobble: number; life: number };

export type Stats = {
  flips: number; nearMisses: number; smashed: number; crates: number; rages: number;
  impacts: number; bestChain: number; chain: number; closest: number; seen: number;
};

export type SimState = {
  seed: string; ease: 0 | 1; tick: number; alive: boolean;
  theta: number; dir: 1 | -1;
  bonus: number; chaos: number; rage: number; slow: number;
  effect: Effect | null; effectT: number;
  debris: Debris[]; nextId: number; spawnIn: number;
  rng: Rng; rng2: Rng; crate: Crate | null;
  stats: Stats; killer: Kind | null;
};

export type SimEvent =
  | { t: "near"; x: number; y: number; kind: Kind; pts: number }
  | { t: "smash"; x: number; y: number; kind: Kind; pts: number }
  | { t: "impact"; x: number; y: number; kind: Kind }
  | { t: "rage" } | { t: "rageEnd" }
  | { t: "crateSpawn"; x: number; y: number }
  | { t: "crate"; effect: Effect; x: number; y: number }
  | { t: "effectEnd" }
  | { t: "death"; kind: Kind; x: number; y: number };

const RADIUS: Record<Kind, number> = { rock: 12, comet: 8, zigzag: 10, toaster: 12, satellite: 13, chai: 9 };
const SPEED: Record<Kind, number> = { rock: 80, comet: 190, zigzag: 95, toaster: 105, satellite: 70, chai: 115 }; // units/s
const NEAR_PTS: Record<Kind, number> = { rock: 25, comet: 40, zigzag: 30, toaster: 50, satellite: 50, chai: 50 };

export function createSim(seed: string, ease: 0 | 1 = 0): SimState {
  return {
    seed, ease, tick: 0, alive: true, theta: -HALF_PI, dir: 1,
    bonus: 0, chaos: 0, rage: 0, slow: 0, effect: null, effectT: 0,
    debris: [], nextId: 1, spawnIn: 50,
    rng: rngFrom("orbit:" + seed), rng2: rngFrom("crate:" + seed), crate: null,
    stats: { flips: 0, nearMisses: 0, smashed: 0, crates: 0, rages: 0, impacts: 0, bestChain: 0, chain: 0, closest: 999, seen: 0 },
    killer: null,
  };
}

/** Score = 10 points per second survived + bonuses. */
export const scoreOf = (s: SimState) => Math.floor(s.tick / 6) + s.bonus;
export const secondsOf = (s: SimState) => s.tick / TICK_HZ;
export const mascotPos = (s: SimState) => ({ x: ORBIT_R * fcos(s.theta), y: ORBIT_R * fsin(s.theta) });

function spawnInterval(s: SimState, sec: number) {
  let i = 64 - sec * 0.8;
  if (i < 21) i = 21;
  if (s.ease && sec < EASE_SECONDS) i += 26;
  return Math.floor(i);
}
const speedMul = (sec: number) => 1 + (sec < 75 ? sec / 100 : 0.75);

function pickKind(u: number, sec: number): Kind {
  // Weights unlock slowly: rocks first, absurd items at 4 s, comets at 7 s, zigzag at 12 s.
  const w: [Kind, number][] = [
    ["rock", 6],
    ["toaster", sec >= 4 ? 0.6 : 0], ["chai", sec >= 4 ? 0.6 : 0], ["satellite", sec >= 9 ? 0.6 : 0],
    ["comet", sec >= 7 ? 2 + (sec > 40 ? 1.5 : sec / 27) : 0],
    ["zigzag", sec >= 12 ? 1.6 + (sec > 40 ? 1 : sec / 40) : 0],
  ];
  let total = 0;
  for (const [, x] of w) total += x;
  let v = u * total;
  for (const [k, x] of w) { if (v < x) return k; v -= x; }
  return "rock";
}

function spawn(s: SimState, sec: number) {
  // Always consume exactly 5 numbers so the spawn sequence (kinds, times, angles) is the same
  // for every player on a seed; only the aim depends on where the player is.
  const u1 = rand(s.rng), u2 = rand(s.rng), u3 = rand(s.rng), u4 = rand(s.rng), u5 = rand(s.rng);
  const kind = pickKind(u1, sec);
  const phi = u2 * TAU;
  const sx = SPAWN_R * fcos(phi), sy = SPAWN_R * fsin(phi);
  const speed = (SPEED[kind] * speedMul(sec)) / TICK_HZ;
  let tx: number, ty: number;
  if (kind === "satellite") {
    // Lazy flyby across the arena.
    const a = phi + PI + (u3 - 0.5) * 1.4;
    tx = ORBIT_R * 1.05 * fcos(a); ty = ORBIT_R * 1.05 * fsin(a);
  } else {
    const aimFrac = sec < 10 ? 0.45 : 0.62;
    let a: number;
    if (u4 < aimFrac) {
      // Aim where the mascot will be if it keeps going (lead), with jitter: flipping dodges it.
      const dx = sx - ORBIT_R * fcos(s.theta), dy = sy - ORBIT_R * fsin(s.theta);
      const travel = Math.sqrt(dx * dx + dy * dy) / speed + WARN_TICKS;
      a = s.theta + s.dir * OMEGA * travel * (0.75 + u3 * 0.35) + (u5 - 0.5) * 0.3;
    } else {
      a = phi + (u3 - 0.5) * 2.2;
    }
    tx = ORBIT_R * fcos(a); ty = ORBIT_R * fsin(a);
  }
  const dx = tx - sx, dy = ty - sy;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const vx = (dx / len) * speed, vy = (dy / len) * speed;
  s.debris.push({
    id: s.nextId++, kind, r: RADIUS[kind], x: sx, y: sy, bx: sx, by: sy, vx, vy,
    nx: -dy / len, ny: dx / len, amp: kind === "zigzag" ? 20 + u5 * 10 : 0, phase: u5 * TAU,
    warn: WARN_TICKS, age: 0, close: false, nearDone: false, spin: u3,
  });
  s.stats.seen++;
}

/** Advance one tick. `flip` = the player tapped on this tick. Returns events for the renderer. */
export function step(s: SimState, flip: boolean): SimEvent[] {
  const ev: SimEvent[] = [];
  if (!s.alive) return ev;
  if (flip) {
    s.dir = s.dir === 1 ? -1 : 1;
    s.stats.flips++;
  }
  const sec = s.tick / TICK_HZ;
  const ts = (s.slow > 0 ? 0.4 : 1) * (s.effect === "lowgrav" ? 0.72 : 1);

  // Mascot
  s.theta += s.dir * OMEGA * (s.rage > 0 ? 1.2 : 1) * (s.slow > 0 ? 0.4 : 1);
  if (s.theta > TAU) s.theta -= TAU;
  else if (s.theta < 0) s.theta += TAU;
  const mx = ORBIT_R * fcos(s.theta), my = ORBIT_R * fsin(s.theta);

  // Spawning runs on raw ticks so the pattern is identical for everyone on the seed.
  if (--s.spawnIn <= 0) {
    spawn(s, sec);
    s.spawnIn = spawnInterval(s, sec);
    if (s.rage > 0) s.spawnIn = Math.floor(s.spawnIn * 0.6);
  }

  // Debris
  const keep: Debris[] = [];
  for (const d of s.debris) {
    if (d.warn > 0) { d.warn--; keep.push(d); continue; }
    d.age += ts;
    d.bx += d.vx * ts; d.by += d.vy * ts;
    if (d.amp) {
      const o = d.amp * fsin(d.phase + d.age * 0.13);
      d.x = d.bx + d.nx * o; d.y = d.by + d.ny * o;
    } else { d.x = d.bx; d.y = d.by; }

    const rr = d.x * d.x + d.y * d.y;
    if (rr < (PLANET_R + d.r * 0.4) * (PLANET_R + d.r * 0.4)) {
      ev.push({ t: "impact", x: d.x, y: d.y, kind: d.kind }); s.stats.impacts++;
      continue;
    }
    if (d.age > 30 && rr > (SPAWN_R + 30) * (SPAWN_R + 30)) continue;

    const ex = d.x - mx, ey = d.y - my;
    const gap = Math.sqrt(ex * ex + ey * ey) - MASCOT_R - d.r;
    if (gap < 0) {
      if (s.rage > 0) {
        const pts = 60;
        s.bonus += pts; s.stats.smashed++;
        ev.push({ t: "smash", x: d.x, y: d.y, kind: d.kind, pts });
        continue;
      }
      s.alive = false; s.killer = d.kind;
      ev.push({ t: "death", kind: d.kind, x: mx, y: my });
      s.tick++;
      return ev;
    }
    if (gap < NEAR_GAP) {
      d.close = true;
      if (gap < s.stats.closest) s.stats.closest = gap;
    } else if (d.close && !d.nearDone) {
      d.nearDone = true;
      const pts = NEAR_PTS[d.kind];
      s.bonus += pts; s.stats.nearMisses++; s.stats.chain++;
      if (s.stats.chain > s.stats.bestChain) s.stats.bestChain = s.stats.chain;
      s.slow = SLOWMO_TICKS;
      ev.push({ t: "near", x: d.x, y: d.y, kind: d.kind, pts });
      if (s.rage === 0) {
        s.chaos += 25;
        if (s.chaos >= 100) {
          s.chaos = 0; s.rage = RAGE_TICKS; s.stats.rages++;
          ev.push({ t: "rage" });
        }
      }
      if (s.stats.nearMisses % 3 === 0 && !s.crate && !s.effect) {
        const a = s.theta + PI;
        s.crate = { x: ORBIT_R * fcos(a), y: ORBIT_R * fsin(a), wobble: 30, life: 420 };
        ev.push({ t: "crateSpawn", x: s.crate.x, y: s.crate.y });
      }
    }
    keep.push(d);
  }
  s.debris = keep;

  // Crate
  if (s.crate) {
    const c = s.crate;
    if (c.wobble > 0) c.wobble--;
    else {
      const ex = c.x - mx, ey = c.y - my;
      if (ex * ex + ey * ey < (MASCOT_R + 14) * (MASCOT_R + 14)) {
        const effect = EFFECTS[Math.floor(rand(s.rng2) * EFFECTS.length)];
        s.effect = effect; s.effectT = EFFECT_TICKS;
        s.bonus += 30; s.stats.crates++;
        ev.push({ t: "crate", effect, x: c.x, y: c.y });
        s.crate = null;
      }
    }
    if (s.crate && --s.crate.life <= 0) s.crate = null;
  }

  if (s.slow > 0) s.slow--;
  if (s.rage > 0 && --s.rage === 0) ev.push({ t: "rageEnd" });
  if (s.effectT > 0 && --s.effectT === 0) { s.effect = null; ev.push({ t: "effectEnd" }); }
  if (flip) s.stats.chain = 0; // chain = near-misses without panicking
  s.tick++;
  return ev;
}

/** Server-side (and test) replay. flips must be strictly increasing tick numbers. */
export function replay(seed: string, flips: readonly number[], ease: 0 | 1 = 0, maxTicks = MAX_TICKS) {
  const s = createSim(seed, ease);
  let i = 0;
  while (s.alive && s.tick < maxTicks) {
    const f = i < flips.length && flips[i] === s.tick;
    if (f) i++;
    step(s, f);
  }
  return { state: s, score: scoreOf(s), ticks: s.tick, consumed: i };
}
