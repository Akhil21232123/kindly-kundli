import "server-only";
import { q } from "./db";

export const FRIEND_DISCOUNT_PAISE = 1000; // ₹10 off the referred friend's first paid order
export const REFERRER_REWARD_PAISE = 1000; // ₹10 credit per referred buyer (amount also lives in grant_referral_reward)

type Referral = { referred_anon: string; referrer_anon: string; status: string; friend_order_id: number | null };

const hasPaidOrder = async (anon: string, exceptOrderId?: number) =>
  (await q(`select 1 from orders where anon_id=$1 and status in ('paid','refunded') and id <> $2 limit 1`, [anon, exceptOrderId ?? -1])).length > 0;

/**
 * Attribute `anon` to whoever created the scan whose link brought them (scans.ref_scan_id).
 * Only a NEW anon (no prior paid order) can be referred, never by itself, and only once.
 */
export async function ensureReferral(anon: string, exceptOrderId?: number): Promise<Referral | null> {
  const existing = await q<Referral>(`select referred_anon, referrer_anon, status, friend_order_id from referrals where referred_anon=$1`, [anon]);
  if (existing[0]) return existing[0];
  const cand = await q<{ referrer: string; ref: string }>(
    `select r.anon_id as referrer, s.ref_scan_id as ref
       from scans s join scans r on r.id = s.ref_scan_id
      where s.anon_id = $1 and r.anon_id <> $1
      order by s.created_at asc limit 1`,
    [anon],
  );
  if (!cand[0] || (await hasPaidOrder(anon, exceptOrderId))) return null;
  await q(
    `insert into referrals(referred_anon, referrer_anon, ref_scan_id) values ($1,$2,$3) on conflict do nothing`,
    [anon, cand[0].referrer, cand[0].ref],
  );
  const rows = await q<Referral>(`select referred_anon, referrer_anon, status, friend_order_id from referrals where referred_anon=$1`, [anon]);
  return rows[0] ?? null;
}

/** ₹10 off if this anon was referred and has never paid. */
export async function friendDiscountPaise(anon: string): Promise<number> {
  const r = await ensureReferral(anon);
  if (!r || r.friend_order_id || (await hasPaidOrder(anon))) return 0;
  return FRIEND_DISCOUNT_PAISE;
}

export async function markFriendDiscountUsed(anon: string, orderId: number) {
  await q(`update referrals set friend_order_id=$2 where referred_anon=$1 and friend_order_id is null`, [anon, orderId]);
}

/** After a paid order: credit the referrer (24h hold, caps, one per referred anon). Returns the SQL outcome. */
export async function rewardReferrer(orderId: number): Promise<string> {
  const rows = await q<{ r: string }>(`select grant_referral_reward($1) as r`, [orderId]);
  return rows[0]?.r ?? "none";
}

/** Refund hook (razorpay webhook refund.processed): reverse the referral reward and return spent credit. */
export async function reverseReferralForOrder(orderId: number) {
  const rows = await q<{ r: { reversed_rewards: number; credit_returned: number } }>(`select reverse_order_growth($1) as r`, [orderId]);
  return rows[0]?.r;
}

export async function referralStats(anon: string) {
  const rows = await q<{ joined: string; buyers: string; earned: string; milestone: boolean }>(
    `select (select count(*) from referrals where referrer_anon=$1) as joined,
            (select count(*) from referrals where referrer_anon=$1 and status='rewarded') as buyers,
            (select coalesce(sum(amount_paise),0) from wallet_ledger
              where anon_id=$1 and kind in ('referral_reward','milestone') and reversed_at is null) as earned,
            exists (select 1 from wallet_ledger where anon_id=$1 and kind='milestone' and reversed_at is null) as milestone`,
    [anon],
  );
  const buyers = Number(rows[0]?.buyers ?? 0);
  return { friendsJoined: Number(rows[0]?.joined ?? 0), friendsBought: buyers, earnedPaise: Number(rows[0]?.earned ?? 0), milestoneReached: !!rows[0]?.milestone };
}

/** The anon's newest scan whose own birth input still exists: that's the one a challenge link can use. */
export async function challengeScanId(anon: string): Promise<string | null> {
  const rows = await q<{ id: string }>(
    `select id from scans where anon_id=$1
       and (case owner_side when 'b' then b_input else a_input end) <> '{}'::jsonb
     order by created_at desc limit 1`,
    [anon],
  );
  return rows[0]?.id ?? null;
}
