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
