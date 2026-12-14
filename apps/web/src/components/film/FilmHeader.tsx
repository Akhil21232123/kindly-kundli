"use client";
/** v4 site header: a tracked mono wordmark over the sky, transparent, plus a full-screen film menu. */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { MENU } from "@/lib/pricing";

export function FilmHeader() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [open]);
  return (
    <header className="fh">
      <Link href="/" className="fh-mark" aria-label="AstroApocalypse home">ASTRO<span>APOCALYPSE</span></Link>
      <button type="button" className="fh-menu" aria-expanded={open} aria-controls="fh-sheet" onClick={() => setOpen((o) => !o)}>{open ? "Close" : "Menu"}</button>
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
            <li><Link href="/me"><span className="f-cap">05</span><span className="fh-name">My skies</span><span className="f-cap">Saved on this phone</span></Link></li>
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
      <p className="ff-small">Positions computed with Drik Ganita methods (sidereal, Lahiri ayanamsa). Words drafted by AI from the computed facts, never the other way round. Birth details auto-delete after 30 days.</p>
      <nav className="ff-links f-cap" aria-label="Legal">
        <Link href="/how-we-calculate">How we calculate</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/refunds">Refunds</Link><Link href="/about">About</Link>
      </nav>
    </footer>
  );
}
