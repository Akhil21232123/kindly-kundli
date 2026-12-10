import { claimForUser, supabaseServer } from "@/lib/auth-server";
import { anonId, track } from "@/lib/server";

// OAuth / magic-link return: exchange the code for a session, attach this device's checks, go back.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const raw = url.searchParams.get("next") ?? "/me";
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/me";
  const sb = await supabaseServer();
  if (!sb || !code) return Response.redirect(new URL(next, url.origin), 303);
  const { data, error } = await sb.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    console.error("auth callback", error?.message);
    return Response.redirect(new URL(`${next}${next.includes("?") ? "&" : "?"}auth=failed`, url.origin), 303);
  }
  const anon = await anonId(false);
  await claimForUser(data.user.id, anon);
  await track("signup_complete", { anon, props: { method: data.user.app_metadata?.provider === "google" ? "google" : "email" } });
  return Response.redirect(new URL(next, url.origin), 303);
}
