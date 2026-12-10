/**
 * Public Supabase settings (safe in the browser by design: the publishable key only allows what RLS allows).
 * Env vars win; the fallbacks are this project's own public values so sign-in works without extra setup.
 */
export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "https://nonrntqcovniagylbdez.supabase.co";
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "sb_publishable_aJfBmFH9d9P9nLVUTFd7Vw_JZSWZlh8";
/** "code" once the Supabase email template shows {{ .Token }} (needs custom SMTP); until then the email carries a sign-in link. */
export const EMAIL_MODE: "link" | "code" = process.env.NEXT_PUBLIC_EMAIL_OTP_CODE === "true" ? "code" : "link";
