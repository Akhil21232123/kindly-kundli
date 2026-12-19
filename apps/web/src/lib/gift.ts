import "server-only";
import { cookies } from "next/headers";
import { q } from "./db";
import { shortId } from "./server";

/**
 * Gift a year ahead (migration 0015). The buyer pays for a `gifts` row like any row product (product year_gift, price from
 * lib/pricing.ts); markPaid sets gifts.paid. The friend opens /gift/<id> ("Open my gift" sets GIFT_COOKIE), and the
 * next year ahead they make on their device opens in full (POST /api/year → redeemGift). One redemption per gift, never by
 * the buyer's own device. Refund-safe: giftsAfterRefund re-locks a refunded gift's year and keeps other gifts open.
 */
export const GIFT_COOKIE = "aa_gift";
export const GIFT_ID = /^[A-Za-z0-9]{8}$/;
export type Gift = { id: string; paid: boolean; anon_id: string; from_nick: string | null; year_id: string | null; redeemed_anon: string | null; redeemed_at: string | null };

export async function getGift(id: string): Promise<Gift | null> {
  if (!GIFT_ID.test(id)) return null;
  return (await q<Gift>(`select id, paid, anon_id, from_nick, year_id, redeemed_anon, redeemed_at from gifts where id=$1`, [id]))[0] ?? null;
}

/** The buyer's open (unpaid) gift from the last day is reused, so re-tapping never makes a pile of rows. */
export async function createGift(anon: string, userId: string | null, fromNick: string | null): Promise<string> {
  const open = await q<{ id: string }>(
    `update gifts set from_nick=$2 where id = (select id from gifts where anon_id=$1 and not paid and created_at > now() - interval '1 day'
       order by created_at desc limit 1) returning id`, [anon, fromNick]);
  if (open[0]) return open[0].id;
  const id = shortId(8);
  await q(`insert into gifts(id, anon_id, user_id, from_nick) values ($1,$2,$3,$4)`, [id, anon, userId, fromNick]);
  return id;
}

/** Friend taps "Open my gift": remember it on this device until their next year ahead is made. */
export async function holdGift(g: Gift, anon: string | null): Promise<"ok" | "unpaid" | "own" | "used"> {
  if (!g.paid) return "unpaid";
  if (anon && anon === g.anon_id) return "own";
  if (g.year_id) return "used";
  (await cookies()).set(GIFT_COOKIE, g.id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 14, path: "/" });
  return "ok";
}

/** After a 2027 is made on this device: if a held gift is waiting and the year isn't open yet, open it. Atomic. */
export async function redeemHeldGift(year: { id: string; paid: boolean }, anon: string): Promise<boolean> {
  const jar = await cookies();
  const id = jar.get(GIFT_COOKIE)?.value;
  if (!id || !GIFT_ID.test(id) || year.paid) return false;
  const rows = await q<{ id: string }>(
    `update gifts set year_id=$2, redeemed_anon=$3, redeemed_at=now() where id=$1 and paid and year_id is null and anon_id <> $3 returning id`,
    [id, year.id, anon]);
  try { jar.delete(GIFT_COOKIE); } catch { /* read-only */ }
  if (!rows[0]) return false;
  await q(`update years set paid=true where id=$1`, [year.id]);
  return true;
}

/**
 * Refund hook (webhook, after relockYears): a refunded gift stops opening its year (unless something else paid still
 * covers it), and every still-paid gift keeps its year open even if an unrelated bundle refund re-locked it.
 */
export async function giftsAfterRefund(order: { product: string; target_id: string }) {
  if (order.product === "year_gift") {
    const g = (await q<{ year_id: string | null }>(`update gifts set paid=false where id=$1 returning year_id`, [order.target_id]))[0];
    if (g?.year_id) {
      await q(`update years y set paid=false where y.id=$1
                 and not exists (select 1 from orders o where o.status='paid' and o.product in ('year_full','year_daily') and o.target_id=y.id)
                 and not exists (select 1 from scans s where s.unlocked_tier='bundle' and (s.a_cosmic_id=y.cosmic_id or s.b_cosmic_id=y.cosmic_id))`, [g.year_id]);
    }
  }
  await q(`update years y set paid=true from gifts g where g.year_id=y.id and g.paid and not y.paid`);
}
