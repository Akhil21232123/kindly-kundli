"use client";
/**
 * Sign-in: Google OAuth (+ email OTP). Required before any payment (owner, 15 Dec; see lib/use-signup-gate.ts), optional otherwise.
 * If NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY are missing, authAvailable() is false
 * and the UI hides sign-in; the app keeps working anonymously.
 * After any successful sign-in we call POST /api/me/claim so this device's checks join the account.
 */
import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_URL as URL_, SUPABASE_KEY as KEY, EMAIL_MODE } from "./supabase-public";
export { EMAIL_MODE };

export const authAvailable = () => !!(URL_ && KEY);

let sb: SupabaseClient | null = null;
function client(): SupabaseClient {
  if (!authAvailable()) throw new Error("Sign-in is not available");
  return (sb ??= createBrowserClient(URL_!, KEY!));
}

const safeReturn = (p: string) => (p.startsWith("/") && !p.startsWith("//") ? p : "/");

/** Redirects to Google; comes back through /auth/callback, which claims this device's checks. */
export async function signInWithGoogle(returnTo = "/") {
  // Offline, the redirect would land on the browser's own error page; say it here instead (QA L12).
  if (typeof navigator !== "undefined" && navigator.onLine === false) throw new Error("You're offline. Connect and try again.");
  const redirectTo = `${location.origin}/auth/callback?next=${encodeURIComponent(safeReturn(returnTo))}`;
  const { error } = await client().auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
  if (error) throw error;
}

/**
 * Emails a sign-in link (EMAIL_MODE "link": the default Supabase template) that returns through /auth/callback,
 * or a 6-digit code (EMAIL_MODE "code": template uses {{ .Token }}).
 */
export async function sendEmailOtp(email: string, returnTo = "/me") {
  const emailRedirectTo = `${location.origin}/auth/callback?next=${encodeURIComponent(safeReturn(returnTo))}`;
  const { error } = await client().auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true, emailRedirectTo } });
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
