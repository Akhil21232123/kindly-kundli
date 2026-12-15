"use client";
/**
 * Sign-up before payment, and the account state for the header chip / save prompts.
 *   const gate = useSignupGate();  gate.run(() => pay())  → runs at once when signed in (or when sign-in isn't
 *   configured here: dev/tests), otherwise opens <SignupGate> ("Sign up to unlock"). After Google the person comes
 *   back to the same page with `?unlock=1`; useUnlockReturn() then scrolls to the pay step and highlights it.
 *   It never charges by itself: the person still taps pay.
 */
import { useCallback, useEffect, useState } from "react";

export type Account = { auth: boolean; user: { email: string | null } | null; ref?: string | null };
let cached: Promise<Account> | null = null;

/** One request per page load, shared by every caller. Offline / error = treat as no sign-in available (never block). */
export function loadAccount(): Promise<Account> {
  return (cached ??= fetch("/api/me/account", { cache: "no-store" })
    .then((r) => (r.ok ? (r.json() as Promise<Account>) : { auth: false, user: null }))
    .catch(() => { cached = null; return { auth: false, user: null }; }));
}
/** After sign-out (or any account change): forget the cached state and let every useAccount() re-read it. */
export const resetAccount = () => { cached = null; window.dispatchEvent(new Event("aa:account")); };

export function useAccount(): Account | null {
  const [a, setA] = useState<Account | null>(null);
  useEffect(() => {
    let on = true;
    const read = () => void loadAccount().then((x) => on && setA(x));
    read();
    window.addEventListener("aa:account", read);
    return () => { on = false; window.removeEventListener("aa:account", read); };
  }, []);
  return a;
}

/** The current page with `unlock=1` (and without one-shot params), as the place to come back to after Google. */
export function unlockReturnPath(): string {
  const u = new URL(location.href);
  for (const k of ["order", "auth", "unlock"]) u.searchParams.delete(k);
  u.searchParams.set("unlock", "1");
  return u.pathname + u.search + u.hash;
}

export function useSignupGate() {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => { void loadAccount(); }, []);  // warm: the pay tap shouldn't wait on this request
  useEffect(() => {
    // came back from Google without a session (cancelled / failed): reopen the step with a plain message
    const sp = new URLSearchParams(location.search);
    if (sp.get("unlock") !== "1" || sp.get("auth") !== "failed") return;
    // the address bar is only readable after hydration (the sheet portals into <body>)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFailed(true); setOpen(true);
    const u = new URL(location.href);
    u.searchParams.delete("unlock"); u.searchParams.delete("auth");
    history.replaceState(history.state, "", u.pathname + u.search + u.hash);
  }, []);
  const run = useCallback(async (fn: () => unknown) => {
    const a = await loadAccount();
    if (!a.auth || a.user) { fn(); return; }
    setOpen(true);
  }, []);
  return { run, open, failed, close: () => { setOpen(false); setFailed(false); } };
}
export type SignupGateState = ReturnType<typeof useSignupGate>;

/**
 * Back from the sign-up step (`?unlock=1`): bring the pay step into view and mark it ready (`data-ready` on the
 * element), then tidy the address bar. `selector` = the pay section.
 */
export function useUnlockReturn(selector: string, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    const sp = new URLSearchParams(location.search);
    if (sp.get("unlock") !== "1" || sp.get("auth") === "failed") return;
    const t = window.setTimeout(() => {
      const u = new URL(location.href);
      u.searchParams.delete("unlock"); u.searchParams.delete("auth");
      history.replaceState(history.state, "", u.pathname + u.search + u.hash);
      const el = document.querySelector<HTMLElement>(selector);
      if (!el) return;
      el.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      el.setAttribute("data-ready", "");
      el.querySelector<HTMLElement>("button:not([disabled])")?.focus({ preventScroll: true });
    }, 350);
    return () => clearTimeout(t);
  }, [selector, enabled]);
}
