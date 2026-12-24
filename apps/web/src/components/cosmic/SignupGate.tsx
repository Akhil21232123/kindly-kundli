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
import { sendEmailOtp, signInWithGoogle, verifyEmailOtp } from "@/lib/auth-client";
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

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/** Supabase's own messages, in plain words. */
function emailError(e: unknown, step: "send" | "verify") {
  const m = String((e as Error)?.message ?? "");
  if (/offline/i.test(m)) return "You're offline. Connect and try again.";
  if (/after \d+ seconds|rate limit|too many/i.test(m)) return "Too many tries. Wait a minute, then ask for a new code.";
  if (step === "verify") return "That code didn't work. Check it, or ask for a new one.";
  if (/not authorized|invalid/i.test(m)) return "We couldn't send to that email. Check it and try again.";
  return "We couldn't send the code. Check your connection and try again.";
}

/**
 * Sign up / sign in with email (owner, 24 Dec), next to Google: we email a short code, the person types it here, so
 * it works even when the mail app opens links in another browser. The email also carries a sign-in link.
 * `after` runs once signed in (default: reload to `returnTo`, which carries the account to the server).
 */
/** Off until email can be sent from astroapocalypse.com (DNS records for Resend): NEXT_PUBLIC_EMAIL_SIGNIN=true turns it on. */
const EMAIL_ON = process.env.NEXT_PUBLIC_EMAIL_SIGNIN === "true";

export function EmailSignIn(p: { returnTo: () => string; after?: () => void }) {
  return EMAIL_ON ? <EmailSignInForm {...p} /> : null;
}

function EmailSignInForm({ returnTo, after }: { returnTo: () => string; after?: () => void }) {
  const [step, setStep] = useState<"idle" | "email" | "code">("idle");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [cool, setCool] = useState(0);
  useEffect(() => {
    if (cool <= 0) return;
    const t = setTimeout(() => setCool((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cool]);

  const send = async () => {
    if (!EMAIL_RE.test(email.trim())) { setErr("Type your full email, like name@gmail.com."); return; }
    setBusy(true); setErr("");
    try { await sendEmailOtp(email, returnTo()); setStep("code"); setCode(""); setCool(45); }
    catch (e) { setErr(emailError(e, "send")); }
    finally { setBusy(false); }
  };
  const verify = async () => {
    const c = code.replace(/\D/g, "");
    if (c.length < 6) { setErr("Type the code from the email."); return; }
    setBusy(true); setErr("");
    try {
      await verifyEmailOtp(email, c);
      if (after) { after(); return; }
      // a full load, so the server sees the new session (same address: reload)
      const to = returnTo();
      if (to === here()) location.reload(); else location.assign(to);
    } catch (e) { setErr(emailError(e, "verify")); setBusy(false); }
  };

  if (step === "idle") return <Btn block variant="line" glyph="@" onClick={() => setStep("email")}>Continue with email</Btn>;
  return (
    <form className="sg-email" onSubmit={(e) => { e.preventDefault(); void (step === "email" ? send() : verify()); }} noValidate>
      {step === "email" ? (
        <label className="sg-email__f">
          <span className="f-cap">Your email</span>
          <input className="f-input" type="email" inputMode="email" autoComplete="email" autoFocus placeholder="name@gmail.com"
            value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
      ) : (
        <>
          <p className="sg-email__sent">We sent a code to <b>{email.trim()}</b>. It can take a minute; check spam too.</p>
          <label className="sg-email__f">
            <span className="f-cap">Code from the email</span>
            <input className="f-input sg-email__code" type="text" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={8}
              placeholder="123456" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 8))} />
          </label>
        </>
      )}
      {err && <p className="hf-error" role="alert">{err}</p>}
      <Btn block type="submit" busy={busy}>{step === "email" ? "Email me a code" : "Sign in"}</Btn>
      {step === "code" && (
        <p className="sg-email__alt">
          <button type="button" className="sg-email__link" disabled={cool > 0 || busy} onClick={() => void send()}>{cool > 0 ? `Send a new code in ${cool}s` : "Send a new code"}</button>
          {" · "}
          <button type="button" className="sg-email__link" onClick={() => { setStep("email"); setErr(""); }}>Change email</button>
        </p>
      )}
    </form>
  );
}

/** The sign-up step before payment. Comes back to this page with ?unlock=1 (pay step ready, nothing charged). */
export function SignupGate({ gate }: { gate: SignupGateState }) {
  const [err, setErr] = useState("");
  return (
    <BottomSheet open={gate.open} onClose={gate.close} title="Sign up to unlock" maxHeight="70svh" className="ps-sheet">
      <div className="sg">
        <p className="sg-lede">Your reports stay with you on any phone. Sign up with Google{EMAIL_ON ? " or your email" : ""}, then you&apos;re back here to pay.</p>
        <ul className="sg-list">
          <li>Everything you made on this phone moves into your account</li>
          <li>Paid reports open on any phone you sign in on</li>
          <li>We only use your email to find your reports. No spam.</li>
        </ul>
        {gate.failed && !err && <p className="hf-error" role="alert">Sign-up didn&apos;t finish. Try again, and pick your Google account when it asks.</p>}
        <GoogleButton returnTo={unlockReturnPath} onError={setErr} />
        {err && <p className="hf-error" role="alert">{err}</p>}
        <EmailSignIn returnTo={unlockReturnPath} />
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
        <p className="sg-save__s">Open it on any phone. Free, with Google{EMAIL_ON ? " or your email" : ""}.</p>
      </div>
      <GoogleButton returnTo={here} label="Sign up with Google" variant="line" onError={setErr} />
      {err && <p className="hf-error" role="alert">{err}</p>}
      <EmailSignIn returnTo={here} />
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
          <EmailSignIn returnTo={here} />
          <Caption className="sg-fine">Already made something here? It moves into your account, under <Link href="/me" onClick={() => setOpen(false)}>My profile</Link>.</Caption>
        </div>
      </BottomSheet>
    </>
  );
}
