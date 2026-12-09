import "server-only";
import type { PoolClient } from "pg";
import { pool, q } from "../db";
import { addDays, todayIST } from "./time";

/**
 * KARMA COINS (PRD 6). Append-only ledger `karma_ledger`, unique `idempotency_key`.
 * Value: 100 coins = ₹10 (1 coin = 10 paise). Redemption (max ₹20 = 200 coins per order) is
 * applied by the growth agent at checkout via spendCoins().
 *
 * EARN CAPS (coins per user per IST day, enforced here, not by callers):
 *   checkin        5   (1 per day)
 *   quest         10   (one scored Kalesh Quest per day)
 *   share          6   (3 per shared card, 2 cards/day)
 *   streak_bonus  50   (3-day 10, 7-day 25, 30-day 50; once per streak run)
 *   referral_buy  50   (growth agent: friend actually PAID; revenue-backed)
 *   other         10   (any unlisted reason)
 *   spend_refund  uncapped (giving back coins of a refunded/failed order)
 * WEEKLY CAP: 80 coins (₹8) over the last 7 IST days across every reason except
 *   referral_buy and spend_refund.
 *
 * BUDGET (reward cost ≤ 10% of revenue): coins cost money only when redeemed on a paid order.
 * A maxed-out daily player earns ≤ ₹8/week; most earners never buy, so the aggregate cost is far
 * below the ceiling. Per heavy buyer it can exceed 10%, so watch `coinBudget()` (redeemed ₹ /
 * paid revenue, last 30 days) and lower WEEKLY_CAP if it goes above 0.10.
 */
export const COIN_PAISE = 10;
export const CAPS: Record<string, number> = {
  checkin: 5, quest: 10, share: 6, streak_bonus: 50, referral_buy: 50, other: 10,
};
export const WEEKLY_CAP = 80;
const UNCAPPED = new Set(["spend_refund"]);
const OUTSIDE_WEEKLY = new Set(["referral_buy", "spend_refund"]);

const capKey = (reason: string) => (reason in CAPS ? reason : "other");

async function lockedTx<T>(anon: string, fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  try {
    await c.query("begin");
    await c.query("select pg_advisory_xact_lock(hashtext('karma:' || $1))", [anon]);
    const r = await fn(c);
    await c.query("commit");
    return r;
  } catch (e) {
    await c.query("rollback").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

const validAmount = (n: number) => Number.isInteger(n) && n > 0 && n <= 100_000;
const validKey = (k: string) => typeof k === "string" && k.length > 0 && k.length <= 200;

export async function getCoinBalance(anon: string): Promise<number> {
  const r = await q<{ b: string | null }>(`select sum(delta) b from karma_ledger where anon_id=$1`, [anon]);
  return Number(r[0]?.b ?? 0);
}

/** Returns true if coins were spent now OR were already spent under this idempotency key.
 *  False if the balance is too low (nothing is written). */
export async function spendCoins(anon: string, coins: number, reason: string, idempotencyKey: string): Promise<boolean> {
  if (!anon || !validAmount(coins) || !validKey(idempotencyKey)) return false;
  return lockedTx(anon, async (c) => {
    const prev = await c.query(`select anon_id, delta from karma_ledger where idempotency_key=$1`, [idempotencyKey]);
    if (prev.rows[0]) return prev.rows[0].anon_id === anon && prev.rows[0].delta === -coins;
    const bal = Number((await c.query(`select coalesce(sum(delta),0) b from karma_ledger where anon_id=$1`, [anon])).rows[0].b);
    if (bal < coins) return false;
    await c.query(
      `insert into karma_ledger(anon_id, delta, reason, idempotency_key, day_ist) values ($1,$2,$3,$4,$5)`,
      [anon, -coins, reason.slice(0, 60), idempotencyKey, todayIST()],
    );
    return true;
  });
}

/** Earn coins, clamped to the remaining daily/weekly cap. Returns true if anything was credited
 *  by THIS call; false on a duplicate idempotency key or when the cap is already used up. */
export async function earnCoins(anon: string, coins: number, reason: string, idempotencyKey: string): Promise<boolean> {
  return (await earnCoinsDetailed(anon, coins, reason, idempotencyKey)) > 0;
}

/** Same as earnCoins but returns how many coins were actually credited (0 if none). */
export async function earnCoinsDetailed(anon: string, coins: number, reason: string, idempotencyKey: string): Promise<number> {
  if (!anon || !validAmount(coins) || !validKey(idempotencyKey)) return 0;
  const day = todayIST();
  return lockedTx(anon, async (c) => {
    const dup = await c.query(`select 1 from karma_ledger where idempotency_key=$1`, [idempotencyKey]);
    if (dup.rowCount) return 0;
    let amount = coins;
    if (!UNCAPPED.has(reason)) {
      const ck = capKey(reason);
      const reasons = ck === "other" ? null : [reason];
      const today = Number((await c.query(
        reasons
          ? `select coalesce(sum(delta),0) s from karma_ledger where anon_id=$1 and day_ist=$2 and delta>0 and reason = any($3)`
          : `select coalesce(sum(delta),0) s from karma_ledger where anon_id=$1 and day_ist=$2 and delta>0 and not (reason = any($3))`,
        [anon, day, reasons ?? [...Object.keys(CAPS), ...UNCAPPED]],
      )).rows[0].s);
      amount = Math.min(amount, CAPS[ck] - today);
      if (!OUTSIDE_WEEKLY.has(reason)) {
        const week = Number((await c.query(
          `select coalesce(sum(delta),0) s from karma_ledger where anon_id=$1 and day_ist > $2 and delta>0 and not (reason = any($3))`,
          [anon, addDays(day, -7), [...OUTSIDE_WEEKLY]],
        )).rows[0].s);
        amount = Math.min(amount, WEEKLY_CAP - week);
      }
    }
    if (amount <= 0) return 0;
    await c.query(
      `insert into karma_ledger(anon_id, delta, reason, idempotency_key, day_ist) values ($1,$2,$3,$4,$5)`,
      [anon, amount, reason.slice(0, 60), idempotencyKey, day],
    );
    return amount;
  });
}

/** Budget check: rupee value of coins spent vs paid revenue over the last 30 days. Keep ≤ 0.10. */
export async function coinBudget() {
  const r = await q<{ spent: string; revenue: string }>(
    `select (select coalesce(-sum(delta),0) from karma_ledger where delta<0 and created_at > now()-interval '30 days') spent,
            (select coalesce(sum(amount_paise),0) from orders where status='paid' and paid_at > now()-interval '30 days') revenue`,
  );
  const spentPaise = Number(r[0].spent) * COIN_PAISE, revenuePaise = Number(r[0].revenue);
  return { spentPaise, revenuePaise, share: revenuePaise ? spentPaise / revenuePaise : 0 };
}
