import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { q } from "./db";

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
  return { checks: checks.length, orders: orders.length };
}
