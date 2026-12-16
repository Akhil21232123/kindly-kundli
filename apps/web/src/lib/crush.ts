import "server-only";
/**
 * Anonymous crush check (migration 0018, owner 16 Dec). The sender makes a link from one of their skies; whoever opens
 * it sees only "Someone wants to check their compatibility with you". If they add their sky, both get the free match
 * (the usual sealed check: the score opens only when someone pays). The sender's name shows only if the sender chooses
 * to reveal it (at creation, or later, e.g. after the recipient says they'd like to know).
 *
 * Guardrails: invites are rate-limited per device / account (INVITES_PER_DAY, OPEN_MAX); nothing reads contacts (the
 * sender shares the link themselves); "Not interested" closes the link for good and deletes the recipient's check and
 * the sky made through the link; links close by themselves after LINK_DAYS (stated, not a countdown).
 */
import { createCosmicId, getCosmicId, type CosmicInput, type CosmicRow } from "./cosmic";
import { q } from "./db";
import { ANON_NICK, createPair, PairError } from "./pair";
import { shortId, track } from "./server";

export const INVITES_PER_DAY = 5;
export const OPEN_MAX = 15;
export const LINK_DAYS = 14;
export const CRUSH_ID = /^[A-Za-z0-9]{10}$/;

export type Crush = {
  id: string; from_cosmic: string; from_anon: string; from_user_id: string | null; reveal: boolean; asked: boolean;
  status: "open" | "matched" | "declined"; check_id: string | null; to_cosmic: string | null; to_new: boolean; to_anon: string | null;
  created_at: string; expired: boolean;
};

export async function getCrush(id: string): Promise<Crush | null> {
  if (!CRUSH_ID.test(id)) return null;
  return (await q<Crush>(
    `select *, (status = 'open' and created_at < now() - make_interval(days => $2)) as expired from crush_invites where id=$1`,
    [id, LINK_DAYS]))[0] ?? null;
}

export class CrushError extends Error { constructor(msg: string, public status = 400) { super(msg); } }

/** Sender: a new link from one of their skies. Throws CrushError on limits. */
export async function createCrush(from: CosmicRow, anon: string, userId: string | null, reveal: boolean): Promise<string> {
  if (!("birth_date" in from.input)) throw new CrushError("This sky's birth details were auto-deleted after 30 days. Make a fresh sky first.", 410);
  const [n] = await q<{ day: number; open: number }>(
    `select count(*) filter (where created_at > now() - interval '1 day')::int as day,
            count(*) filter (where status = 'open' and created_at > now() - make_interval(days => $3))::int as open
       from crush_invites where from_anon = $1 or ($2::uuid is not null and from_user_id = $2)`, [anon, userId, LINK_DAYS]);
  if ((n?.day ?? 0) >= INVITES_PER_DAY) throw new CrushError(`You can send ${INVITES_PER_DAY} anonymous links a day. Try again tomorrow.`, 429);
  if ((n?.open ?? 0) >= OPEN_MAX) throw new CrushError("You have a lot of open links. Wait for some to be answered or close first.", 429);
  const id = shortId(10);
  await q(`insert into crush_invites(id, from_cosmic, from_anon, from_user_id, reveal) values ($1,$2,$3,$4,$5)`, [id, from.id, anon, userId, reveal]);
  await track("crush_created", { anon, scanId: id, props: { reveal } });
  return id;
}

/** Recipient adds their sky (new details, or one of their skies on this phone). Creates the anonymous check. */
export async function acceptCrush(c: Crush, anon: string, me: { nick: string; input: CosmicInput } | { sky: CosmicRow }): Promise<string> {
  if (c.status !== "open" || c.expired) throw new CrushError("This link is closed.", 410);
  if (anon === c.from_anon) throw new CrushError("This is your own link. Send it to the person you want to check with.", 400);
  const from = await getCosmicId(c.from_cosmic);
  if (!from) throw new CrushError("This link is closed.", 410);
  // claim the link first, so two taps (or two people) can't both use it
  const claimed = await q(`update crush_invites set status='matched', to_anon=$2 where id=$1 and status='open' returning id`, [c.id, anon]);
  if (!claimed.length) throw new CrushError("This link was already used.", 410);
  try {
    const mine = "sky" in me ? me.sky : await createCosmicId(me.input, me.nick, anon, null);
    const input = "birth_date" in mine.input ? { birth_date: mine.input.birth_date, birth_time: mine.input.birth_time, place_id: mine.input.place_id } : null;
    if (!input) throw new CrushError("That sky's birth details were auto-deleted after 30 days. Add your details again.", 410);
    const checkId = await createPair({ a: from, b: { nick: mine.nick, input, cosmicId: mine.id }, relationship: "crush", anon, via: "crush", anonymous: !c.reveal });
    await q(`update crush_invites set check_id=$2, to_cosmic=$3, to_new=$4, closed_at=now() where id=$1`, [c.id, checkId, mine.id, !("sky" in me)]);
    return checkId;
  } catch (e) {
    await q(`update crush_invites set status='open', to_anon=null where id=$1 and check_id is null`, [c.id]); // let them retry
    if (e instanceof PairError) throw new CrushError("This link can't be used any more.", 410);
    throw e;
  }
}

