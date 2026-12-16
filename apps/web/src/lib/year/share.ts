import "server-only";
/**
 * Free 2027 share card facts (story card + link preview): the nickname, the year's word, the best month and the life
 * areas with their strength words, strongest first. Exactly what the free public 2027 view shows: no birth date,
 * time, city, degrees or dasha dates, no paid month text.
 */
import { getCosmicId } from "../cosmic";
import { ID_RE } from "../features/input";
import { getYear, yearView } from "./server";

const RANK: Record<string, number> = { strong: 4, good: 3, mixed: 2, quiet: 1, demanding: 0 };

export type YearShare = { nick: string; word: string; best: string; areas: { title: string; word: string; peaks: string[] }[] };

export async function yearShare(id: string): Promise<YearShare | null> {
  if (!ID_RE.test(id)) return null;
  const row = await getYear(id);
  if (!row) return null;
  const c = await getCosmicId(row.cosmic_id);
  const v = yearView(row, c?.nick ?? "", null); // the public (non-owner) view
  const areas = (v.content.areas ?? []).slice().sort((a, b) => (RANK[b.strength] ?? 0) - (RANK[a.strength] ?? 0))
    .map((a) => ({ title: a.title, word: a.word, peaks: a.peaks.slice(0, 2) }));
  return { nick: v.nick, word: v.content.word, best: v.content.best.name, areas };
}
