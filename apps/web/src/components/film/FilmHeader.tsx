"use client";
/**
 * Site header on every page: wordmark, the four readings (desktop), Sign up / account chip and a full-screen menu
 * (phones: everything; desktop: the rest of the site). Fixed, with a dark glass backing from the first frame (owner,
 * 16 Dec: more visible) that goes near-solid once the page scrolls; the active reading is gold. The menu traps focus, closes on Esc and on navigation. Taps get instant
 * feedback from NavProgress (layout).
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { MENU, MENU_DEEP } from "@/lib/pricing";
import { AccountChip } from "@/components/cosmic/SignupGate";
import { useAccount } from "@/lib/use-signup-gate";
import { BUSINESS_ADDRESS, BUSINESS_NAME, GRIEVANCE_EMAIL } from "@/lib/site/business";
import { OPEN_FORM_EVENT } from "@/components/home/events";

/** Which reading a path belongs to (for the active state). */
const SECTION: Record<string, (p: string) => boolean> = {
  "/": (p) => p === "/" || p.startsWith("/id/"),
  "/check": (p) => p === "/check" || p.startsWith("/check/") || p.startsWith("/v/"),
  "/2027": (p) => p === "/2027" || p.startsWith("/2027/") || p.startsWith("/gift"),
  "/daily": (p) => p.startsWith("/daily"),
  "/ask": (p) => p === "/ask" || p.startsWith("/ask/"),
  "/decide": (p) => p === "/decide" || p.startsWith("/decide/"),
};
const MORE = [
  { href: "/me", name: "My skies" },
  { href: "/me#refer", name: "Refer a friend" },
  { href: "/gift", name: "Gift a 2027" },
  { href: "/how-we-calculate", name: "How we calculate" },
  { href: "/contact", name: "Help and contact" },
];

export function FilmHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  const head = useRef<HTMLElement>(null);
  const acct = useAccount();
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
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
  const here = (href: string) => (SECTION[href]?.(path) ? "page" : undefined);
  // Any tap on a link closes the menu at once (a link to the page you're on doesn't change the path, so the effect
  // above wouldn't). "Your sky" on the landing opens the birth form instead of reloading the same page.
  const onLink = (e: MouseEvent) => {
    const a = (e.target as HTMLElement).closest("a");
    if (!a) return;
    setOpen(false);
    if (a.getAttribute("href") === "/" && path === "/" && !a.classList.contains("fh-mark")) { e.preventDefault(); window.dispatchEvent(new Event(OPEN_FORM_EVENT)); }
  };
  return (
    <header className="fh" ref={head} data-scrolled={(scrolled && !open) || undefined} onClick={onLink}>
      <Link href="/" className="fh-mark" aria-label="AstroApocalypse home">Astro<span>Apocalypse</span></Link>
      <nav className="fh-nav" aria-label="Readings">
        {MENU.map((m) => <Link key={m.href} href={m.href} aria-current={here(m.href)}>{m.short}</Link>)}
        <Link href={MENU_DEEP[0].href} aria-current={here(MENU_DEEP[0].href)}>{MENU_DEEP[0].short}</Link>
      </nav>
      <div className="fh-right">
        {!open && <AccountChip />}
        <button type="button" className="fh-menu" aria-expanded={open} aria-controls="fh-sheet" onClick={() => setOpen((o) => !o)}>{open ? "Close" : "Menu"}</button>
      </div>
      {open && (
        <nav id="fh-sheet" className="fh-sheet" aria-label="Main">
          <ul className="fh-main">
            {[...MENU, ...MENU_DEEP].map((m) => (
              <li key={m.href}>
                <Link href={m.href} aria-current={here(m.href)}>
                  <span className="fh-name">{m.name}</span>
                  <span className="f-cap">{m.price}</span>
                </Link>
              </li>
            ))}
          </ul>
          <ul className="fh-more">
            {MORE.map((m) => (
              <li key={m.href}>
                <Link href={m.href} aria-current={path === m.href ? "page" : undefined}>
                  {m.name}{m.href === "/me" && <span className="f-cap">{acct?.user ? "In your account" : acct?.auth ? "Sign up to keep them" : "Saved on this phone"}</span>}
                </Link>
              </li>
            ))}
          </ul>
          <p className="f-cap fh-foot">Drik Ganita maths, Lahiri ayanamsa. For entertainment only. <a href={`mailto:${GRIEVANCE_EMAIL}`}>{GRIEVANCE_EMAIL}</a></p>
        </nav>
      )}
    </header>
  );
}

const LEGAL = [
  { href: "/privacy", name: "Privacy policy" },
  { href: "/terms", name: "Terms of use" },
  { href: "/refunds", name: "Refunds and cancellations" },
  { href: "/shipping", name: "Shipping and delivery" },
];

export function FilmFooter() {
  return (
    <footer className="ff">
      <div className="ff-in">
        <div className="ff-brand">
          <Link href="/" className="fh-mark">Astro<span>Apocalypse</span></Link>
          <p className="ff-small">Real Vedic astrology from your exact birth sky, in plain English. Positions computed with Drik Ganita methods (sidereal, Lahiri ayanamsa). Birth details auto-delete after 30 days.</p>
        </div>
        <nav className="ff-cols" aria-label="Footer">
          <div><h2>Readings</h2><ul>{[...MENU, ...MENU_DEEP].map((m) => <li key={m.href}><Link href={m.href}>{m.name}</Link></li>)}</ul></div>
          <div><h2>Company</h2><ul>
            <li><Link href="/about">About</Link></li><li><Link href="/how-we-calculate">How we calculate</Link></li>
            <li><Link href="/me#refer">Refer a friend</Link></li><li><Link href="/gift">Gift a 2027</Link></li>
            <li><Link href="/group">Friend group chart</Link></li><li><Link href="/daily/exam">Exam-day best time</Link></li>
            <li><Link href="/ambassador">Campus ambassadors</Link></li><li><Link href="/contact">Help and contact</Link></li>
          </ul></div>
          <div><h2>Legal</h2><ul>{LEGAL.map((l) => <li key={l.href}><Link href={l.href}>{l.name}</Link></li>)}</ul></div>
        </nav>
        <div className="ff-base">
          <p><b>For entertainment only.</b> Not advice on health, money, relationships or marriage.</p>
          <p>AstroApocalypse is run by {BUSINESS_NAME}, {BUSINESS_ADDRESS}. Grievances: <a href={`mailto:${GRIEVANCE_EMAIL}`}>{GRIEVANCE_EMAIL}</a>. Payments by Razorpay.</p>
        </div>
      </div>
    </footer>
  );
}
