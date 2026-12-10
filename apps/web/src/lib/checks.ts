import "server-only";
import { q } from "./db";
import type { MatchV2 } from "./engine-types";
import type { TierId } from "./pricing";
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

const RANK: Record<TierId, number> = { single: 1, match: 2, squad: 3 };
export const tierRank = (t: TierId | null | undefined) => (t ? RANK[t] : 0);
/** Report content for a tier: squad includes the full match report. */
export const contentTier = (t: TierId): "single" | "match" => (t === "single" ? "single" : "match");

export async function getCheck(id: string): Promise<CheckRow | null> {
  if (!ID_RE.test(id)) return null;
  const rows = await q<CheckRow>(
    `select id, anon_id, user_id, mode, a_nick, b_nick, hide_names, result, engine_version, free_copy, unlocked_tier, paid, squad_id, created_at
       from scans where id=$1`, [id]);
  const r = rows[0];
  if (!r || r.engine_version < 2) return null; // legacy v1 scans live at /s/[id]
  return r;
}

/** Highest tier ever unlocked wins. `paid` (legacy full-report flag) only for match/squad. Returns the new tier. */
export async function unlockCheck(checkId: string, tier: TierId) {
  const rows = await q<{ unlocked_tier: TierId }>(
    `update scans set
        unlocked_tier = case when coalesce(array_position(array['single','match','squad'], unlocked_tier), 0)
                                 < array_position(array['single','match','squad'], $2::text) then $2 else unlocked_tier end,
        paid = paid or $2 in ('match','squad')
      where id=$1 returning unlocked_tier`,
    [checkId, tier],
  );
  return rows[0]?.unlocked_tier ?? null;
}

/**
 * Refund re-lock (refund.processed webhook): the check keeps only the highest tier that still has a PAID order.
 * Idempotent (recomputed from orders, so replays and out-of-order events converge). Cached report rows are kept;
 * GET /api/check/[id]/report answers 402 again until a tier is re-bought.
 */
export async function relockCheck(checkId: string) {
  const rows = await q<{ unlocked_tier: TierId | null }>(
    `update scans s set
        unlocked_tier = (select o.tier from orders o where o.check_id = s.id and o.status = 'paid' and o.tier is not null
                          order by array_position(array['single','match','squad'], o.tier) desc limit 1),
        paid = exists (select 1 from orders o where o.check_id = s.id and o.status = 'paid' and o.tier in ('match','squad'))
      where s.id = $1 returning s.unlocked_tier`,
    [checkId],
  );
  return rows[0]?.unlocked_tier ?? null;
}
