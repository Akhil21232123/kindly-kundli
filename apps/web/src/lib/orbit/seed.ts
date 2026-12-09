/**
 * Seeds. Server-side only in practice (uses the secret), but deliberately free of "server-only"
 * so sim.test.ts can import it under plain Node.
 *
 *   daily:    d<YYYYMMDD>-<hmac10>   one per IST date, same for everyone
 *   practice: p-<nonce10>-<hmac10>   minted by the server, unranked
 */
import crypto from "node:crypto";

const IST_MS = 5.5 * 3600 * 1000;
export const GRACE_MS = 15 * 60 * 1000; // a run that started before midnight may finish after it

// Prefer ORBIT_SEED_SECRET. Otherwise derive from DATABASE_URL (server-only, never sent to clients) so the
// daily seed stays unguessable in production even when no extra secret was configured.
export const orbitSecret = () =>
  process.env.ORBIT_SEED_SECRET ||
  (process.env.DATABASE_URL && process.env.NODE_ENV === "production"
    ? crypto.createHash("sha256").update("orbit-seed:" + process.env.DATABASE_URL).digest("hex")
    : "dev-orbit");
const sig = (secret: string, data: string) => crypto.createHmac("sha256", secret).update(data).digest("hex").slice(0, 10);

export const istDay = (now = Date.now()) => new Date(now + IST_MS).toISOString().slice(0, 10);

export function dailySeed(day: string, secret = orbitSecret()) {
  return `d${day.replace(/-/g, "")}-${sig(secret, "orbit-daily:" + day)}`;
}

export function practiceSeed(secret = orbitSecret()) {
  const abc = "23456789abcdefghjkmnpqrstuvwxyz";
  const nonce = Array.from(crypto.randomBytes(10), (b) => abc[b % abc.length]).join("");
  return `p-${nonce}-${sig(secret, "orbit-practice:" + nonce)}`;
}

export type SeedInfo = { kind: "daily"; day: string } | { kind: "practice" };

/** Parses and authenticates a seed. Returns null if it was not minted with our secret. */
export function parseSeed(seed: unknown, secret = orbitSecret()): SeedInfo | null {
  if (typeof seed !== "string" || seed.length > 40) return null;
  let m = /^d(\d{4})(\d{2})(\d{2})-([0-9a-f]{10})$/.exec(seed);
  if (m) {
    const day = `${m[1]}-${m[2]}-${m[3]}`;
    return dailySeed(day, secret) === seed ? { kind: "daily", day } : null;
  }
  m = /^p-([2-9a-z]{10})-([0-9a-f]{10})$/.exec(seed);
  if (m) return sig(secret, "orbit-practice:" + m[1]) === m[2] ? { kind: "practice" } : null;
  return null;
}

/** Is this daily seed playable for ranking right now (today, or yesterday within the grace window)? */
export function dailyIsCurrent(day: string, now = Date.now()) {
  return day === istDay(now) || day === istDay(now - GRACE_MS);
}

/** Start tokens prove when a run began (wall clock), so a run can't be submitted faster than it was played. */
export function startToken(seed: string, now = Date.now(), secret = orbitSecret()) {
  return `${now}.${sig(secret, `orbit-start:${seed}:${now}`)}`;
}
export function readStartToken(token: unknown, seed: string, secret = orbitSecret()): number | null {
  if (typeof token !== "string") return null;
  const m = /^(\d{13})\.([0-9a-f]{10})$/.exec(token);
  if (!m) return null;
  return sig(secret, `orbit-start:${seed}:${m[1]}`) === m[2] ? Number(m[1]) : null;
}
