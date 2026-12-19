import "server-only";
/**
 * Matches created from Cosmic IDs: "add their details" (owner of A types B) and invite links (B opens A's link and
 * makes their own sky). The inviter's birth details never reach the invitee's browser: the check is built here.
 */
import { astro, type PersonInput } from "./astro";
import { createCosmicId, type CosmicRow } from "./cosmic";
import { q } from "./db";
import { modeOf, RELATIONSHIPS } from "./checks";
type Relationship = (typeof RELATIONSHIPS)[number];
import { shortId, track } from "./server";

const inputOf = (c: CosmicRow): PersonInput | null =>
  "birth_date" in c.input ? { birth_date: c.input.birth_date, birth_time: c.input.birth_time, place_id: c.input.place_id } : null;

export class PairError extends Error {}

/** `anonymous` (crush check, lib/crush.ts): side a is shown as ANON_NICK and the check carries no link to a's sky. */
export const ANON_NICK = "Someone";
export async function createPair(o: {
  a: CosmicRow; b: { nick: string; input: PersonInput; cosmicId?: string | null }; relationship: Relationship; anon: string;
  via: "add" | "invite" | "crush" | "group"; anonymous?: boolean;
}): Promise<string> {
  const ai = inputOf(o.a);
  if (!ai) throw new PairError("This sky's birth details were auto-deleted after 30 days. Ask them to make a fresh one.");
  const result = await astro.matchV2(ai, o.b.input);
  const id = shortId(8);
  await q(
    `insert into scans(id, anon_id, mode, a_nick, b_nick, hide_names, a_input, b_input, result, engine_version, a_cosmic_id, b_cosmic_id)
     values ($1,$2,$3,$4,$5,false,$6,$7,$8,2,$9,$10)`,
    [id, o.anon, modeOf(o.relationship), o.anonymous ? ANON_NICK : o.a.nick, o.b.nick, ai, o.b.input, result, o.anonymous ? null : o.a.id, o.b.cosmicId ?? null],
  );
  await track("pair_created", { anon: o.anon, scanId: id, props: { relationship: o.relationship, via: o.via } });
  return id;
}

/** Invitee: make their own Cosmic ID (so they get their sky and 2027 too), then the pair. */
export async function acceptInvite(a: CosmicRow, me: { nick: string; input: PersonInput & { place_name?: string } }, relationship: Relationship, anon: string) {
  const mine = await createCosmicId(me.input, me.nick, anon, a.id);
  const checkId = await createPair({ a, b: { nick: me.nick, input: me.input, cosmicId: mine.id }, relationship, anon, via: "invite" });
  return { checkId, cosmicId: mine.id };
}

/** True if a paid bundle (match + both years ahead) covers this Cosmic ID's year ahead (used when the 2027 row is created after the purchase). */
export async function bundleCovers(cosmicId: string): Promise<boolean> {
  const r = await q<{ ok: boolean }>(
    `select exists(select 1 from scans where unlocked_tier = 'bundle' and (a_cosmic_id = $1 or b_cosmic_id = $1)) as ok`, [cosmicId]);
  return !!r[0]?.ok;
}
