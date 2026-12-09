import "server-only";
import { q } from "../db";
import { archetypeFor, rarityFor, type Archetype, type ArchChart, type Rarity } from "./archetype";
import { archChart, getProfile } from "./server";

export const REAL_DATA_MIN = 500;

/** Share of REAL users with the same rarity pattern, only once ≥500 full-chart profiles exist. */
export async function realRarityShare(rarity: Rarity): Promise<{ pct: number; n: number } | null> {
  const rows = await q<{ s: number; m: number; l: number | null }>(
    `select sun_sign_index s, moon_sign_index m, lagna_sign_index l from engagement_profiles
     where sun_sign_index is not null and nakshatra_index is not null and moon_sign_index is not null limit 200000`);
  if (rows.length < REAL_DATA_MIN) return null;
  const same = rows.filter((r) => rarityFor(r.s, r.m, r.l).rarity === rarity).length;
  return { pct: same / rows.length, n: rows.length };
}

export type Collected = Archetype & { source: "you" | "scan" };

/** The user's card collection: their own archetype + everyone in the checks they ran. */
export async function getCollection(anon: string): Promise<{ mine: Archetype | null; cards: Collected[] }> {
  const profile = await getProfile(anon);
  const ac = archChart(profile);
  const mine = ac ? archetypeFor(ac) : null;
  const cards = new Map<string, Collected>();
  if (mine) cards.set(mine.key, { ...mine, source: "you" });
  try {
    const scans = await q<{ result: { a: ArchChart; b: ArchChart } }>(`select result from scans where anon_id=$1 order by created_at desc limit 60`, [anon]);
    for (const s of scans) for (const c of [s.result.a, s.result.b]) {
      try { const a = archetypeFor(c); if (!cards.has(a.key)) cards.set(a.key, { ...a, source: "scan" }); } catch {}
    }
  } catch {}
  return { mine, cards: [...cards.values()] };
}
