import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { q } from "./db";

/**
 * "Give a match, get a match" (migration 0015). Every signed-in account has one invite code. /r/<code>, or ?ref=<code>
 * on any page (src/proxy.ts), sets REF_COOKIE. The friend is attributed when they sign up or open a checkout on a device
 * that never paid; their FIRST paid order then gives both people 1 match credit (SQL grant_referral_reward, run from
 * markPaid, so only verified payments count). Abuse guards: no self-referral (same account, same anon id, or a device
 * the referrer ever signed in on), one referral per account and per device, credits held 24h (refund window) and
 * zeroed if that order is refunded, real purchases only (≥ ₹20), at most REFERRAL_MONTHLY_CAP credits a month.
 */
export const REF_COOKIE = "aa_ref";
export const DEV_COOKIE = "aa_dev";
export const REFERRAL_MONTHLY_CAP = 10; // keep in step with grant_referral_reward (0015)
/** A friend code (6 characters) or a campus ambassador code ("ca" + 6). Keep in step with src/proxy.ts. */
export const CODE_RE = /^(?:ca)?[a-z2-9]{6}$/;
const ABC = "23456789abcdefghjkmnpqrstuvwxyz";

/**
 * The account's invite code, created on first use. `campus`: the campus ambassador code (migration 0018), a second
 * code on the same account with the "ca" prefix; attribution and rewards are the same as the friend code's.
 */
export async function getOrCreateCode(userId: string, kind: "friend" | "campus" = "friend"): Promise<string> {
  const have = await q<{ code: string }>(`select code from referral_codes where user_id=$1 and kind=$2`, [userId, kind]);
  if (have[0]) return have[0].code;
  for (let i = 0; i < 5; i++) {
    const code = (kind === "campus" ? "ca" : "") + Array.from(crypto.randomBytes(6), (b) => ABC[b % ABC.length]).join("");
    const rows = await q<{ code: string }>(
      `insert into referral_codes(code, user_id, kind) values ($1,$2,$3) on conflict do nothing returning code`, [code, userId, kind]);
    if (rows[0]) return rows[0].code;
    const again = await q<{ code: string }>(`select code from referral_codes where user_id=$1 and kind=$2`, [userId, kind]);
    if (again[0]) return again[0].code; // a parallel request made it
  }
  throw new Error("referral code");
}

/** Remember that this device (aa_dev cookie) belongs to the account. Called on sign-in and when the code is read. */
export async function recordDevice(userId: string) {
  const dev = (await cookies()).get(DEV_COOKIE)?.value;
  if (dev && /^[0-9a-f-]{36}$/.test(dev)) {
    await q(`insert into user_devices(user_id, device_id) values ($1,$2) on conflict do nothing`, [userId, dev]);
  }
}

/**
 * Attribute this device/account to the code in REF_COOKIE, if any. Idempotent; never throws. `anon` must be the
 * account's canonical anon when signed in (adoptAccount). Returns what happened (for tests and logs).
 */
export async function attributeReferral(anon: string | null, userId: string | null): Promise<string> {
  try {
    const jar = await cookies();
    const code = jar.get(REF_COOKIE)?.value;
    if (!code || !CODE_RE.test(code) || !anon) return "none";
    const drop = (why: string) => { try { jar.delete(REF_COOKIE); } catch { /* read-only */ } return why; };
    const owner = (await q<{ user_id: string; anon_id: string | null }>(
      `select c.user_id, ua.anon_id from referral_codes c left join user_anons ua on ua.user_id = c.user_id where c.code=$1`, [code]))[0];
    if (!owner) return drop("unknown_code");
    if (owner.user_id === userId || !owner.anon_id || owner.anon_id === anon) return drop("self");
    const dev = jar.get(DEV_COOKIE)?.value ?? null;
    if (dev) {
      const mine = await q(`select 1 from user_devices where user_id=$1 and device_id=$2`, [owner.user_id, dev]);
      if (mine.length) return drop("self_device");
      const used = await q(`select 1 from referrals where device_id=$1 and referred_anon <> $2 limit 1`, [dev, anon]);
      if (used.length) return drop("device_used");
    }
    const paid = await q(`select 1 from orders where (anon_id=$1 or ($2::uuid is not null and user_id=$2)) and status in ('paid','refunded') limit 1`, [anon, userId]);
    if (paid.length) return drop("not_new");
    const ins = await q(
      `insert into referrals(referred_anon, referrer_anon, referrer_user_id, referred_user_id, code, device_id)
       values ($1,$2,$3,$4,$5,$6) on conflict do nothing returning referred_anon`,
      [anon, owner.anon_id, owner.user_id, userId, code, dev]);
    if (!ins.length && userId) {
      // already attributed on this device before signing up: attach the account now
      await q(`update referrals set referred_user_id=$2 where referred_anon=$1 and referred_user_id is null and referrer_user_id is not null
                 and not exists (select 1 from referrals r2 where r2.referred_user_id=$2)`, [anon, userId]);
    }
    return drop(ins.length ? "attributed" : "exists");
  } catch (e) {
    console.error("attributeReferral", e);
    return "error";
  }
}

