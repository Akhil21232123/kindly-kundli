"use client";
/**
 * Share & save (PRD 01 §5.6 / AC-48..50, PRD 02 §5.4 / AC-37). WhatsApp (primary after payment), Instagram story
 * (Web Share API with the /api/card PNG, download fallback), copy the challenge link (/c/[id]).
 * Save: Continue with Google · Email (magic link by default, 6-digit code when EMAIL_MODE = "code").
 * Hidden entirely when sign-in isn't available or the user is already signed in.
 */
import { useEffect, useRef, useState } from "react";
import { BottomSheet, Button, Icon, TextInput, toast } from "@/components/ds";
import { authAvailable, EMAIL_MODE, getUser, sendEmailOtp, signInWithGoogle, verifyEmailOtp, whenIdle } from "./auth";
import { track } from "@/lib/analytics";
import type { FreeResult } from "./lib";

const origin = () => (typeof location !== "undefined" ? location.origin : "");

/** Unpaid share text carries no part of the score (design v3 §9). */
export function shareText(_r: FreeResult, exact: number | null) {
  return exact != null
    ? `We got ${exact}/100 on AstroApocalypse. Kindly check your kundli before you text back:`
    : "Score sealed. Check yours before you text back:";
}

export function SharePanel({ r, exact, surface, primary, compact }: { r: FreeResult; exact: number | null; surface: string; primary?: boolean; compact?: boolean }) {
  const [busy, setBusy] = useState(false);
  const url = `${origin()}/c/${r.id}`;
  const text = shareText(r, exact);
  const wa = `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`;

  async function story() {
    track("share_click", { surface, channel: "instagram" }, r.id);
    setBusy(true);
    try {
      const res = await fetch(`/api/card/${r.id}?fmt=story`);
      if (!res.ok) throw new Error("card");
      const blob = await res.blob();
      const file = new File([blob], "astroapocalypse-story.png", { type: "image/png" });
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      if (nav.canShare?.({ files: [file] })) {
        await nav.share({ files: [file], title: "AstroApocalypse", text });
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        toast("Story card saved. Post it from your gallery.", { tone: "success" });
      }
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") toast("Couldn't make the story card. Try again.", { tone: "error" });
    } finally { setBusy(false); }
  }
  async function copy() {
    track("share_click", { surface, channel: "copy" }, r.id);
    try { await navigator.clipboard.writeText(url); toast("Link copied. Whoever opens it gets challenged.", { tone: "success", icon: "copy" }); }
    catch { toast(url); }
  }
  return (
    <div className={`grid gap-2 ${compact ? "" : "desk:gap-3"}`} data-share-panel>
      <Button id={primary ? "share-primary" : undefined} variant={primary ? "primary" : "secondary"} size={primary ? "L" : "M"} block iconLeft="whatsapp" iconRight={false}
        href={wa} target="_blank" rel="noopener noreferrer" onClick={() => track("share_click", { surface, channel: "whatsapp" }, r.id)}>
        Share to WhatsApp
      </Button>
      <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}>
        <Button variant="secondary" block iconLeft="instagram" loading={busy} loadingLabel="Making your story card" onClick={story}>Instagram story</Button>
        <Button variant="secondary" block iconLeft="copy" onClick={copy}>Copy link</Button>
      </div>
    </div>
  );
}

/* ---------- Save prompt ---------- */
export function useCanSave() {
  const [can, setCan] = useState(false);
  useEffect(() => {
    if (!authAvailable()) return;
    let alive = true;
    const cancel = whenIdle(() => { getUser().then((u) => { if (alive) setCan(!u); }).catch(() => { if (alive) setCan(true); }); });
    return () => { alive = false; cancel(); };
  }, []);
  return can;
}