/** Recipient: "Not interested". Closes the link for good and deletes their side (the check, and a sky made here). */
export async function declineCrush(c: Crush, anon: string): Promise<void> {
  if (c.status === "declined") return;
  if (c.status === "matched" && c.to_anon !== anon) throw new CrushError("Only the person who answered this link can close it.", 403);
  if (c.check_id) {
    // payment records are never deleted (orders cascade from scans): a check someone already paid for keeps its row,
    // but the recipient's side is wiped
    const paid = await q(`select 1 from orders where check_id=$1 and status in ('paid','refunded') limit 1`, [c.check_id]);
    if (paid.length) await q(`update scans set b_input='{}'::jsonb, b_nick='Removed', b_cosmic_id=null where id=$1`, [c.check_id]);
    else await q(`delete from scans where id=$1`, [c.check_id]);
  }
  if (c.to_new && c.to_cosmic) {
    // the sky made through this link: deleted, or (if something else still points at it) its birth details wiped
    await q(`delete from cosmic_ids where id=$1 and anon_id=$2`, [c.to_cosmic, anon])
      .catch(() => q(`update cosmic_ids set input='{}'::jsonb where id=$1 and anon_id=$2`, [c.to_cosmic, anon]));
  }
  await q(`update crush_invites set status='declined', check_id=null, to_cosmic=null, to_anon=null, closed_at=now() where id=$1`, [c.id]);
  await track("crush_declined", { anon, scanId: c.id });
}

/** Recipient: "I'd like to know who". Only tells the sender; nothing is revealed until the sender says so. */
export async function askCrush(c: Crush, anon: string) {
  if (c.status !== "matched" || c.to_anon !== anon) throw new CrushError("Add your sky first.", 400);
  await q(`update crush_invites set asked=true where id=$1`, [c.id]);
}

/** Sender: show my name (from now on, on the link and on the check). One way. */
export async function revealCrush(c: Crush) {
  await q(`update crush_invites set reveal=true where id=$1`, [c.id]);
  if (c.check_id) {
    const from = await getCosmicId(c.from_cosmic);
    if (from) await q(`update scans set a_nick=$2 where id=$1 and a_nick=$3`, [c.check_id, from.nick, ANON_NICK]);
  }
}

export const isSender = (c: Crush, anon: string | null, userId: string | null) =>
  (!!anon && anon === c.from_anon) || (!!userId && userId === c.from_user_id);

export type MyCrush = { id: string; from: string; nick: string; status: Crush["status"]; reveal: boolean; asked: boolean; checkId: string | null; toNick: string | null; expired: boolean };

/** The sender's links (this phone or account), newest first. The recipient's nickname shows once they matched. */
export async function myCrushes(anon: string | null, userId: string | null, cosmicId?: string): Promise<MyCrush[]> {
  if (!anon && !userId) return [];
  return q<MyCrush>(
    `select ci.id, ci.from_cosmic as "from", c.nick, ci.status, ci.reveal, ci.asked, ci.check_id as "checkId", s.b_nick as "toNick",
            (ci.status = 'open' and ci.created_at < now() - make_interval(days => $4)) as expired
       from crush_invites ci join cosmic_ids c on c.id = ci.from_cosmic left join scans s on s.id = ci.check_id
      where (ci.from_anon = $1 or ($2::uuid is not null and ci.from_user_id = $2)) and ($3::text is null or ci.from_cosmic = $3)
      order by ci.created_at desc limit 20`, [anon ?? "-", userId, cosmicId ?? null, LINK_DAYS]);
}
