import "server-only";
import type { PersonInput } from "@/lib/astro";
import { q } from "@/lib/db";
import type { ProductId } from "@/lib/products";
import { astroX, type SquadResult, type SquadRole } from "./astro";
import { ID_RE } from "./input";
import { shortId } from "@/lib/server";

export const SQUAD_MIN = 3;
/** Squads are sold only as the ₹69 tier (pricing.ts `squad`): up to 3 people. 4+ member squads can't be built or bought. */
export const SQUAD_MAX = 3;

export type SquadRow = { id: string; anon_id: string; name: string; result: SquadResult | null; paid: boolean; check_id: string | null; created_at: string };
export type Member = { position: number; nick: string; anon_id: string };

export async function getSquad(id: string) {
  if (!ID_RE.test(id)) return null;
  const rows = await q<SquadRow>(`select id, anon_id, name, result, paid, check_id, created_at from squads where id=$1`, [id]);
  return rows[0] ?? null;
}

/** Nicknames only. Birth inputs and charts are never selected for display. */
export async function getMembers(id: string) {
  return q<Member>(`select position, nick, anon_id from squad_members where squad_id=$1 order by position`, [id]);
}

/** The ONLY rule for which product a squad needs: exactly 3 members -> squad_small (the ₹69 tier). Nothing else is sold. */
export function squadProduct(count: number): Extract<ProductId, "squad_small"> | null {
  return count >= SQUAD_MIN && count <= SQUAD_MAX ? "squad_small" : null;
}

/** For /api/checkout: the product this squad must be bought with right now (null = not purchasable). */
export async function squadProductFor(squadId: string) {
  const rows = await q<{ n: number }>(`select count(*)::int as n from squad_members where squad_id=$1`, [squadId]);
  return squadProduct(rows[0]?.n ?? 0);
}

/** Joining is locked once paid, except squads bought through a check (paid up front with 2 people):
 *  those stay open until they reach SQUAD_MAX. The join route also enforces SQUAD_MAX. */
export async function joinLocked(s: SquadRow) {
  if (!s.paid) return false;
  if (!s.check_id) return true;
  const rows = await q<{ n: number }>(`select count(*)::int as n from squad_members where squad_id=$1`, [s.id]);
  return (rows[0]?.n ?? 0) >= SQUAD_MAX;
}

/** Recompute the group result from members' inputs (server only). Called after each join. */
export async function recompute(squadId: string, limit = SQUAD_MAX) {
  const rows = await q<{ input: PersonInput | Record<string, never> }>(
    `select input from squad_members where squad_id=$1 order by position limit $2`, [squadId, limit]);
  const inputs = rows.map((r) => r.input).filter((i): i is PersonInput => "birth_date" in i);
  if (inputs.length < SQUAD_MIN) return null;
  const { charts: _charts, ...result } = await astroX.squad(inputs);
  await q(`update squads set result=$2 where id=$1`, [squadId, result]);
  return result as SquadResult;
}

/** Paid result. If a race let someone join after a 3-person purchase, report on the first 3 only. */
export async function paidResult(s: SquadRow) {
  const o = await q<{ product: string }>(`select product from orders where target_id=$1 and status='paid' order by paid_at limit 1`, [s.id]);
  const cap = o[0]?.product === "squad_large" ? 6 : SQUAD_MAX; // legacy 4–6 person purchases keep their report
  if (s.result && s.result.n <= cap) return s.result;
  return (await recompute(s.id, cap)) ?? s.result;
}

/**
 * Squad tier on a check (₹69, ≤ 3 people): after payment, create a paid squad with both check people as
 * members 0 and 1 and return it; the third person joins via the invite link. Idempotent per check.
 */
export async function ensureCheckSquad(checkId: string): Promise<string | null> {
  const existing = await q<{ squad_id: string | null }>(`select squad_id from scans where id=$1`, [checkId]);
  if (!existing[0]) return null;
  if (existing[0].squad_id) return existing[0].squad_id;
  const id = shortId(8);
  // claim first, so two concurrent unlocks can't create two squads
  const claimed = await q<{ anon_id: string; a_nick: string; b_nick: string; hide_names: boolean; a_input: unknown; b_input: unknown; result: { a: unknown; b: unknown }; user_id: string | null }>(
    `update scans set squad_id=$2 where id=$1 and squad_id is null
     returning anon_id, a_nick, b_nick, hide_names, a_input, b_input, result, user_id`, [checkId, id]);
  const c = claimed[0];
  if (!c) return (await q<{ squad_id: string }>(`select squad_id from scans where id=$1`, [checkId]))[0]?.squad_id ?? null;
  const [na, nb] = c.hide_names ? ["Person A", "Person B"] : [c.a_nick, c.b_nick];
  await q(`insert into squads(id, anon_id, name, paid, check_id, user_id) values ($1,$2,$3,true,$4,$5)`,
    [id, c.anon_id, `${na} + ${nb} + 1`.slice(0, 40), checkId, c.user_id]);
  await q(
    `insert into squad_members(squad_id, position, anon_id, nick, input, chart) values ($1,0,$2,$3,$4,$5), ($1,1,$6,$7,$8,$9)`,
    [id, c.anon_id, na, c.a_input, c.result.a, `check:${checkId}:b`, nb, c.b_input, c.result.b],
  );
  return id;
}

export const squadInviteUrl = (squadId: string) => `${(process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "")}/squad/${squadId}/join`;

// ---------- copy ----------
export const ARCHETYPE: Record<SquadResult["dominant_element"], { name: string; line: string }> = {
  fire: { name: "The Bonfire Squad", line: "Loud, spontaneous, one bad idea away from a legendary night." },
  earth: { name: "The Dhaba Committee", line: "Reliable, food-motivated, will plan the trip and actually go." },
  air: { name: "The Group Chat That Never Sleeps", line: "500 unread messages. Zero decisions. Elite memes." },
  water: { name: "The Feelings Department", line: "2 am deep talks, group hugs, collective overthinking." },
  mixed: { name: "The Chaos Avengers", line: "Nobody shares a vibe, which is exactly why it works." },
};
export const BAND_LINE: Record<string, string> = {
  low: "Low score, high entertainment. You're the squad other squads gossip about.",
  average: "Solid middle. Enough friction to keep the group chat interesting.",
  good: "Genuinely compatible. Suspiciously few fights. What are you hiding?",
  excellent: "Cosmically synced. Start a band. Or a startup. Or both.",
};
export const ROLE: Record<SquadRole, { label: string; emoji: string; line: string; why: string }> = {
  glue: { label: "The Glue", emoji: "🫶", line: "Holds the squad together. Without them, it's just five people in a cab.", why: "Highest average match with everyone in the squad." },
  drama_starter: { label: "Drama Starter", emoji: "🎭", line: "Says 'okay don't get mad but…' at least once a week.", why: "Their Mars energy runs hottest in the squad." },
  peacemaker: { label: "Peacemaker", emoji: "🕊️", line: "Ends every fight with snacks and 'guys, chill'.", why: "Their Moon and Venus lean the softest in the group." },
  planner: { label: "The Planner", emoji: "📋", line: "Makes the itinerary, the split sheet, and the backup plan.", why: "The most earth-sign, Saturn-steady chart here." },
  chaos_agent: { label: "Chaos Agent", emoji: "🌪️", line: "'What if we just go to Gokarna right now?' at 11 pm.", why: "Restless Moon plus a Rahu twist. Plans are suggestions." },
};

export function squadTeaser(s: SquadRow) {
  const r = s.result;
  return { archetype: r ? ARCHETYPE[r.dominant_element] : null, count: r?.n ?? 0 };
}
