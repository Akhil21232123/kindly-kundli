import "server-only";
import type { PersonInput } from "@/lib/astro";
import { q } from "@/lib/db";
import type { ProductId } from "@/lib/products";
import { astroX, type SquadResult, type SquadRole } from "./astro";
import { ID_RE } from "./input";

export const SQUAD_MIN = 3;
export const SQUAD_MAX = 6;

export type SquadRow = { id: string; anon_id: string; name: string; result: SquadResult | null; paid: boolean; created_at: string };
export type Member = { position: number; nick: string; anon_id: string };

export async function getSquad(id: string) {
  if (!ID_RE.test(id)) return null;
  const rows = await q<SquadRow>(`select id, anon_id, name, result, paid, created_at from squads where id=$1`, [id]);
  return rows[0] ?? null;
}

/** Nicknames only. Birth inputs and charts are never selected for display. */
export async function getMembers(id: string) {
  return q<Member>(`select position, nick, anon_id from squad_members where squad_id=$1 order by position`, [id]);
}

/** The ONLY rule for which product a squad needs: 3 members -> squad_small, 4–6 -> squad_large. */
export function squadProduct(count: number): Extract<ProductId, "squad_small" | "squad_large"> | null {
  if (count === 3) return "squad_small";
  if (count >= 4 && count <= SQUAD_MAX) return "squad_large";
  return null;
}

/** For /api/checkout: the product this squad must be bought with right now (null = not purchasable). */
export async function squadProductFor(squadId: string) {
  const rows = await q<{ n: number }>(`select count(*)::int as n from squad_members where squad_id=$1`, [squadId]);
  return squadProduct(rows[0]?.n ?? 0);
}

/** Joining is locked once paid. (A late join during an open checkout is handled by paidResult,
 *  which reports on the first 3 members if the squad was bought as squad_small.) */
export async function joinLocked(s: SquadRow) {
  return s.paid;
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
  const cap = o[0]?.product === "squad_small" ? 3 : SQUAD_MAX;
  if (s.result && s.result.n <= cap) return s.result;
  return (await recompute(s.id, cap)) ?? s.result;
}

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
