import "server-only";
import { q } from "../db";
import { obitById } from "./obituaries";

export type PublicRun = {
  id: string; score: number; seconds: number; mode: string; day: string; ranked: boolean; createdAt: string;
  name: string; sign: number | null; obit: ReturnType<typeof obitById>; fresh: boolean;
};

/** Public view of a run: no anon id, no inputs. Hidden players show as anonymous. */
export async function getPublicRun(id: string): Promise<PublicRun | null> {
  if (!/^[A-Za-z0-9]{4,16}$/.test(id)) return null;
  const [r] = await q<{ id: string; score: number; ticks: number; mode: string; day: string; ranked: boolean; created_at: Date; obit_id: number; sign: number | null; display_name: string | null; hidden: boolean | null; fresh: boolean }>(
    `select r.id, r.score, r.ticks, r.mode, r.day::text as day, r.ranked, r.created_at, r.obit_id, r.sign, p.display_name, p.hidden,
            r.created_at > now() - interval '24 hours' fresh
       from orbit_runs r left join orbit_players p on p.anon_id = r.anon_id where r.id = $1`, [id]);
  if (!r) return null;
  return {
    id: r.id, score: r.score, seconds: r.ticks / 60, mode: r.mode, day: r.day, ranked: r.ranked,
    createdAt: r.created_at.toISOString(), name: r.display_name && !r.hidden ? r.display_name : "A doomed player",
    sign: r.sign, obit: obitById(r.obit_id), fresh: r.fresh,
  };
}
