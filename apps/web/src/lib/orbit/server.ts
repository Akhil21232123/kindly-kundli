import "server-only";
import { q } from "../db";
import { addDays, weekStartIST } from "../engagement/time";
import {
  COSMETICS, TITLES, missionsFor, signIndex, type DayAgg, type Lifetime,
} from "./content";
import { istDay } from "./seed";
import { TICK_HZ } from "./sim";

export type Player = {
  anon_id: string; display_name: string | null; sign: number | null; hidden: boolean; banned: boolean;
  equipped: Record<string, string>; freeze_tokens: number; freeze_week: string | null;
};

const dstr = (d: unknown) => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d ?? "").slice(0, 10));

/** Fetch (or create) the player and grant the free weekly Streak Freeze (cap 3). */
export async function getPlayer(anon: string): Promise<Player> {
  const week = weekStartIST(istDay());
  await q(
    `insert into orbit_players (anon_id, freeze_week) values ($1, $2::date) on conflict (anon_id) do nothing`,
    [anon, week],
  );
  const rows = await q<Player>(
    `update orbit_players set freeze_tokens = least(3, freeze_tokens + 1), freeze_week = $2::date
       where anon_id = $1 and (freeze_week is null or freeze_week < $2::date)
     returning *`,
    [anon, week],
  );
  const p = rows[0] ?? (await q<Player>(`select * from orbit_players where anon_id = $1`, [anon]))[0];
  if (p.sign == null) {
    // Default the cosmetic sign from the user's latest compatibility scan, if any.
    const s = await q<{ sun: string | null }>(
      `select result->'a'->>'sun_sign_western' sun from scans where anon_id = $1 order by created_at desc limit 1`, [anon],
    ).catch(() => []);
    const idx = signIndex(s[0]?.sun);
    if (idx != null) { await q(`update orbit_players set sign = $2 where anon_id = $1 and sign is null`, [anon, idx]); p.sign = idx; }
  }
  return { ...p, freeze_week: p.freeze_week ? dstr(p.freeze_week) : null };
}

/** Marks today as played. If exactly yesterday was missed and a freeze is held, it covers the gap. */
export async function markDay(anon: string, today = istDay()) {
  const had = await q(`select 1 from orbit_days where anon_id=$1 and day=$2`, [anon, today]);
  if (had.length) return { usedFreeze: false };
  let usedFreeze = false;
  const y = addDays(today, -1), yy = addDays(today, -2);
  const prev = await q<{ day: string }>(`select day::text as day from orbit_days where anon_id=$1 and day in ($2::date,$3::date)`, [anon, y, yy]);
  const days = prev.map((r) => dstr(r.day));
  if (!days.includes(y) && days.includes(yy)) {
    const took = await q(`update orbit_players set freeze_tokens = freeze_tokens - 1 where anon_id=$1 and freeze_tokens > 0 returning 1`, [anon]);
    if (took.length) {
      await q(`insert into orbit_days (anon_id, day, frozen) values ($1,$2,true) on conflict do nothing`, [anon, y]);
      usedFreeze = true;
    }
  }
  await q(`insert into orbit_days (anon_id, day) values ($1,$2) on conflict do nothing`, [anon, today]);
  return { usedFreeze };
}

export async function getStreak(anon: string, today = istDay()) {
  const rows = await q<{ day: string }>(`select day::text as day from orbit_days where anon_id=$1 and day > $2::date order by day desc`, [anon, addDays(today, -400)]);
  const set = new Set(rows.map((r) => dstr(r.day)));
  let d = set.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (set.has(d)) { n++; d = addDays(d, -1); }
  return { streak: n, playedToday: set.has(today) };
}

export async function lifetime(anon: string): Promise<Lifetime> {
  const [a] = await q<Record<string, string | null>>(
    `select count(*) runs,
            count(*) filter (where mode='daily') daily_runs,
            coalesce(max(score),0) max_score, coalesce(max(ticks),0) max_ticks,
            coalesce(max((stats->>'nearMisses')::int),0) max_near,
            coalesce(sum((stats->>'rages')::int),0) rages,
            coalesce(sum((stats->>'smashed')::int),0) smashed,
            count(*) filter (where killer='chai') chai
       from orbit_runs where anon_id=$1`, [anon]);
  const [c] = await q<{ n: string }>(`select count(*) n from orbit_codex where anon_id=$1`, [anon]);
  const { streak } = await getStreak(anon);
  return {
    runs: Number(a.runs), dailyRuns: Number(a.daily_runs), maxScore: Number(a.max_score),
    maxSeconds: Number(a.max_ticks) / TICK_HZ, maxNearRun: Number(a.max_near), totalRages: Number(a.rages),
    totalSmashed: Number(a.smashed), codex: Number(c.n), streak, chaiDeaths: Number(a.chai),
  };
}

