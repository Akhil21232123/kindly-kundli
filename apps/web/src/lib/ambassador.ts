import "server-only";
/**
 * Campus ambassadors (migration 0018). An application (name, college, email) is stored privately (RLS on, never shown
 * to anyone else). Applying gives the account a campus code ("ca" prefix, lib/referral.ts): friends who join through
 * it are attributed exactly like the friend code, and rewards are match credits under the same caps. No cash or
 * commission is promised anywhere unless the owner sets one up.
 */
import { q } from "./db";
import { campusStats, getOrCreateCode, type CampusStats } from "./referral";

export type Ambassador = { name: string; college: string; email: string; status: string; created_at: string };

export async function getAmbassador(userId: string): Promise<Ambassador | null> {
  return (await q<Ambassador>(`select name, college, email, status, created_at from ambassadors where user_id=$1`, [userId]))[0] ?? null;
}

export async function applyAmbassador(userId: string, a: { name: string; college: string; email: string }): Promise<string> {
  await q(`insert into ambassadors(user_id, name, college, email) values ($1,$2,$3,$4)
           on conflict (user_id) do update set name=excluded.name, college=excluded.college, email=excluded.email`,
    [userId, a.name, a.college, a.email]);
  return getOrCreateCode(userId, "campus");
}

export async function ambassadorPanel(userId: string): Promise<{ a: Ambassador; stats: CampusStats | null } | null> {
  const a = await getAmbassador(userId);
  return a ? { a, stats: await campusStats(userId) } : null;
}
