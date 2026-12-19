"use client";
/**
 * Site header on every page (owner redesign spec, 17 Dec). Desktop (≥1024): a 3-column grid, wordmark left, the five
 * readings dead centre, Sign in + Menu right. Phones: wordmark + Menu only; Menu slides a drawer in from the right
 * (links, "Reveal my year ahead — Free", Sign in) over a dimmed backdrop. The drawer traps focus, closes on Esc, the
 * backdrop and any tap on a link. Taps get instant feedback from NavProgress (layout).
 */
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { MENU, MENU_DEEP } from "@/lib/pricing";
import { AccountChip, SIGNIN_EVENT } from "@/components/cosmic/SignupGate";
import { useAccount } from "@/lib/use-signup-gate";
import { BUSINESS_ADDRESS, BUSINESS_NAME, GRIEVANCE_EMAIL } from "@/lib/site/business";
import { OPEN_FORM_EVENT } from "@/components/home/events";
import { NAV_CANCEL } from "@/components/ux/NavProgress";

/** The wordmark always takes you home. Next's <Link> to the page you're already on does nothing, so on the landing it
 * scrolls back to the top, and if the landing film has moved on (birth form, rewind, card — the URL may already read
 * /id/…) it reloads a fresh landing. HomeFilm marks the page with data-home-phase while it's mounted. */
function goHome(e: MouseEvent) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  const phase = document.documentElement.dataset.homePhase;
  if (!phase) return; // another page: a normal navigation home
  e.preventDefault();
  if (phase === "live" && location.pathname === "/") {
    window.dispatchEvent(new Event(NAV_CANCEL));
    window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  } else location.assign("/");
}

/** The five readings, with which paths count as "here" (for the active state). */
const NAV: { href: string; label: string; pip?: "daily"; on: (p: string) => boolean }[] = [
  { href: "/chart", label: "My Chart", on: (p) => p === "/chart" || p.startsWith("/id/") },
  { href: "/check", label: "Match Check", on: (p) => p === "/check" || p.startsWith("/check/") || p.startsWith("/v/") },
  { href: "/forecast", label: "Year Ahead", on: (p) => p === "/forecast" || p.startsWith("/forecast/") },
  { href: "/daily", label: "Daily Alerts", pip: "daily", on: (p) => p.startsWith("/daily") },
  { href: "/ask", label: "Ask Astro", on: (p) => p === "/ask" || p.startsWith("/ask/") },
];
/** Desktop "More" menu (owner, 19 Dec): readings that don't fit the top bar. */
const MORE_NAV = [
  { href: "/numerology", name: "Numerology", sub: "Mulank, Bhagyank, name number" },
  { href: "/decide", name: "Big Decisions", sub: "Career, studies, love, money" },
  { href: "/gift", name: "Gift a year ahead", sub: "For a friend's birthday" },
];
const MORE = [
  { href: "/numerology", name: "Numerology" },
  { href: "/decide", name: "Big Decisions report" },
  { href: "/me", name: "My skies" },
  { href: "/gift", name: "Gift a year ahead" },
  { href: "/me#refer", name: "Refer a friend" },
  { href: "/how-we-calculate", name: "How we calculate" },
  { href: "/contact", name: "Help and contact" },
];

const Burger = () => <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>;
const Cross = () => <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>;

