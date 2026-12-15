"use client";
/** v4 site header: a tracked mono wordmark over the sky, transparent, plus a full-screen film menu. */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MENU } from "@/lib/pricing";
import { AccountChip } from "@/components/cosmic/SignupGate";
import { useAccount } from "@/lib/use-signup-gate";

export function FilmHeader() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  const head = useRef<HTMLElement>(null);
  const acct = useAccount();
  useEffect(() => {
    if (!open) return;
    const root = head.current!;
    const items = () => Array.from(root.querySelectorAll<HTMLElement>("a[href], button"));
    // Esc closes; Tab cycles inside the header + menu (focus trap); the page behind can't scroll
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpen(false); root.querySelector<HTMLElement>(".fh-menu")?.focus(); return; }
      if (e.key !== "Tab") return;
      const f = items(); if (!f.length) return;
      const i = f.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && (i === f.length - 1 || i === -1)) { e.preventDefault(); f[0].focus(); }
    };
    document.addEventListener("keydown", k);
    const html = document.documentElement, prev = [html.style.overflow, document.body.style.overflow];
    html.style.overflow = "hidden"; document.body.style.overflow = "hidden";
    root.querySelector<HTMLElement>("#fh-sheet a")?.focus();
    return () => { document.removeEventListener("keydown", k); html.style.overflow = prev[0]; document.body.style.overflow = prev[1]; };
  }, [open]);
  return (
    <header className="fh" ref={head}>
      <Link href="/" className="fh-mark" aria-label="AstroApocalypse home">Astro<span>Apocalypse</span></Link>
      <div className="fh-right">
        {!open && <AccountChip />}
        <button type="button" className="fh-menu" aria-expanded={open} aria-controls="fh-sheet" onClick={() => setOpen((o) => !o)}>{open ? "Close" : "Menu"}</button>
      </div>
      {open && (
        <nav id="fh-sheet" className="fh-sheet" aria-label="Main">
          <ol>
            {MENU.map((m, i) => (
              <li key={m.href}>
                <Link href={m.href} aria-current={path === m.href ? "page" : undefined}>
                  <span className="f-cap">{String(i + 1).padStart(2, "0")}</span>
                  <span className="fh-name">{m.name}</span>
                  <span className="f-cap">{m.price}</span>
                </Link>
              </li>
            ))}
            <li><Link href="/me"><span className="f-cap">05</span><span className="fh-name">My skies</span><span className="f-cap">{acct?.user ? "In your account" : acct?.auth ? "Sign up to keep them" : "Saved on this phone"}</span></Link></li>
          </ol>
          <p className="f-cap fh-foot">Drik Ganita maths · Lahiri ayanamsa · For entertainment only</p>
        </nav>
      )}
    </header>
  );
}

export function FilmFooter() {
  return (
    <footer className="ff">
      <p className="f-cap">AstroApocalypse · Indian astrology, done properly · For entertainment only</p>
      <p className="ff-small">Positions computed with Drik Ganita methods (sidereal, Lahiri ayanamsa). Birth details auto-delete after 30 days.</p>
      <nav className="ff-links f-cap" aria-label="Legal">
        <Link href="/how-we-calculate">How we calculate</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/refunds">Refunds</Link><Link href="/contact">Contact</Link><Link href="/about">About</Link>
      </nav>
    </footer>
  );
}