/** Grants every rule-based cosmetic/title now earned. Returns the newly unlocked ids. */
export async function grantUnlocks(anon: string, life: Lifetime): Promise<string[]> {
  const earned = [...COSMETICS.filter((c) => c.rule?.(life)).map((c) => c.id), ...TITLES.filter((t) => t.rule(life)).map((t) => t.id)];
  if (!earned.length) return [];
  const rows = await q<{ item: string }>(
    `insert into orbit_unlocks (anon_id, item) select $1, unnest($2::text[]) on conflict do nothing returning item`, [anon, earned],
  );
  return rows.map((r) => r.item);
}

export async function unlocks(anon: string) {
  const rows = await q<{ item: string }>(`select item from orbit_unlocks where anon_id=$1`, [anon]);
  return rows.map((r) => r.item);
}

export async function dayAgg(anon: string, day = istDay()): Promise<DayAgg> {
  const [a] = await q<Record<string, string>>(
    `select count(*) runs, count(*) filter (where mode='daily') daily_runs,
            coalesce(max(ticks),0) max_ticks, coalesce(max(score),0) max_score,
            coalesce(sum((stats->>'nearMisses')::int),0) near, coalesce(sum((stats->>'smashed')::int),0) smashed,
            coalesce(sum((stats->>'crates')::int),0) crates, coalesce(sum((stats->>'rages')::int),0) rages,
            coalesce(sum((stats->>'flips')::int),0) flips
       from orbit_runs where anon_id=$1 and day=$2`, [anon, day]);
  return {
    runs: Number(a.runs), dailyRuns: Number(a.daily_runs), maxSeconds: Number(a.max_ticks) / TICK_HZ, maxScore: Number(a.max_score),
    near: Number(a.near), smashed: Number(a.smashed), crates: Number(a.crates), rages: Number(a.rages), flips: Number(a.flips),
  };
}

export async function missionState(anon: string, day = istDay()) {
  const agg = await dayAgg(anon, day);
  const list = missionsFor(day).map((m) => {
    const v = Math.min(m.target, m.value(agg));
    return { id: m.id, label: m.label, target: m.target, progress: v, done: v >= m.target };
  });
  const claim = await q<{ reward: unknown }>(`select reward from orbit_mission_claims where anon_id=$1 and day=$2`, [anon, day]);
  return { day, list, allDone: list.every((m) => m.done), claimed: claim[0]?.reward ?? null };
}

export async function personalBest(anon: string, exceptRun?: string) {
  const [r] = await q<{ best: number | null; daily: number | null }>(
    `select max(score) best, max(score) filter (where mode='daily' and day=$2) daily
       from orbit_runs where anon_id=$1 and id <> coalesce($3,'')`, [anon, istDay(), exceptRun ?? null]);
  return { best: r?.best ?? 0, daily: r?.daily ?? 0 };
}

// ---------- cosmic weather (cosmetic only; same for everyone) ----------
export type Weather = { id: string; title: string; effect: string };
const WEATHER: Record<string, Weather> = {
  Mercury: { id: "mercury", title: "Mercury Retrograde", effect: "Controls feel floaty (they're not, it's just the wobble animation)." },
  Venus: { id: "venus", title: "Venus Retrograde", effect: "Ex-energy in the sky. Everything looks a bit pink." },
  Mars: { id: "mars", title: "Mars Retrograde", effect: "Debris look angrier. Same speed, more attitude." },
  Jupiter: { id: "jupiter", title: "Jupiter Retrograde", effect: "Stars twinkle extra. Purely aesthetic luck." },
  Saturn: { id: "saturn", title: "Saturn Retrograde", effect: "Saturn's halo spins backwards. He's chilling, not chasing." },
};
const g = globalThis as unknown as { __orbitWeather?: { at: number; data: Weather[] } };
export async function cosmicWeather(): Promise<Weather[]> {
  if (g.__orbitWeather && Date.now() - g.__orbitWeather.at < 3600_000) return g.__orbitWeather.data;
  let data: Weather[] = [];
  try {
    const res = await fetch(((process.env.ASTRO_SERVICE_URL?.trim() || (process.env.VERCEL ? "https://kindly-kundli-production.up.railway.app" : "http://127.0.0.1:8000"))) + "/transits", {
      headers: { "x-service-secret": process.env.ASTRO_SERVICE_SECRET ?? "dev-secret" },
      cache: "no-store", signal: AbortSignal.timeout(2500),
    });
    if (res.ok) {
      const t = (await res.json()) as Record<string, { retrograde?: boolean }>;
      data = Object.keys(WEATHER).filter((p) => t[p]?.retrograde).map((p) => WEATHER[p]);
    }
  } catch { /* astro service down: clear skies, game still works */ }
  g.__orbitWeather = { at: Date.now(), data };
  return data;
}