export function SaveOptions({ returnTo, onDone }: { returnTo: string; onDone?: () => void }) {
  const [mode, setMode] = useState<"choose" | "email" | "sent">("choose");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [cool, setCool] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (cool <= 0) return;
    const t = window.setTimeout(() => setCool((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cool]);

  async function google() {
    track("signup_start", { method: "google" });
    setBusy(true);
    try { await signInWithGoogle(returnTo); } catch { setBusy(false); toast("Sign-in didn't go through — try again", { tone: "error" }); }
  }
  async function send() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setErr("Enter a valid email address."); return; }
    setBusy(true); setErr(null);
    track("signup_start", { method: "email" });
    try { await sendEmailOtp(email, returnTo); setMode("sent"); setCool(30); if (EMAIL_MODE === "code") requestAnimationFrame(() => codeRef.current?.focus()); }
    catch { setErr("Couldn't send it. Check the address and try again."); }
    finally { setBusy(false); }
  }
  async function verify(c: string) {
    setBusy(true); setErr(null);
    try { await verifyEmailOtp(email, c); toast("Saved. Find it in My checks on any phone.", { tone: "success" }); onDone?.(); }
    catch { setErr("That code didn't work. Check it and try again."); setCode(""); }
    finally { setBusy(false); }
  }

  if (mode === "sent") {
    return (
      <div className="grid gap-3" role="status">
        {EMAIL_MODE === "code" ? (
          <>
            <p className="t-body">We sent a 6-digit code to <b>{email}</b>.</p>
            <TextInput ref={codeRef} label="6-digit code" inputMode="numeric" autoComplete="one-time-code" enterKeyHint="done" maxLength={6} pattern="[0-9]*"
              value={code} error={err ?? undefined}
              onChange={(e) => { const v = e.target.value.replace(/\D/g, "").slice(0, 6); setCode(v); if (v.length === 6) void verify(v); }} />
          </>
        ) : (
          <p className="t-body flex items-start gap-2"><Icon name="mail" size={20} className="mt-0.5 flex-none" />Check your inbox — tap the link to save your checks.</p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button variant="tertiary" disabled={cool > 0 || busy} onClick={send}>{cool > 0 ? `Resend in ${cool}s` : "Resend"}</Button>
          <Button variant="tertiary" onClick={() => { setMode("email"); setCode(""); setErr(null); }}>Change email</Button>
        </div>
      </div>
    );
  }
  if (mode === "email") {
    return (
      <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); void send(); }}>
        <TextInput label="Email" type="email" inputMode="email" autoComplete="email" enterKeyHint="send" value={email} error={err ?? undefined}
          onChange={(e) => setEmail(e.target.value)} ignorePasswordManagers={false} autoFocus />
        <Button type="submit" variant="secondary" block loading={busy} iconLeft="mail">{EMAIL_MODE === "code" ? "Email me a code" : "Email me a sign-in link"}</Button>
        <Button variant="tertiary" onClick={() => setMode("choose")}>Back</Button>
      </form>
    );
  }
  return (
    <div className="grid gap-2">
      <Button variant="secondary" block iconLeft="google" loading={busy} onClick={google}>Continue with Google</Button>
      <Button variant="secondary" block iconLeft="mail" onClick={() => setMode("email")}>{EMAIL_MODE === "code" ? "Email me a code" : "Email me a sign-in link"}</Button>
    </div>
  );
}

const SEEN = "aa_save_prompt";
/** Mobile save sheet: after 40% of the report or 20s, once per visit, at most two visits (PRD 01 §5.6). */
export function SaveSheet({ enabled, returnTo, reportRef }: { enabled: boolean; returnTo: string; reportRef: React.RefObject<HTMLElement | null> }) {
  const can = useCanSave();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!enabled || !can) return;
    try {
      if (sessionStorage.getItem(SEEN)) return;
      if (Number(localStorage.getItem(SEEN) || 0) >= 2) return;
    } catch { /* ignore */ }
    let fired = false;
    const fire = () => {
      if (fired) return;
      fired = true;
      try { sessionStorage.setItem(SEEN, "1"); localStorage.setItem(SEEN, String(Number(localStorage.getItem(SEEN) || 0) + 1)); } catch { /* ignore */ }
      setOpen(true);
      track("signup_prompt_view", {});
    };
    const t = window.setTimeout(fire, 20_000);
    const onScroll = () => {
      const el = reportRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      if ((window.innerHeight - r.top) / Math.max(1, r.height) >= 0.4) fire();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { clearTimeout(t); window.removeEventListener("scroll", onScroll); };
  }, [enabled, can, reportRef]);
  if (!can) return null;
  return (
    <BottomSheet open={open} onClose={() => setOpen(false)} title="Save this forever and find it on any phone.">
      <div className="pb-2"><SaveOptions returnTo={returnTo} onDone={() => setOpen(false)} /></div>
    </BottomSheet>
  );
}

/** Desktop "Share & save" column save block. */
export function SaveInline({ returnTo }: { returnTo: string }) {
  const can = useCanSave();
  useEffect(() => { if (can) track("signup_prompt_view", {}); }, [can]);
  if (!can) return null;
  return (
    <div className="space-y-3" style={{ borderTop: "1px solid var(--rule)", paddingTop: 14 }}>
      <h3 className="ck-lbl"><b>Save this forever</b></h3>
      <p className="ck-legal" style={{ margin: "0 0 4px" }}>Find it on any phone or laptop. No password.</p>
      <SaveOptions returnTo={returnTo} />
    </div>
  );
}
