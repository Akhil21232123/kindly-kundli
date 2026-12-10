"use client";
/**
 * Sign-in AFTER payment only (PRD 00 §6.5): Google OAuth + 6-digit email OTP. Phone OTP comes later.
 * If NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY are missing, authAvailable() is false
 * and the UI hides sign-in; the app keeps working anonymously.
 * After any successful sign-in we call POST /api/me/claim so this device's checks join the account.
 */
import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const authAvailable = () => !!(URL_ && KEY);

let sb: SupabaseClient | null = null;
function client(): SupabaseClient {
  if (!authAvailable()) throw new Error("Sign-in is not available");
  return (sb ??= createBrowserClient(URL_!, KEY!));
}

const safeReturn = (p: string) => (p.startsWith("/") && !p.startsWith("//") ? p : "/");

/** Redirects to Google; comes back through /auth/callback, which claims this device's checks. */
export async function signInWithGoogle(returnTo = "/") {
  const redirectTo = `${location.origin}/auth/callback?next=${encodeURIComponent(safeReturn(returnTo))}`;
  const { error } = await client().auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
  if (error) throw error;
}

/** Sends a 6-digit code (the Supabase email template must use {{ .Token }}). */
export async function sendEmailOtp(email: string) {
  const { error } = await client().auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } });
  if (error) throw error;
}

export async function verifyEmailOtp(email: string, code: string) {
  const { data, error } = await client().auth.verifyOtp({ email: email.trim(), token: code.trim(), type: "email" });
  if (error) throw error;
  await claim();
  return data.user ? { id: data.user.id, email: data.user.email ?? null } : null;
}

export async function getUser(): Promise<{ id: string; email: string | null } | null> {
  if (!authAvailable()) return null;
  const { data } = await client().auth.getUser();
  return data.user ? { id: data.user.id, email: data.user.email ?? null } : null;
}

export async function signOut() {
  if (!authAvailable()) return;
  await client().auth.signOut();
}

/** Attach this device's anonymous checks to the signed-in account. Safe to call repeatedly. */
export async function claim(): Promise<{ checks: number } | null> {
  const r = await fetch("/api/me/claim", { method: "POST" });
  return r.ok ? r.json() : null;
}
