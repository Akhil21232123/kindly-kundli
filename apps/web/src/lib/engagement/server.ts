import "server-only";
import { q } from "../db";
import type { ArchChart } from "./archetype";
import { SIGNS } from "./archetype";
import type { DayReport } from "./day";
import type { Transits } from "./forecast";
import type { QuestChart } from "./quest";
import { isDay } from "./time";

const BASE = (process.env.ASTRO_SERVICE_URL?.trim() || (process.env.VERCEL ? "https://kindly-kundli-production.up.railway.app" : "http://127.0.0.1:8000"));
const SECRET = process.env.ASTRO_SERVICE_SECRET ?? "dev-secret";

async function astroCall<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(BASE + path, {
    ...init, cache: "no-store",
    headers: { "content-type": "application/json", "x-service-secret": SECRET },
  });
  if (!res.ok) throw new Error(`astro ${path} ${res.status}`);
  return res.json() as Promise<T>;
}

const g = globalThis as unknown as { __panchangTried?: Map<string, number> };

/** Sidereal transits for an IST calendar day (06:00 IST) + panchang (engine v5). Cached in daily_transits. */
export async function getTransits(day: string): Promise<Transits> {
  if (!isDay(day)) throw new Error("bad day");
  const hit = await q<{ data: Transits }>(`select data from daily_transits where day=$1`, [day]);
  if (hit[0]?.data.panchang) return hit[0].data;
  if (hit[0]) {
    // cached before engine v5 (no panchang): refresh once, keep the old row if the engine is still the old one
    const tried = (g.__panchangTried ??= new Map<string, number>());
    if (Date.now() - (tried.get(day) ?? 0) < 10 * 60_000) return hit[0].data;
    tried.set(day, Date.now());
    const fresh = await astroCall<Transits>(`/engage/transits?date=${day}`).catch(() => null);
    if (!fresh?.panchang) return hit[0].data;
    await q(`update daily_transits set data = $2::jsonb || jsonb_build_object('ai', coalesce(data->'ai', '{}'::jsonb)) where day=$1`, [day, fresh]);
    return fresh;
  }
  const data = await astroCall<Transits>(`/engage/transits?date=${day}`);
  await q(`insert into daily_transits(day, data) values ($1,$2) on conflict (day) do nothing`, [day, data]);
  return data;
}

const dayMem = ((globalThis as unknown as { __dayMem?: Map<string, DayReport> }).__dayMem ??= new Map());

/**
 * The engine's complete day (panchang, muhurta windows, choghadiya, people, and Chandra / Tara Bala when a rashi is
 * given) for a city (GeoNames id; null = New Delhi). Pure maths per key, so it is memoised in memory for the day.
 */
export async function getDay(day: string, placeId: number | null, moon: number | null, nak: number | null): Promise<DayReport> {
  if (!isDay(day)) throw new Error("bad day");
  const key = `${day}:${placeId ?? "d"}:${moon ?? "x"}:${nak ?? "x"}`;
  const hit = dayMem.get(key);
  if (hit) return hit;
  const sp = new URLSearchParams({ date: day });
  if (placeId != null) sp.set("place_id", String(placeId));
  if (moon != null) sp.set("moon", String(moon));
  if (moon != null && nak != null) sp.set("nak", String(nak));
  const d = await astroCall<DayReport>(`/engage/day?${sp}`, { signal: AbortSignal.timeout(6000) });
  if (dayMem.size > 3000) dayMem.clear();
  dayMem.set(key, d);
  return d;
}

/** Compute a chart from birth details WITHOUT storing them (only computed indexes are kept). */
export async function chartFromBirth(p: { birth_date: string; birth_time: string | null; place_id: number }) {
  return astroCall<ArchChart & { moon: { rashi: string; nakshatra: string } }>("/chart", { method: "POST", body: JSON.stringify(p) });
}

export type Profile = {
  anon_id: string; moon_sign_index: number | null; nakshatra_index: number | null; sun_sign_index: number | null;
  lagna_sign_index: number | null; source: "pick" | "birth" | "scan"; nickname: string | null;
};

export async function getProfile(anon: string, deriveFromScan = true): Promise<Profile | null> {
  const r = await q<Profile>(`select * from engagement_profiles where anon_id=$1`, [anon]);
  if (r[0] || !deriveFromScan) return r[0] ?? null;
  // Most recent scan the user made: their own side (challenge scans put the creator on side b).
  const s = await q<{ result: { a: ArchChart; b: ArchChart }; side: string | null }>(
    `select result, to_jsonb(scans)->>'owner_side' side from scans where anon_id=$1 order by created_at desc limit 1`, [anon]);
  if (!s[0]) {
    // No match yet: use the Moon from the person's own Cosmic ID (their birth sky), if they made one
    const c = await q<{ chart: ArchChart }>(`select chart from cosmic_ids where anon_id=$1 and from_id is null order by created_at desc limit 1`, [anon]);
    return c[0]?.chart?.moon ? saveChartProfile(anon, c[0].chart, "scan") : null;
  }
  const me = s[0].side === "b" ? s[0].result.b : s[0].result.a;
  return saveChartProfile(anon, me, "scan");
}

export async function saveChartProfile(anon: string, c: ArchChart, source: "birth" | "scan") {
  const sun = SIGNS.indexOf(c.sun_sign_vedic);
  const r = await q<Profile>(
    `insert into engagement_profiles(anon_id, moon_sign_index, nakshatra_index, sun_sign_index, lagna_sign_index, source)
     values ($1,$2,$3,$4,$5,$6)
     on conflict (anon_id) do update set moon_sign_index=$2, nakshatra_index=$3, sun_sign_index=$4, lagna_sign_index=$5, source=$6, updated_at=now()
     returning *`,
    [anon, c.moon.sign_index, c.moon.nakshatra_index, sun < 0 ? null : sun, c.lagna?.sign_index ?? null, source],
  );
  return r[0];
}

export async function savePickedRashi(anon: string, moon: number) {
  const r = await q<Profile>(
    `insert into engagement_profiles(anon_id, moon_sign_index, source) values ($1,$2,'pick')
     on conflict (anon_id) do update set moon_sign_index=$2, nakshatra_index=null, sun_sign_index=null, lagna_sign_index=null, source='pick', updated_at=now()
     returning *`, [anon, moon]);
  return r[0];
}

export const questChart = (p: Profile | null): QuestChart =>
  p && p.moon_sign_index !== null ? { moon: p.moon_sign_index, sun: p.sun_sign_index, lagna: p.lagna_sign_index } : null;

export const archChart = (p: Profile | null): ArchChart | null =>
  p && p.moon_sign_index !== null && p.nakshatra_index !== null && p.sun_sign_index !== null
    ? { sun_sign_vedic: SIGNS[p.sun_sign_index], moon: { sign_index: p.moon_sign_index, nakshatra_index: p.nakshatra_index }, lagna: p.lagna_sign_index === null ? null : { sign_index: p.lagna_sign_index } }
    : null;
