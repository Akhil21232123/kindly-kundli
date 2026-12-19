"use client";
/**
 * Sign-up surfaces (Google via Supabase; the phone's skies, 2027s and matches move into the account on return):
 *   <SignupGate gate={useSignupGate()} />  the step before any payment ("Sign up to unlock")
 *   <SavePrompt />                         a quiet "Save this to your account" line under a first result
 *   <AccountChip />                        header entry: "Sign in" when signed out, the account when signed in
 * All three render nothing when sign-in isn't configured here (useAccount().auth false), so dev and tests run as before.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { BottomSheet } from "@/components/ds/BottomSheet";
import { Btn, Caption } from "@/components/film";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { signInWithGoogle } from "@/lib/auth-client";
import { unlockReturnPath, useAccount, type SignupGateState } from "@/lib/use-signup-gate";

const here = () => location.pathname + location.search + location.hash;

function GoogleButton({ returnTo, label = "Continue with Google", variant = "solid", onError }: { returnTo: () => string; label?: string; variant?: "solid" | "line"; onError: (m: string) => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <>
      <Btn block variant={variant} glyph="G" busy={busy} onClick={async () => {
        setBusy(true); onError("");
        try { await signInWithGoogle(returnTo()); }
        catch (e) { setBusy(false); onError((e as Error)?.message?.includes("offline") ? "You're offline. Connect and try again." : "Google sign-in didn't open. Check your connection and try again."); }
      }}>{label}</Btn>
      {busy && <CosmicLoader kind="page" label="Opening Google sign-in" />}
    </>
  );
}

/** The sign-up step before payment. Comes back to this page with ?unlock=1 (pay step ready, nothing charged). */
export function SignupGate({ gate }: { gate: SignupGateState }) {
  const [err, setErr] = useState("");
  return (
    <BottomSheet open={gate.open} onClose={gate.close} title="Sign up to unlock" maxHeight="70svh" className="ps-sheet">
      <div className="sg">
        <p className="sg-lede">Your reports stay with you on any phone. One tap with Google, then you&apos;re back here to pay.</p>
        <ul className="sg-list">
          <li>Everything you made on this phone moves into your account</li>
          <li>Paid reports open on any phone you sign in on</li>
          <li>We only use your email to find your reports. No spam.</li>
        </ul>
        {gate.failed && !err && <p className="hf-error" role="alert">Sign-up didn&apos;t finish. Try again, and pick your Google account when it asks.</p>}
        <GoogleButton returnTo={unlockReturnPath} onError={setErr} />
        {err && <p className="hf-error" role="alert">{err}</p>}
        <Caption className="sg-fine">By continuing you agree to the <a href="/terms">Terms</a> and <a href="/privacy">Privacy</a>.</Caption>
      </div>
    </BottomSheet>
  );
}

/** Under a first result: "Save this to your account". Hidden when signed in, when sign-in is off, or once dismissed. */
export function SavePrompt({ what = "this" }: { what?: string }) {
  const a = useAccount();
  // renders nothing until the account is known (client only), so reading storage here can't mismatch hydration
  const [gone, setGone] = useState(() => { try { return localStorage.getItem("aa:save-dismissed") === "1"; } catch { return false; } });
  const [err, setErr] = useState("");
  if (!a || !a.auth || a.user || gone) return null;
  return (
    <aside className="sg-save f-in" aria-label="Save to your account">
      <div>
        <p className="sg-save__t">Save {what} to your account</p>
        <p className="sg-save__s">Open it on any phone. Free, one tap with Google.</p>
      </div>
      <GoogleButton returnTo={here} label="Sign up with Google" variant="line" onError={setErr} />
      {err && <p className="hf-error" role="alert">{err}</p>}
      <button type="button" className="sg-save__x f-cap" onClick={() => { setGone(true); try { localStorage.setItem("aa:save-dismissed", "1"); } catch {} }}>Hide this</button>
    </aside>
  );
}

/** Opens the header's sign-in sheet from anywhere (the menu drawer's "Sign in"). */
export const SIGNIN_EVENT = "aa:signin";

/** Header entry, every page. Signed out: "Sign in" (opens a small sheet). Signed in: the account initial → My profile. */
export function AccountChip() {
  const a = useAccount();
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    const on = () => setOpen(true);
    window.addEventListener(SIGNIN_EVENT, on);
    return () => window.removeEventListener(SIGNIN_EVENT, on);
  }, []);
  if (!a || !a.auth) return null;
  if (a.user) {
    const initial = (a.user.email ?? "?").slice(0, 1).toUpperCase();
    return <Link href="/me" className="fh-acct fh-acct--in" aria-label={`My profile${a.user.email ? `: ${a.user.email}` : ""}`}><span aria-hidden="true">{initial}</span><b className="fh-acct-t">My profile</b></Link>;
  }
  return (
    <>
      {/* "My profile" for everyone (owner, 19 Dec); signed out, the profile page is the sign-in */}
      <Link href="/me" className="fh-acct">My profile</Link>
      <BottomSheet open={open} onClose={() => setOpen(false)} title="Sign in" maxHeight="70svh" className="ps-sheet">
        <div className="sg">
          <p className="sg-lede">Keep your skies, your year ahead and your matches on every phone. Free.</p>
          <GoogleButton returnTo={here} onError={setErr} />
          {err && <p className="hf-error" role="alert">{err}</p>}
          <Caption className="sg-fine">Already made something here? It moves into your account, under <Link href="/me" onClick={() => setOpen(false)}>My profile</Link>.</Caption>
        </div>
      </BottomSheet>
    </>
  );
}
