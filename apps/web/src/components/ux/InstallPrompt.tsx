"use client";
/* eslint-disable @next/next/no-img-element */
/**
 * "Add to home screen", offered ONCE ever (no nagging): right after a Daily check-in, or on a second visit (another
 * day's session) after a quiet moment on home, Daily or My profile. Never on a first visit, never over a payment or a
 * result. Dismissing (or seeing it once) hides it for good. Android/desktop Chrome: the browser's own install
 * (beforeinstallprompt). iPhone Safari: a one-line how-to. Other browsers: nothing.
 */
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Btn } from "@/components/film";
import { track } from "../track";
import "@/components/share/share.css";

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
const DONE = "aa_install_dismissed";
const VISITS = "aa_visits";
const QUIET_PATHS = ["/", "/daily", "/me"];

const get = (k: string) => { try { return localStorage.getItem(k); } catch { return "1"; } };
const set = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };

export default function InstallPrompt({ delayMs = 9000 }: { delayMs?: number }) {
  const path = usePathname();
  const [evt, setEvt] = useState<BIP | null>(null);
  const [ios, setIos] = useState(false);
  const [show, setShow] = useState(false);
  const visits = useRef(0);

  useEffect(() => {
    if (get(DONE) || matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone) return;
    // a visit = a browser session (sessionStorage), counted once
    try {
      if (!sessionStorage.getItem("aa_visit")) { sessionStorage.setItem("aa_visit", "1"); set(VISITS, String(Number(get(VISITS) || 0) + 1)); }
    } catch { /* ignore */ }
    visits.current = Number(get(VISITS) || 0);
    const ua = navigator.userAgent;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIos(/iphone|ipad|ipod/i.test(ua) && /safari/i.test(ua) && !/crios|fxios|edgios|instagram|fban|fbav/i.test(ua));
    const onBip = (e: Event) => { e.preventDefault(); setEvt(e as BIP); };
    const onCheckin = () => { if (!get(DONE)) setShow(true); };
    window.addEventListener("beforeinstallprompt", onBip);
    window.addEventListener("aa:checked-in", onCheckin);
    return () => { window.removeEventListener("beforeinstallprompt", onBip); window.removeEventListener("aa:checked-in", onCheckin); };
  }, []);

  // second visit: after a quiet moment on a calm page (re-armed on every navigation, cancelled when leaving it)
  useEffect(() => {
    if (show || visits.current < 2 || !QUIET_PATHS.includes(path) || get(DONE)) return;
    const t = window.setTimeout(() => {
      if (document.querySelector("[role=dialog], .cl--overlay")) return; // a sheet or loader is open: not now
      setShow(true);
    }, delayMs);
    return () => clearTimeout(t);
  }, [path, show, delayMs, evt]);

  const can = !!evt || ios;
  useEffect(() => { if (show && can) { set(DONE, "1"); track("pwa_install_offered"); } }, [show, can]);

  function close() { set(DONE, "1"); setShow(false); }
  async function install() {
    if (!evt) return;
    track("pwa_install_prompted");
    await evt.prompt();
    const r = await evt.userChoice;
    track(r.outcome === "accepted" ? "pwa_installed" : "pwa_install_dismissed");
    setEvt(null); close();
  }

  if (!show || !can) return null;
  return (
    <div role="dialog" aria-label="Add AstroApocalypse to your home screen" className="ip">
      <div className="ip-top">
        <img src="/icon-192.png" alt="" width={44} height={44} />
        <div>
          <p className="ip-t">Keep your sky on your home screen</p>
          <p className="ip-s">{ios ? "Tap Share, then “Add to Home Screen”. Daily Kalesh is one tap away." : "Daily Kalesh and everything you made, one tap away. Free, no app store."}</p>
        </div>
      </div>
      <div className="ip-row">
        <Btn variant="line" onClick={close}>{ios ? "Got it" : "Not now"}</Btn>
        {!ios && <Btn onClick={install}>Add</Btn>}
      </div>
    </div>
  );
}
