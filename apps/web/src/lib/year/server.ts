import "server-only";
import { q } from "../db";
import { engine, type CosmicRow } from "../cosmic";
import { shortId } from "../server";
import { bundleCovers } from "../pair";
import { composeYear, type Answers, type EngineYear, type YearFree, type YearFull } from "./compose";

export const YEAR = 2027;
export type YearRow = { id: string; cosmic_id: string; anon_id: string; year: number; answers: Answers; data: EngineYear; paid: boolean; created_at: string };

/** One reading per Cosmic ID per year; answering again updates the answers (the maths is the same). */
export async function upsertYear(c: CosmicRow, answers: Answers, anon: string): Promise<YearRow> {
  const existing = (await q<YearRow>(`select * from years where cosmic_id=$1 and year=$2`, [c.id, YEAR]))[0];
  if (existing) {
    return (await q<YearRow>(`update years set answers=$2 where id=$1 returning *`, [existing.id, answers]))[0];
  }
  if (!("birth_date" in c.input)) throw new Error("inputs purged");
  const { year } = await engine<{ year: EngineYear }>("/v2/year", { person: { birth_date: c.input.birth_date, birth_time: c.input.birth_time, place_id: c.input.place_id }, year: YEAR }, 8000);
  const paid = await bundleCovers(c.id);
  return (await q<YearRow>(
    `insert into years(id, cosmic_id, anon_id, year, answers, data, paid) values ($1,$2,$3,$4,$5,$6,$7) returning *`,
    [shortId(8), c.id, anon, YEAR, answers, year, paid]))[0];
}

export async function getYear(id: string): Promise<YearRow | null> {
  return (await q<YearRow>(`select * from years where id=$1`, [id]))[0] ?? null;
}

export type YearView = { id: string; cosmicId: string; nick: string; owner: boolean; paid: boolean; content: YearFree | YearFull };
/** Paid detail (all 12 months) only when unlocked. Public viewers see the free view. */
export function yearView(row: YearRow, nick: string, viewerAnon: string | null): YearView {
  return {
    id: row.id, cosmicId: row.cosmic_id, nick, owner: viewerAnon === row.anon_id, paid: row.paid,
    content: composeYear(row.data, row.answers, row.id, row.paid),
  };
}
