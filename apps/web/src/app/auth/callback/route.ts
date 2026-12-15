import { NextResponse } from "next/server";
import { adoptAccount, supabaseServer } from "@/lib/auth-server";
import { track } from "@/lib/server";

// OAuth / magic-link return: exchange the code for a session, make this phone the account's, go back.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const raw = url.searchParams.get("next") ?? "/me";
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/me";
  const back = (path: string) => NextResponse.redirect(new URL(path, url.origin), 303);
  const failed = () => back(`${next}${next.includes("?") ? "&" : "?"}auth=failed`);
  // Provider-side error (user cancelled Google, provider disabled…) arrives as ?error=…
  if (url.searchParams.get("error")) return failed();
  const sb = await supabaseServer();
  if (!sb || !code) return failed();
  const { data, error } = await sb.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    console.error("auth callback", error?.message);
    return failed();
  }
  const r = await adoptAccount(data.user.id);
  await track("signup_complete", { anon: r.anon, props: { method: data.user.app_metadata?.provider === "google" ? "google" : "email", moved: r.moved } });
  return back(next.includes("?") ? `${next}&auth=ok` : `${next}?auth=ok`);
}
