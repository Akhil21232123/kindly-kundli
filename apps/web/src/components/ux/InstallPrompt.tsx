"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";
import { track } from "../track";

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
const KEY = "aa_install_dismissed";

/**
 * Add-to-home-screen card. Mount it only after the user has seen value (the paid report).
 * Shown once; "Not now" hides it for good (no nagging). iOS has no beforeinstallprompt, so it gets a short hint.
 */
export default function InstallPrompt({ delayMs = 6000 }: { delayMs?: number }) {
  const [evt, setEvt] = useState<BIP | null>(null);
  const [ios, setIos] = useState(false);
  const [show, setShow] = useState(false);

  useEffect(() => {
    try { if (localStorage.getItem(KEY)) return; } catch {}
    if (window.matchMedia("(display-mode: standalone)").matches) return;
    const onBip = (e: Event) => { e.preventDefault(); setEvt(e as BIP); };
    window.addEventListener("beforeinstallprompt", onBip);
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) && !("standalone" in navigator && (navigator as { standalone?: boolean }).standalone);
    setIos(isIos);
    const t = setTimeout(() => setShow(true), delayMs);
    return () => { window.removeEventListener("beforeinstallprompt", onBip); clearTimeout(t); };
  }, [delayMs]);

  function dismiss() { try { localStorage.setItem(KEY, "1"); } catch {} setShow(false); }
  async function install() {
    if (!evt) return;
    track("pwa_install_prompted");
    await evt.prompt();
    const r = await evt.userChoice;
    track(r.outcome === "accepted" ? "pwa_installed" : "pwa_install_dismissed");
    setEvt(null); dismiss();
  }

  if (!show || (!evt && !ios)) return null;
  return (
    <div role="dialog" aria-label="Add AstroApocalypse to your home screen" className="fixed inset-x-3 z-40 mx-auto max-w-md border border-[var(--ink)] bg-[var(--paper)]"
      style={{ bottom: "max(12px, env(safe-area-inset-bottom))" }}>
      <div className="t-label flex justify-between border-b border-[var(--ink)] px-4 py-2"><span>Install</span><span style={{ color: "var(--ink-3)" }}>Free</span></div>
      <div className="flex items-center gap-3 p-4">
        <img src="/brand/mark.svg" alt="" width={44} height={44} />
        <div className="flex-1 text-sm leading-snug">
          <div className="font-semibold">Keep AstroApocalypse on your home screen</div>
          <div style={{ color: "var(--ink-2)" }}>{ios ? "Tap Share, then “Add to Home Screen”. Daily Kalesh, one tap away." : "Daily Kalesh forecast and your checks, one tap away. Free."}</div>
        </div>
      </div>
      <div className="flex gap-2 px-4 pb-4">
        <button type="button" onClick={dismiss} className="ds-btn ds-btn--secondary flex-1"><span className="ds-btn__inner"><span className="ds-btn__label">Not now</span></span></button>
        {!ios && <button type="button" onClick={install} className="ds-btn ds-btn--primary ds-btn--M flex-1"><span className="ds-btn__inner"><span className="ds-btn__label">Add to home screen</span></span></button>}
      </div>
    </div>
  );
}
