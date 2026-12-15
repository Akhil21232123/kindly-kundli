import "server-only";
import { pool, q } from "./db";
import type { MatchV2 } from "./engine-types";
import { splitParts, TIERS, type TierId } from "./pricing";
import { ID_RE } from "./features/input";
import type { FreeCopy } from "./writer/validate";
import type { Relationship } from "./writer/fallback";

/** A check is a `scans` row created by POST /api/check (engine_version 2). */
export type CheckRow = {
  id: string; anon_id: string; user_id: string | null; mode: string; a_nick: string; b_nick: string; hide_names: boolean;
  result: MatchV2; engine_version: number; free_copy: FreeCopy | null; unlocked_tier: TierId | null; paid: boolean;
  squad_id: string | null; created_at: Date;
};

export const RELATIONSHIPS = ["partner", "crush", "ex", "bestie", "cofounder", "roommate"] as const;
/** scans.mode predates "bestie": stored as "friend" so the legacy /s/[id] copy keeps working. */
export const modeOf = (r: Relationship) => (r === "bestie" ? "friend" : r);
export const relOf = (mode: string): Relationship => (mode === "friend" ? "bestie" : (mode as Relationship));

const RANK: Record<TierId, number> = { single: 1, match: 2, squad: 3, bundle: 4 };
export const tierRank = (t: TierId | null | undefined) => (t ? RANK[t] : 0);
/** Report content for a tier: match, bundle and (legacy) squad all get the full match report. */
export const contentTier = (t: TierId): "single" | "match" => (t === "single" ? "single" : "match");
/** SQL array in rank order (keep in step with RANK). */
const ORDER_SQL = "array['single','match','squad','bundle']";
/** Tiers whose unlock opens the full match report (legacy `paid` flag). */
const FULL_SQL = "('match','squad','bundle')";

export async function getCheck(id: string): Promise<CheckRow | null> {
  if (!ID_RE.test(id)) return null;
  const rows = await q<CheckRow>(
    `select id, anon_id, user_id, mode, a_nick, b_nick, hide_names, result, engine_version, free_copy, unlocked_tier, paid, squad_id, created_at
       from scans where id=$1`, [id]);
  const r = rows[0];
  if (!r || r.engine_version < 2) return null; // legacy v1 scans live at /s/[id]
  return r;
}

/** Highest tier ever unlocked wins. `paid` (legacy full-report flag) for match/squad/bundle. Returns the new tier. */
export async function unlockCheck(checkId: string, tier: TierId) {
  const rows = await q<{ unlocked_tier: TierId }>(
    `update scans set
        unlocked_tier = case when coalesce(array_position(${ORDER_SQL}, unlocked_tier), 0)
                                 < array_position(${ORDER_SQL}, $2::text) then $2 else unlocked_tier end,
        paid = paid or $2 in ${FULL_SQL}
      where id=$1 returning unlocked_tier`,
    [checkId, tier],
  );
  return rows[0]?.unlocked_tier ?? null;
}

/**
 * Paise paid towards `tier` on a check: amount + discount of every PAID order of that tier (a full order covers the
 * list price; split parts add up). Split pay unlocks when this reaches the tier price.
 */
export async function coveredPaise(checkId: string, tier: TierId) {
  const rows = await q<{ n: number }>(
    `select coalesce(sum(amount_paise + discount_paise), 0)::int as n from orders where check_id=$1 and tier=$2 and status='paid'`,
    [checkId, tier]);
  return rows[0]?.n ?? 0;
}

/** The bundle promises both people's 2027, so it needs both Cosmic IDs (invite path). QA v4 S3. */
export async function bundleEligible(checkId: string): Promise<boolean> {
  const r = await q<{ ok: boolean }>(`select (a_cosmic_id is not null and b_cosmic_id is not null) as ok from scans where id=$1`, [checkId]);
  return !!r[0]?.ok;
}

/**
 * Bundle hook (₹69 = full match + both people's 2027): called after a bundle order unlocks the check. Marks both
 * people's 2027 (`years` rows linked through scans.a_cosmic_id / b_cosmic_id, migration 0011) as paid. Idempotent:
 * markPaid may run twice (webhook + client verify).
 */
export async function unlockBundleYears(checkId: string): Promise<void> {
  await q(`update years set paid = true where year = 2027 and paid = false and cosmic_id in (select unnest(array[a_cosmic_id, b_cosmic_id]) from scans where id = $1)`, [checkId]);
}

/**
 * Refund re-lock (refund.processed webhook): the check keeps only the highest tier whose PAID orders still cover its
 * price (split parts summed), or `match` if a pack credit was spent on it. Idempotent (recomputed from orders, so
 * replays and out-of-order events converge). Cached report rows are kept; GET /api/check/[id]/report answers 402
 * again until a tier is re-bought.
 */