export function FilmHeader() {
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const path = usePathname();
  // a real "unread" pip (owner, 19 Dec): today's Daily Alert hasn't been opened on this phone yet. Set after mount (no
  // hydration mismatch); cleared the moment /daily is visited. Never a fake count.
  const [dailyNew, setDailyNew] = useState(false);
  useEffect(() => {
    const today = new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
    try {
      if (path.startsWith("/daily")) { localStorage.setItem("aa:daily-seen", today); setDailyNew(false); }
      else setDailyNew(localStorage.getItem("aa:daily-seen") !== today);
    } catch { setDailyNew(false); }
  }, [path]);
  const router = useRouter();
  useEffect(() => { setOpen(false); setMore(false); }, [path]);
  useEffect(() => {
    if (!more) return;
    const out = (e: PointerEvent) => { if (!moreRef.current?.contains(e.target as Node)) setMore(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setMore(false); (moreRef.current?.querySelector("button") as HTMLButtonElement | null)?.focus(); } };
    document.addEventListener("pointerdown", out); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", out); document.removeEventListener("keydown", esc); };
  }, [more]);
  const head = useRef<HTMLElement>(null);
  const menuBtn = useRef<HTMLButtonElement>(null);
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
    const items = () => Array.from(root.querySelectorAll<HTMLElement>("#fh-sheet a[href], #fh-sheet button"));
    // Esc closes; Tab cycles inside the drawer (focus trap); the page behind can't scroll
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpen(false); menuBtn.current?.focus(); return; }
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
  const here = (n: (typeof NAV)[number]) => (n.on(path) ? "page" : undefined);
  // Any tap on a link closes the drawer at once (a link to the page you're on doesn't change the path, so the effect
  // above wouldn't). "My Chart" on the landing opens the birth form in place when this phone has no sky yet.
  const onLink = (e: MouseEvent) => {
    const a = (e.target as HTMLElement).closest("a");
    if (!a) return;
    setOpen(false);
    if (a.getAttribute("href") === "/chart" && path === "/" && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      fetch("/api/me/skies", { cache: "no-store" }).then((r) => r.json()).then((j: { skies?: unknown[] }) => {
        if (j.skies?.length) router.push("/me");
        else { window.dispatchEvent(new Event(NAV_CANCEL)); window.dispatchEvent(new Event(OPEN_FORM_EVENT)); }
      }).catch(() => router.push("/chart"));
    }
  };
  const signIn = () => { setOpen(false); window.dispatchEvent(new Event(SIGNIN_EVENT)); };
  return (
    <header className="fh" ref={head} data-scrolled={(scrolled && !open) || undefined} onClick={onLink}>
      <Link href="/" className="fh-mark" aria-label="AstroApocalypse home" onClick={goHome}>Astro<span>Apocalypse</span></Link>
      <nav className="fh-nav" aria-label="Readings">
        {NAV.map((n) => <Link key={n.href} href={n.href} aria-current={here(n)}>{n.label}{n.pip === "daily" && dailyNew && <i className="fh-pip" title="Today's alert is waiting" aria-label="new today" />}</Link>)}
        <div className="fh-more-nav" ref={moreRef}>
          <button type="button" className="fh-more-b" aria-expanded={more} aria-controls="fh-more-pop" aria-current={MORE_NAV.some((m) => path.startsWith(m.href)) ? "page" : undefined} onClick={() => setMore((m) => !m)}>
            More<svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 3.5l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
          </button>
          {more && (
            <ul id="fh-more-pop" className="fh-more-pop">
              {MORE_NAV.map((m) => (
                <li key={m.href}><Link href={m.href} aria-current={path.startsWith(m.href) ? "page" : undefined}><b>{m.name}</b><span>{m.sub}</span></Link></li>
              ))}
            </ul>
          )}
        </div>
      </nav>
      <div className="fh-right">
        <AccountChip />
        <button ref={menuBtn} type="button" className="fh-menu" aria-expanded={open} aria-controls="fh-sheet" aria-label="Menu" onClick={() => setOpen((o) => !o)}><Burger /><span>Menu</span></button>
      </div>
      {open && <>
        <button type="button" className="fh-scrim" aria-label="Close menu" tabIndex={-1} onClick={() => setOpen(false)} />
        <nav id="fh-sheet" className="fh-sheet" aria-label="Main">
          <button type="button" className="fh-x" aria-label="Close menu" onClick={() => { setOpen(false); menuBtn.current?.focus(); }}><Cross /></button>
          <ul className="fh-main">
            {NAV.map((n) => (
              <li key={n.href}><Link href={n.href} aria-current={here(n)}>{n.label}{n.pip === "daily" && dailyNew && <i className="fh-pip" title="Today's alert is waiting" aria-label="new today" />}</Link></li>
            ))}
          </ul>
          <ul className="fh-more">
            {MORE.map((m) => (
              <li key={m.href}>
                <Link href={m.href} aria-current={path === m.href ? "page" : undefined}>
                  {m.name}{m.href === "/me" && <span className="f-cap">{acct?.user ? "In your account" : acct?.auth ? "Sign in to keep them" : "Saved on this phone"}</span>}
                </Link>
              </li>
            ))}
          </ul>
          <div className="fh-cta">
            <Link href="/forecast" className="f-btn f-btn--solid f-btn--block"><span>Reveal my year ahead — Free</span><span aria-hidden="true" className="f-btn__glyph">→</span></Link>
            {acct?.auth && !acct.user && <button type="button" className="f-btn f-btn--line f-btn--block fh-signin" onClick={signIn}><span>Sign in</span></button>}
            {acct?.user && <Link href="/me" className="f-btn f-btn--line f-btn--block"><span>My account</span></Link>}
            <p className="f-cap fh-foot">Drik Ganita maths, Lahiri ayanamsa. AI can make mistakes. <a href={`mailto:${GRIEVANCE_EMAIL}`}>{GRIEVANCE_EMAIL}</a></p>
          </div>
        </nav>
      </>}
    </header>
  );
}

const LEGAL = [
  { href: "/privacy", name: "Privacy policy" },
  { href: "/terms", name: "Terms of use" },
  { href: "/refunds", name: "Cancellation and refunds" },
  { href: "/shipping", name: "Shipping and delivery" },
];

export function FilmFooter() {
  return (
    <footer className="ff">
      <div className="ff-in">
        <div className="ff-brand">
          <Link href="/" className="fh-mark" onClick={goHome}>Astro<span>Apocalypse</span></Link>
          <p className="ff-small">Real Vedic astrology from your exact birth sky, in plain English. Positions computed with Drik Ganita methods (sidereal, Lahiri ayanamsa). Birth details auto-delete after 30 days.</p>
        </div>
        <nav className="ff-cols" aria-label="Footer">
          <div><h2>Readings</h2><ul>{[...MENU, ...MENU_DEEP].map((m) => <li key={m.href}><Link href={m.href}>{m.name}</Link></li>)}</ul></div>
          <div><h2>Company</h2><ul>
            <li><Link href="/about">About</Link></li><li><Link href="/how-we-calculate">How we calculate</Link></li>
            <li><Link href="/me#refer">Refer a friend</Link></li><li><Link href="/gift">Gift a year ahead</Link></li>
            <li><Link href="/group">Friend group chart</Link></li><li><Link href="/daily/exam">Exam-day best time</Link></li>
            <li><Link href="/ambassador">Campus ambassadors</Link></li><li><Link href="/contact">Help and contact</Link></li>
          </ul></div>
          <div><h2>Legal</h2><ul>{LEGAL.map((l) => <li key={l.href}><Link href={l.href}>{l.name}</Link></li>)}</ul></div>
        </nav>
        <div className="ff-base">
          <p className="ai-note">AstroApocalypse is AI and can make mistakes. Please double-check important things.</p>
          <p>AstroApocalypse is run by {BUSINESS_NAME}, {BUSINESS_ADDRESS}. Grievances: <a href={`mailto:${GRIEVANCE_EMAIL}`}>{GRIEVANCE_EMAIL}</a>. Payments by Razorpay.</p>
        </div>
      </div>
    </footer>
  );
}
