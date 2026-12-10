"use client";
/**
 * Lazy auth bridge: the Supabase client (~72 KB gzip) is never in first-load JS. authAvailable() and EMAIL_MODE come
 * from the dependency-free public settings; everything else imports lib/auth-client on demand.
 */
import { EMAIL_MODE, SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase-public";

export { EMAIL_MODE };
export const authAvailable = () => !!(SUPABASE_URL && SUPABASE_KEY);
const lib = () => import("@/lib/auth-client");

export const getUser = async () => (await lib()).getUser();
export const signOut = async () => (await lib()).signOut();
export const signInWithGoogle = async (returnTo: string) => (await lib()).signInWithGoogle(returnTo);
export const sendEmailOtp = async (email: string, returnTo: string) => (await lib()).sendEmailOtp(email, returnTo);
export const verifyEmailOtp = async (email: string, code: string) => (await lib()).verifyEmailOtp(email, code);

/** Run after the browser is idle (getUser only when the save prompt / account block actually needs it). */
export function whenIdle(fn: () => void, timeout = 2500): () => void {
  const w = window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
  if (w.requestIdleCallback) { const id = w.requestIdleCallback(fn, { timeout }); return () => w.cancelIdleCallback?.(id); }
  const t = window.setTimeout(fn, 800);
  return () => clearTimeout(t);
}
