"use client";
/**
 * Landing hero visual (owner spec, 17 Dec): a faint Kundli wheel turning behind a deck of four sample readings that
 * revolves every 4.5 s. The front card is one link to its flow; a card peeking from behind, or a dot, brings it
 * forward. Pauses on hover / keyboard focus, and doesn't auto-cycle with reduced motion or in a hidden tab.
 * These are SAMPLES (fixed copy, Indian graha names, classical meanings): blurring a sample's own last line is the
 * curiosity gap. A real person's paid content is never sent to the browser before payment (CLAUDE.md rule 2).
 */
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

const RASHI = ["मेष", "वृषभ", "मिथुन", "कर्क", "सिंह", "कन्या", "तुला", "वृश्चिक", "धनु", "मकर", "कुंभ", "मीन"];
const at = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return [Math.round((300 + r * Math.cos(a)) * 100) / 100, Math.round((300 + r * Math.sin(a)) * 100) / 100] as const;
};

/** The 12-house zodiac ring + North Indian kundli, drawn in gold line art (decorative). */
function KundliWheel() {
  return (
    <svg viewBox="0 0 600 600" className="hd-wheel" fill="none" aria-hidden="true">
      {[295, 270, 215, 190].map((r) => <circle key={r} cx="300" cy="300" r={r} />)}
      {Array.from({ length: 72 }, (_, i) => {
        const [x1, y1] = at(270, i * 5), [x2, y2] = at(i % 6 === 0 ? 295 : 283, i * 5);
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />;
      })}
      {RASHI.map((name, i) => {
        const deg = i * 30 - 90, [x1, y1] = at(190, deg - 15), [x2, y2] = at(270, deg - 15), [tx, ty] = at(242, deg);
        return (
          <g key={name}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} />
            <text x={tx} y={ty} textAnchor="middle" dominantBaseline="middle" transform={`rotate(${i * 30} ${tx} ${ty})`} lang="hi">{name}</text>
          </g>
        );
      })}
      <path d="M170 170H430V430H170Z M170 170L430 430 M430 170L170 430 M300 170L430 300L300 430L170 300Z" />
    </svg>
  );
}

type Card = { key: string; badge: string; href: string; visual: ReactNode; title?: string; text: ReactNode; locked: string };

const CARDS: Card[] = [
  {
    key: "year", badge: "2027 Forecast", href: "/2027",
    visual: (
      <div className="hd-time" aria-hidden="true">
        <div className="hd-bar"><i /><b /></div>
        <div className="hd-months">{["Jan", "Mar", "May", "Jul", "Sep", "Dec"].map((m) => <span key={m}>{m}</span>)}</div>
      </div>
    ),
    title: "May – Aug 2027: Major shift",
    text: <>Shani crosses your 10th house of work. Expect your career to ask for a big, slow decision…</>,
    locked: "…and the months that reward patience most.",
  },
  {
    key: "match", badge: "Match Check", href: "/check",
    visual: (
      <svg viewBox="0 0 100 100" className="hd-ring" role="img" aria-label="Sample score: 26 out of 36">
        <circle cx="50" cy="50" r="42" className="hd-ring__track" />
        <circle cx="50" cy="50" r="42" className="hd-ring__fill" pathLength={36} strokeDasharray="26 36" transform="rotate(-90 50 50)" />
        <text x="50" y="55" textAnchor="middle">26 / 36</text>
      </svg>
    ),
    title: "Compatibility: High intensity",
    text: <>Strong Shukra–Mangal pull, but watch for ego clashes around…</>,
    locked: "…plans, families and who decides.",
  },
  {
    key: "ask", badge: "Ask Astro", href: "/ask",
    visual: (
      <div className="hd-chat">
        <p className="hd-you"><b>You:</b> Should I switch jobs in 2027?</p>
        <p className="hd-astro"><b>Astro:</b> Your Mahadasha favours a move after March. Avoid…</p>
      </div>
    ),
    text: null,
    // Budh is vakri 11 Jun – 5 Jul 2027 (engine ephemeris, Lahiri); it isn't vakri in April 2027
    locked: "…signing anything big while Budh is vakri in June.",
  },
  {
    key: "daily", badge: "Daily Alerts", href: "/daily",
    visual: <span className="hd-pill"><i aria-hidden="true" />Today&apos;s radar: Caution</span>,
    title: "Chandra in your 8th house",
    text: <>Keep big decisions for after 6 pm. Your best window for…</>,
    locked: "…hard conversations opens after sunset.",
  },
];

const Lock = () => (
  <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </svg>
);

function Face({ c }: { c: Card }) {
  return (
    <>
      <span className="hd-badge">{c.badge}</span>
      <div className="hd-visual">{c.visual}</div>
      <div className="hd-copy">
        {c.title && <h3>{c.title}</h3>}
        {c.text && <p>{c.text}</p>}
        <div className="hd-lock">
          <p aria-hidden="true">{c.locked}</p>
          <span><Lock /> Unlock full reading →</span>
        </div>
      </div>
    </>
  );
}

export function HeroDeck() {
  const [{ active, prev }, setDeck] = useState<{ active: number; prev: number | null }>({ active: 0, prev: null });
  const [held, setHeld] = useState({ hover: false, focus: false });
  const [tick, setTick] = useState(0); // a hidden tab waits a beat instead of cycling unseen
  const n = CARDS.length;
  const go = (i: number) => setDeck((d) => (d.active === i ? d : { active: i, prev: d.active }));

  useEffect(() => {
    if (held.hover || held.focus || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setTimeout(() => { if (!document.hidden) go((active + 1) % n); else setTick((k) => k + 1); }, 4500);
    return () => clearTimeout(t);
  }, [active, held, n, tick]);

  return (
    <div className="hd">
      <div className="hd-wm" aria-hidden="true"><KundliWheel /></div>
      <div className="hd-stack"
        onPointerEnter={(e) => { if (e.pointerType === "mouse") setHeld((h) => ({ ...h, hover: true })); }}
        onPointerLeave={() => setHeld((h) => ({ ...h, hover: false }))}
        onFocus={(e) => { if ((e.target as HTMLElement).matches(":focus-visible")) setHeld((h) => ({ ...h, focus: true })); }}
        onBlur={() => setHeld((h) => ({ ...h, focus: false }))}>
        {CARDS.map((c, i) => {
          const pos = (i - active + n) % n, front = pos === 0;
          return (
            <div key={c.key} className="hd-card" data-front={front || undefined} data-leave={(i === prev && pos === n - 1) || undefined}
              style={{ zIndex: (n - pos) * 10, ["--p" as string]: pos }}>
              {front
                ? <Link href={c.href} className="hd-face"><Face c={c} /></Link>
                : <button type="button" className="hd-face" tabIndex={-1} aria-hidden="true" onClick={() => go(i)}><Face c={c} /></button>}
            </div>
          );
        })}
      </div>
      <div className="hd-dots">
        {CARDS.map((c, i) => (
          <button key={c.key} type="button" onClick={() => go(i)} aria-label={`Show the ${c.badge} sample`} aria-current={i === active || undefined}><span /></button>
        ))}
      </div>
      <p className="hd-note">Sample readings. Yours is computed from your birth details.</p>
    </div>
  );
}
