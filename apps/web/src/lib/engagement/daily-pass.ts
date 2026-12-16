import "server-only";
/**
 * Daily Kalesh paid access (migration 0016). A `daily_passes` row names whose day (subject) and the start day; the
 * PAID ORDER on it decides the range: daily_day = that day, daily_pass30 = DAILY_PASS_DAYS days from it. Reading
 * through orders.status = 'paid' means a refund ('refunded') revokes access with no extra bookkeeping.
 * The buyer is this device (anon cookie) or the signed-in account (orders.user_id is merged on sign-in).
 */
import { q } from "../db";
import { DAILY_PASS_DAYS } from "../pricing";
import { shortId } from "../server";
import { addDays } from "./time";

export type DailyKind = "day" | "pass30";
export const PRODUCT_OF: Record<DailyKind, "daily_day" | "daily_pass30"> = { day: "daily_day", pass30: "daily_pass30" };
export type Entitlement = { product: "daily_day" | "daily_pass30"; start: string; until: string };

export async function dailyEntitlement(anon: string | null, userId: string | null, subject: string, day: string): Promise<Entitlement | null> {
  if (!anon && !userId) return null;
  const r = await q<{ product: Entitlement["product"]; start: string }>(
    `select o.product, to_char(p.start_day, 'YYYY-MM-DD') as start
       from daily_passes p join orders o on o.target_id = p.id and o.status = 'paid' and o.product in ('daily_day','daily_pass30')
      where p.subject = $1 and (o.anon_id = $2 or (o.user_id is not null and o.user_id = $3))
        and $4::date between p.start_day and p.start_day + (case when o.product = 'daily_pass30' then $5::int - 1 else 0 end)
      order by (o.product = 'daily_pass30') desc, p.start_day desc limit 1`,
    [subject, anon, userId, day, DAILY_PASS_DAYS]);
  const e = r[0];
  return e ? { ...e, until: e.product === "daily_pass30" ? addDays(e.start, DAILY_PASS_DAYS - 1) : e.start } : null;
}

/** The row to pay for (reused while unpaid on the same day, so re-taps never create a pile of rows). */
export async function passRow(anon: string, userId: string | null, subject: string, kind: DailyKind, day: string): Promise<string> {
  const open = await q<{ id: string }>(
    `select id from daily_passes where anon_id=$1 and subject=$2 and kind=$3 and start_day=$4 and not paid order by created_at desc limit 1`,
    [anon, subject, kind, day]);
  if (open[0]) return open[0].id;
  const id = shortId(10);
  await q(`insert into daily_passes(id, kind, anon_id, user_id, subject, start_day) values ($1,$2,$3,$4,$5,$6)`, [id, kind, anon, userId, subject, day]);
  return id;
}
