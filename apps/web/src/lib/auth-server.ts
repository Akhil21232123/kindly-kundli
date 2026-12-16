import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { q } from "./db";
import { attributeReferral, recordDevice } from "./referral";
import { ANON_COOKIE, anonCookieOptions } from "./server";

/** Sign-in is optional and only offered after payment. Without these env vars everything stays anonymous. */
import { SUPABASE_URL, SUPABASE_KEY } from "./supabase-public";
const URL_ = () => SUPABASE_URL;
const KEY = () => SUPABASE_KEY;
export const authAvailable = () => !!(URL_() && KEY());

export async function supabaseServer() {
  if (!authAvailable()) return null;
  const jar = await cookies();
  return createServerClient(URL_()!, KEY()!, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => {
        try { for (const c of list) jar.set(c.name, c.value, c.options); } catch { /* read-only context (Server Component) */ }
      },
    },
  });
}

/** The signed-in user (verified with Supabase Auth), or null. Never throws. */
export async function getServerUser(): Promise<{ id: string; email: string | null } | null> {
  try {
    const sb = await supabaseServer();
    if (!sb) return null;
    const { data } = await sb.auth.getUser();
    return data.user ? { id: data.user.id, email: data.user.email ?? null } : null;
  } catch (e) {
    console.error("auth getUser", e);
    return null;
  }
}

/** Attach this device's anonymous checks, orders and squads to the account. Idempotent. */
export async function claimForUser(userId: string, anon: string | null) {
  if (!anon) return { checks: 0, orders: 0 };
  const checks = await q(`update scans set user_id=$1 where anon_id=$2 and user_id is null returning id`, [userId, anon]);
  const orders = await q(`update orders set user_id=$1 where anon_id=$2 and user_id is null returning id`, [userId, anon]);
  await q(`update squads set user_id=$1 where anon_id=$2 and user_id is null`, [userId, anon]);
  await q(`update cosmic_ids set user_id=$1 where anon_id=$2 and user_id is null`, [userId, anon]);
  await q(`update years set user_id=$1 where anon_id=$2 and user_id is null`, [userId, anon]);
  await q(`update questions set user_id=$1 where anon_id=$2 and user_id is null`, [userId, anon]);
  await q(`update decisions set user_id=$1 where anon_id=$2 and user_id is null`, [userId, anon]);
  return { checks: checks.length, orders: orders.length };
}

/**
 * Make this phone "the same person" as the account: the account keeps one anon id (first phone it signed in on);
 * everything this phone made moves to it (merge_anon), the phone's cookie switches to it, and rows get the user id.
 * After this, every ownership check (anon-based) passes on every phone the person signs in on.
 */
export async function adoptAccount(userId: string) {
  const jar = await cookies();
  const dev = jar.get(ANON_COOKIE)?.value ?? null;
  await q(`insert into user_anons (user_id, anon_id) values ($1, $2) on conflict (user_id) do nothing`, [userId, dev ?? crypto.randomUUID()]);
  const canon = (await q<{ anon_id: string }>(`select anon_id from user_anons where user_id = $1`, [userId]))[0].anon_id;
  if (dev && dev !== canon) await q(`select merge_anon($1, $2)`, [dev, canon]);
  try { jar.set(ANON_COOKIE, canon, anonCookieOptions()); } catch { /* read-only context */ }
  const r = await claimForUser(userId, canon);
  // referral (lib/referral.ts): this device is the account's; a friend's invite cookie attributes the account now
  await recordDevice(userId).catch((e) => console.error("recordDevice", e));
  const referral = await attributeReferral(canon, userId);
  return { anon: canon, moved: !!dev && dev !== canon, referral, ...r };
}
