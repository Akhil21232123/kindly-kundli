import "server-only";
import { cacheLife } from "next/cache";
import { q } from "@/lib/db";

/** Real social proof only (CLAUDE.md rule 5): skies computed so far, from the DB; null below SKIES_MIN or on error. */
export const SKIES_MIN = 1000;

export async function skiesComputed(): Promise<number | null> {
  "use cache";
  try {
    const r = await q<{ n: number }>(`select count(*)::int as n from cosmic_ids`);
    cacheLife("hours");
    const n = r[0]?.n ?? 0;
    return n >= SKIES_MIN ? Math.floor(n / 100) * 100 : null;
  } catch {
    cacheLife("seconds");
    return null;
  }
}
