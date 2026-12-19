import "server-only";
import { q } from "../db";
import { engine, getCosmicId, type CosmicRow } from "../cosmic";
import { shortId } from "../server";
import { bundleCovers } from "../pair";
import { composeYear, type Answers, type EngineYear, type YearFree, type YearFull } from "./compose";
import { freshAreas, freshFree, freshMonths, lockedFor, openFor, type MonthText, type YearCopy } from "../writer/year";
import { AREA_ORDER } from "./areas";
import { FORECAST_YEAR } from "./when";

export const YEAR = FORECAST_YEAR;
export type YearRow = { id: string; cosmic_id: string; anon_id: string; year: number; answers: Answers; data: EngineYear; paid: boolean; created_at: string; copy?: YearCopy | null };

/** One reading per Cosmic ID per year; answering again updates the answers (the maths is the same). */
export async function upsertYear(c: CosmicRow, answers: Answers, anon: string): Promise<YearRow> {
  const existing = (await q<YearRow>(`select * from years where cosmic_id=$1 and year=$2`, [c.id, YEAR]))[0];
  if (existing) {
    // no questionnaire any more (owner, 19 Dec): an existing year is simply reopened, written copy kept (never pay the AI twice)
    return withAreas(existing);
  }
  if (!("birth_date" in c.input)) throw new Error("inputs purged");
  const { year } = await engine<{ year: EngineYear }>("/v2/year", { person: { birth_date: c.input.birth_date, birth_time: c.input.birth_time, place_id: c.input.place_id }, year: YEAR }, 8000);
  const paid = await bundleCovers(c.id);
  return (await q<YearRow>(
    // two taps at once (or a retry) land on the same row instead of failing on unique (cosmic_id, year)
    `insert into years(id, cosmic_id, anon_id, year, answers, data, paid) values ($1,$2,$3,$4,$5,$6,$7)
     on conflict (cosmic_id, year) do update set cosmic_id = excluded.cosmic_id returning *`,
    [shortId(8), c.id, anon, YEAR, answers, year, paid]))[0];
}

export async function getYear(id: string): Promise<YearRow | null> {
  return (await q<YearRow>(`select * from years where id=$1`, [id]))[0] ?? null;
}

/**
 * Rows made before engine v6 have no life areas: recompute the year once (same maths, more facts) while the birth
 * inputs still exist. If the engine answering is older (no `areas`), stop asking for ten minutes.
 */
const g = globalThis as unknown as { __yearNoAreasUntil?: number };
export async function withAreas(row: YearRow): Promise<YearRow> {
  if (row.data.areas || (g.__yearNoAreasUntil ?? 0) > Date.now()) return row;
  const c = await getCosmicId(row.cosmic_id);
  if (!c || !("birth_date" in c.input)) return row;
  try {
    const { year } = await engine<{ year: EngineYear }>("/v2/year", { person: { birth_date: c.input.birth_date, birth_time: c.input.birth_time, place_id: c.input.place_id }, year: row.year }, 8000);
    if (!year.areas) { g.__yearNoAreasUntil = Date.now() + 600_000; return row; }
    const months = row.copy?.months && freshMonths(row.copy) ? row.copy.months : undefined; // month words stay valid
    const copy = months ? { months } : null;
    return (await q<YearRow>(`update years set data=$2, copy=$3 where id=$1 returning *`, [row.id, year, copy]))[0] ?? row;
  } catch (e) {
    console.error("year areas upgrade", e);
    return row;
  }
}

export type YearView = { id: string; cosmicId: string; nick: string; owner: boolean; paid: boolean; content: YearFree | YearFull };
/** Paid detail (all 12 months) only when unlocked. Public viewers see the free view. */
export function yearView(row: YearRow, nick: string, viewerAnon: string | null): YearView {
  const owner = !!viewerAnon && viewerAnon === row.anon_id;
  const content = composeYear(row.data, row.answers, row.paid && owner); // the 12 months are the buyer's only (QA v4 S2)
  // The AI's words from the same facts fill the text slots; without them the page shows the fact lines (compose.ts)
  const ai = row.copy;
  const open = openFor(row.data, row.answers), locked = lockedFor(row.data, row.answers);
  const freeOk = freshFree(ai, open, locked);
  if (freeOk) {
    const f = ai!.free!;
    content.ai = true;
    content.headline = f.headline;
    content.best = { ...content.best, line: f.best };
    content.toughest = { ...content.toughest, line: f.toughest };
    content.themes = content.themes.map((t) => ({ ...t, line: f.themes[t.graha] ?? null }));
  }
  // area words: the paid reading for all nine when bought, else the free reading of the two open ones
  const keys = AREA_ORDER.filter((k) => row.data.areas?.some((x) => x.key === k));
  const paidAreas = "months" in content && freshAreas(ai, keys, !!row.data.travel) ? ai! : null;
  const words = paidAreas?.areas ?? (freeOk ? ai!.free!.areas : undefined);
  // locked cards: the AI's teaser sentence (written from the same single hook fact) replaces the computed one
  const hooks = freeOk ? ai!.free!.hooks : undefined;
  if (content.areas && hooks) content.areas = content.areas.map((c) => (!c.open && c.hook && hooks[c.key] ? { ...c, hook: hooks[c.key] } : c));
  if (content.areas && words) {
    content.areas = content.areas.map((c) => (c.open && words[c.key] ? { ...c, possible: words[c.key].possible, succeed: words[c.key].succeed, ai: true,
      ...(c.travel && paidAreas?.travel ? { travel: { ...c.travel, line: paidAreas.travel } } : {}) } : c));
    if ("months" in content) content.areasAi = !!paidAreas;
  }
  if (freshMonths(ai) && "months" in content) {
    const ms = ai!.months as MonthText[];
    content.monthsAi = true;
    content.months = content.months.map((m, i) => ({ ...m, line: ms[i].happening, do: ms[i].do, avoid: ms[i].avoid }));
  }
  // Exact dasha boundaries + the nakshatra pin the birth Moon to minutes: only the owner sees the dates.
  if (!owner) content.dasha = content.dasha.map((d) => ({ ...d, from: "", to: "" }));
  return { id: row.id, cosmicId: row.cosmic_id, nick, owner, paid: row.paid, content };
}

/**
 * Refund re-lock (QA v4 S4): after a refund, a year ahead stays open only if something paid still covers it: a paid
 * year_full / year_daily order for that row, or a check with an unlocked bundle that includes this person. Idempotent.
 */
export async function relockYears(targetId: string | null, checkId: string | null): Promise<void> {
  await q(
    `update years y set paid = false
      where y.paid and (y.id = $1 or y.cosmic_id in (select unnest(array[a_cosmic_id, b_cosmic_id]) from scans where id = $2))
        and not exists (select 1 from orders o where o.status = 'paid' and o.product in ('year_full','year_daily') and o.target_id = y.id)
        and not exists (select 1 from scans s where s.unlocked_tier = 'bundle' and (s.a_cosmic_id = y.cosmic_id or s.b_cosmic_id = y.cosmic_id))`,
    [targetId, checkId]);
}
