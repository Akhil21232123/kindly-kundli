import "server-only";
import { q } from "../db";
import { engine, type CosmicRow } from "../cosmic";
import { shortId } from "../server";
import { bundleCovers } from "../pair";
import { composeYear, type Answers, type EngineYear, type YearFree, type YearFull } from "./compose";
import { freshFree, freshMonths, type YearCopy } from "../writer/year";

export const YEAR = 2027;
export type YearRow = { id: string; cosmic_id: string; anon_id: string; year: number; answers: Answers; data: EngineYear; paid: boolean; created_at: string; copy?: YearCopy | null };

/** One reading per Cosmic ID per year; answering again updates the answers (the maths is the same). */
export async function upsertYear(c: CosmicRow, answers: Answers, anon: string): Promise<YearRow> {
  const existing = (await q<YearRow>(`select * from years where cosmic_id=$1 and year=$2`, [c.id, YEAR]))[0];
  if (existing) {
    return (await q<YearRow>(`update years set answers=$2, copy=null where id=$1 returning *`, [existing.id, answers]))[0];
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
  const owner = !!viewerAnon && viewerAnon === row.anon_id;
  const content = composeYear(row.data, row.answers, row.paid && owner); // the 12 months are the buyer's only (QA v4 S2)
  // The AI's words from the same facts fill the text slots; without them the page shows the fact lines (compose.ts)
  const ai = row.copy;
  if (freshFree(ai)) {
    const f = ai!.free!;
    content.ai = true;
    content.headline = f.headline;
    content.best = { ...content.best, line: f.best };
    content.toughest = { ...content.toughest, line: f.toughest };
    content.themes = content.themes.map((t) => ({ ...t, line: f.themes[t.graha] ?? null }));
  }
  if (freshMonths(ai) && "months" in content) { content.monthsAi = true; content.months = content.months.map((m, i) => ({ ...m, line: ai!.months![i] })); }
  // Exact dasha boundaries + the nakshatra pin the birth Moon to minutes: only the owner sees the dates.
  if (!owner) content.dasha = content.dasha.map((d) => ({ ...d, from: "", to: "" }));
  return { id: row.id, cosmicId: row.cosmic_id, nick, owner, paid: row.paid, content };
}

/**
 * Refund re-lock (QA v4 S4): after a refund, a 2027 stays open only if something paid still covers it: a paid
 * year_full order for that row, or a check with an unlocked bundle that includes this person. Idempotent.
 */
export async function relockYears(targetId: string | null, checkId: string | null): Promise<void> {
  await q(
    `update years y set paid = false
      where y.paid and (y.id = $1 or y.cosmic_id in (select unnest(array[a_cosmic_id, b_cosmic_id]) from scans where id = $2))
        and not exists (select 1 from orders o where o.status = 'paid' and o.product = 'year_full' and o.target_id = y.id)
        and not exists (select 1 from scans s where s.unlocked_tier = 'bundle' and (s.a_cosmic_id = y.cosmic_id or s.b_cosmic_id = y.cosmic_id))`,
    [targetId, checkId]);
}