export async function relockCheck(checkId: string) {
  const rows = await q<{ unlocked_tier: TierId | null }>(
    `with covered as (
        select o.tier, sum(o.amount_paise + o.discount_paise) as paise from orders o
         where o.check_id = $1 and o.status = 'paid' and o.tier is not null group by o.tier),
      ok as (
        select c.tier from covered c join unnest($2::text[], $3::int[]) as p(tier, price) on p.tier = c.tier where c.paise >= p.price
        union all select 'match' from credit_redemptions where check_id = $1)
     update scans s set
        unlocked_tier = (select tier from ok order by array_position(${ORDER_SQL}, tier) desc limit 1),
        paid = exists (select 1 from ok where tier in ${FULL_SQL})
      where s.id = $1 returning s.unlocked_tier`,
    [checkId, TIER_IDS, TIER_IDS.map((t) => TIERS[t].paise)],
  );
  return rows[0]?.unlocked_tier ?? null;
}
const TIER_IDS = Object.keys(TIERS) as TierId[];

/** Split-pay progress on a check (no score data): which parts are paid and what the next part costs. */
export async function splitState(checkId: string): Promise<{ paid: number[]; next: 1 | 2 | null; nextPaise: number | null }> {
  const rows = await q<{ split_part: number }>(
    `select split_part from orders where check_id=$1 and tier='match' and status='paid' and split_part is not null`, [checkId]);
  const paid = [...new Set(rows.map((r) => r.split_part))].sort();
  const next = paid.length === 0 || paid.length === 2 ? null : paid.includes(1) ? 2 : 1;
  return { paid, next, nextPaise: next ? splitParts(TIERS.match.paise)[next - 1] : null };
}

/** Unspent match credits (3-match pack, referral rewards) for this browser, once past their hold (available_at). */
export async function creditsLeft(anon: string | null): Promise<number> {
  if (!anon) return 0;
  const rows = await q<{ n: number }>(`select coalesce(sum(credits - used), 0)::int as n from match_credits where anon_id=$1 and available_at <= now()`, [anon]);
  return rows[0]?.n ?? 0;
}

/**
 * Spend one pack credit to open the full match on `checkId`. Idempotent per check (a check is redeemed once; a
 * check that is already unlocked never costs a credit). Returns the unlocked tier, or null when no credit is left.
 */
export async function redeemCredit(anon: string, checkId: string): Promise<{ unlocked: TierId | null; spent: boolean }> {
  const client = await pool.connect();
  let spent = false;
  try {
    await client.query("begin");
    await client.query(`select pg_advisory_xact_lock(hashtext($1))`, [`credit:${anon}`]);
    const s = await client.query<{ unlocked_tier: TierId | null; paid: boolean }>(`select unlocked_tier, paid from scans where id=$1 for update`, [checkId]);
    if (!s.rows[0]) { await client.query("rollback"); return { unlocked: null, spent }; }
    const have = s.rows[0].unlocked_tier ?? (s.rows[0].paid ? "match" : null);
    const done = await client.query(`select 1 from credit_redemptions where check_id=$1`, [checkId]);
    if (tierRank(have) >= tierRank("match") || done.rows.length) { await client.query("commit"); return { unlocked: have ?? "match", spent }; }
    const c = await client.query<{ id: number }>(
      `select id from match_credits where anon_id=$1 and used < credits and available_at <= now() order by created_at limit 1 for update`, [anon]);
    if (!c.rows[0]) { await client.query("rollback"); return { unlocked: null, spent }; }
    await client.query(`insert into credit_redemptions(check_id, credit_id, anon_id) values ($1,$2,$3)`, [checkId, c.rows[0].id, anon]);
    await client.query(`update match_credits set used = used + 1 where id=$1`, [c.rows[0].id]);
    await client.query("commit");
    spent = true;
  } catch (e) {
    await client.query("rollback").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
  return { unlocked: await unlockCheck(checkId, "match"), spent };
}

/**
 * One of the two people in this match (QA v4.1 B2): the device that made it, or the device behind either person's
 * Cosmic ID (invite path). Anyone else with the link (a pay-link payer, a forward) gets degrees and exact dates removed.
 */
export async function isMatchParty(checkId: string, ownerAnon: string, viewer: string | null): Promise<boolean> {
  if (!viewer) return false;
  if (viewer === ownerAnon) return true;
  const r = await q<{ ok: boolean }>(
    `select exists (select 1 from scans s join cosmic_ids c on c.id in (s.a_cosmic_id, s.b_cosmic_id) where s.id = $1 and c.anon_id = $2) as ok`,
    [checkId, viewer]);
  return !!r[0]?.ok;
}
