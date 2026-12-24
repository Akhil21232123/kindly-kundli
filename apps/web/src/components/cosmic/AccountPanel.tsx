"use client";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Btn } from "@/components/film";
import { authAvailable, signInWithGoogle, signOut } from "@/lib/auth-client";
import { resetAccount } from "@/lib/use-signup-gate";
import { EmailSignIn } from "./SignupGate";

/** /me account box: Google or email sign-in (always offered when signed out, the way back on a new phone) or sign-out. */
export function AccountPanel({ email, signedIn, status }: { email: string | null; signedIn: boolean; status: "ok" | "failed" | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(status === "failed" ? "Sign-in didn't finish. Try again, and pick your Google account when it asks." : null);
  if (!authAvailable()) return null;

  if (signedIn) {
    return (
      <div className="me-acct">
        {status === "ok" && <p className="me-acct__ok" role="status">Signed in. Everything you made on this phone is saved to your account.</p>}
        <p className="me-acct__who">Signed in{email ? <> as <b>{email}</b></> : null}. Your skies open on any phone you sign in on.</p>
        <Btn variant="line" block busy={busy} onClick={async () => {
          setBusy(true);
          try { await signOut(); await fetch("/api/me/signout", { method: "POST" }); } finally { resetAccount(); router.replace("/me"); router.refresh(); setBusy(false); }
        }}>Sign out of this phone</Btn>
      </div>
    );
  }
  return (
    <div className="me-acct">
      <p className="me-acct__who">Sign in to keep your skies, forecasts and matches on every phone, and to open what you made on another one.</p>
      <Btn block glyph="G" busy={busy} onClick={async () => {
        setBusy(true); setErr(null);
        try { await signInWithGoogle("/me"); } catch { setErr("Google sign-in didn't open. Check your connection and try again."); setBusy(false); }
      }}>Continue with Google</Btn>
      {err && <p className="hf-error" role="alert">{err}</p>}
      <EmailSignIn returnTo={() => "/me?auth=ok"} />
      {busy && <CosmicLoader kind="page" label="Opening Google sign-in" />}
    </div>
  );
}