/** After a paid order: both people's credit (24h hold, caps, first order only). Returns the SQL outcome. */
export async function rewardReferrer(orderId: number): Promise<string> {
  const rows = await q<{ r: string }>(`select grant_referral_reward($1) as r`, [orderId]);
  return rows[0]?.r ?? "none";
}

/** Refund hook (razorpay webhook refund.processed): mark the referral reversed and return spent wallet credit. */
export async function reverseReferralForOrder(orderId: number) {
  const rows = await q<{ r: { reversed_rewards: number; credit_returned: number } }>(`select reverse_order_growth($1) as r`, [orderId]);
  return rows[0]?.r;
}

export type ReferralStats = { joined: number; bought: number; earned: number; pending: number; thisMonth: number; cap: number };

/** Real numbers for the Refer panel: friends who signed up through the link, who bought, credits earned. */
export async function referralStats(userId: string | null): Promise<ReferralStats> {
  const cap = REFERRAL_MONTHLY_CAP;
  if (!userId) return { joined: 0, bought: 0, earned: 0, pending: 0, thisMonth: 0, cap };
  const rows = await q<{ joined: string; bought: string; earned: string; pending: string; month: string }>(
    `select (select count(*) from referrals where referrer_user_id=$1) as joined,
            (select count(*) from referrals where referrer_user_id=$1 and status='rewarded') as bought,
            (select coalesce(sum(credits),0) from match_credits where user_id=$1 and kind='referral') as earned,
            (select coalesce(sum(credits),0) from match_credits where user_id=$1 and kind='referral' and available_at > now()) as pending,
            (select count(*) from match_credits where user_id=$1 and kind='referral'
              and date_trunc('month', created_at at time zone 'Asia/Kolkata') = date_trunc('month', now() at time zone 'Asia/Kolkata')) as month`,
    [userId],
  );
  const r = rows[0];
  return { joined: Number(r?.joined ?? 0), bought: Number(r?.bought ?? 0), earned: Number(r?.earned ?? 0), pending: Number(r?.pending ?? 0), thisMonth: Number(r?.month ?? 0), cap };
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

export type CampusStats = { code: string; joined: number; bought: number; earned: number; pending: number };

/** Real counts for one campus code: people who joined through it, who bought, and the match credits it earned. */
export async function campusStats(userId: string): Promise<CampusStats | null> {
  const c = (await q<{ code: string }>(`select code from referral_codes where user_id=$1 and kind='campus'`, [userId]))[0];
  if (!c) return null;
  const r = (await q<{ joined: string; bought: string; earned: string; pending: string }>(
    `select count(*) as joined, count(*) filter (where status = 'rewarded') as bought,
            (select coalesce(sum(mc.credits), 0) from match_credits mc join referrals x on x.reward_order_id = mc.order_id
              where x.code = $2 and mc.kind = 'referral' and mc.user_id = $1) as earned,
            (select coalesce(sum(mc.credits), 0) from match_credits mc join referrals x on x.reward_order_id = mc.order_id
              where x.code = $2 and mc.kind = 'referral' and mc.user_id = $1 and mc.available_at > now()) as pending
       from referrals where code = $2`, [userId, c.code]))[0];
  return { code: c.code, joined: Number(r?.joined ?? 0), bought: Number(r?.bought ?? 0), earned: Number(r?.earned ?? 0), pending: Number(r?.pending ?? 0) };
}
