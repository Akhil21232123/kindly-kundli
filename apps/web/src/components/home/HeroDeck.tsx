"use client";
/**
 * Landing hero visual (owner spec, 17 Dec): a faint Kundli wheel turning behind a deck of four sample readings that
 * revolves every 4.5 s. The front card is one link to its flow; a card peeking from behind, or a dot, brings it
 * forward. Pauses on hover / keyboard focus, and doesn't auto-cycle with reduced motion or in a hidden tab.
 * These are SAMPLES (fixed copy, Indian graha names, classical meanings): blurring a sample's own last line is the
 * curiosity gap. A real person's paid content is never sent to the browser before payment (CLAUDE.md rule 2).
 */
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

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

/* North Indian kundli (100 × 100): house n's polygon. Lagna is Mesha in every sample, so house n holds rashi n and the
 * numbers drawn are true rashi numbers. */
const HOUSE: Record<number, string> = {
  1: "50,0 25,25 50,50 75,25", 2: "0,0 50,0 25,25", 3: "0,0 25,25 0,50", 4: "0,50 25,25 50,50 25,75",
  5: "0,100 0,50 25,75", 6: "0,100 25,75 50,100", 7: "50,100 25,75 50,50 75,75", 8: "100,100 50,100 75,75",
  9: "100,100 75,75 100,50", 10: "100,50 75,75 50,50 75,25", 11: "100,0 100,50 75,25", 12: "100,0 75,25 50,0",
};
const mid = (n: number) => {
  const pts = HOUSE[n].split(" ").map((q) => q.split(",").map(Number));
  return [pts.reduce((a, q) => a + q[0], 0) / pts.length, pts.reduce((a, q) => a + q[1], 0) / pts.length] as const;
};
const toward = (n: number, k: number) => { const [x, y] = mid(n); return [Math.round((x + (50 - x) * k) * 10) / 10, Math.round((y + (50 - y) * k) * 10) / 10] as const; };

/** A small North Indian chart with one house lit and grahas in Devanagari short forms (decorative; the caption says it). */
function MiniKundli({ lit, grahas }: { lit: number; grahas: Record<number, string[]> }) {
  return (
    <svg viewBox="-6 -6 112 112" className="hd-kundli" aria-hidden="true">
      <defs>
        <radialGradient id="hd-glow"><stop offset="0" stopColor="#FFE9A8" stopOpacity=".95" /><stop offset=".35" stopColor="#E2B857" stopOpacity=".45" /><stop offset="1" stopColor="#E2B857" stopOpacity="0" /></radialGradient>
        <linearGradient id="hd-lit" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#E2B857" stopOpacity=".42" /><stop offset="1" stopColor="#E2B857" stopOpacity=".12" /></linearGradient>
      </defs>
      <rect x="-4" y="-4" width="108" height="108" rx="2" className="hd-k-outer" />
      <polygon points={HOUSE[lit]} className="hd-k-lit" />
      <path d="M0 0H100V100H0Z M0 0L100 100 M100 0L0 100 M50 0L100 50L50 100L0 50Z" className="hd-k-line" />
      {Object.keys(HOUSE).map(Number).map((n) => { const [x, y] = toward(n, n % 3 === 1 ? .34 : .45); return <text key={n} x={x} y={y + 2} className={n === lit ? "hd-k-num is-lit" : "hd-k-num"}>{n}</text>; })}
      {Object.entries(grahas).map(([h, gs]) => { const [x, y] = toward(+h, +h % 3 === 1 ? -.3 : .02); return <text key={h} x={x} y={y + 1} className={+h === lit ? "hd-k-g is-lit" : "hd-k-g"} lang="hi">{gs.join(" ")}</text>; })}
      <circle cx="50" cy="50" r="17" fill="url(#hd-glow)" />
      <path d="M50 38 L52.2 47.8 L62 50 L52.2 52.2 L50 62 L47.8 52.2 L38 50 L47.8 47.8Z" className="hd-k-star" />
    </svg>
  );
}

/** A ringed planet bead (the year-ahead timeline marker). */
const Bead = () => (
  <svg viewBox="0 0 40 28" className="hd-bead" aria-hidden="true">
    <defs><radialGradient id="hd-bead" cx=".38" cy=".35"><stop offset="0" stopColor="#FFF3C4" /><stop offset=".55" stopColor="#E2B857" /><stop offset="1" stopColor="#8A6A1F" /></radialGradient></defs>
    <circle cx="20" cy="14" r="9" fill="url(#hd-bead)" />
    <ellipse cx="20" cy="15" rx="17" ry="4.2" transform="rotate(-14 20 15)" fill="none" stroke="#E2B857" strokeWidth="1.4" opacity=".9" />
  </svg>
);

/** A point on the score ring (degrees clockwise from 12 o'clock), rounded so server and browser print the same SVG. */
const onRing = (deg: number, r: number) => { const a = (deg * Math.PI) / 180; return [Math.round((60 + r * Math.sin(a)) * 100) / 100, Math.round((60 - r * Math.cos(a)) * 100) / 100] as const; };

type Card = {
  key: string; badge: string; tag: string; href: string;
  chart?: { lit: number; grahas: Record<number, string[]>; caption: string };
  visual?: ReactNode; wide?: ReactNode; topic?: ReactNode; title: string; sub?: ReactNode; text?: string;
  chips: [string, string][]; foot?: ReactNode; free?: boolean;
};

const CARDS: Card[] = [
  {
    key: "year", badge: "Year Ahead", tag: "Transit report", href: "/forecast",
    chart: { lit: 10, grahas: { 10: ["श"], 4: ["गु"], 1: ["च"] }, caption: "Shani in your 10th" },
    visual: (
      <div className="hd-time" aria-hidden="true">
        <p className="hd-span">Transit period: May – Aug</p>
        <div className="hd-bar"><i /><Bead /></div>
        <div className="hd-months">{["Jan", "Mar", "May", "Jul", "Sep", "Dec"].map((m) => <span key={m}>{m}</span>)}</div>
      </div>
    ),
    topic: <>🪐 Shani transit · 10th house of work</>,
    title: "May – Aug: Major shift",
    text: "Shani crosses your 10th house of work. Expect your career to ask for a big, slow decision…",
    chips: [["💼", "Career pivot"], ["⏳", "Shani's influence"], ["✦", "Long-term impact"]],
  },
  {
    key: "match", badge: "Match Check", tag: "Guna Milan", href: "/check",
    chart: { lit: 7, grahas: { 7: ["शु"], 1: ["मं"], 5: ["च"] }, caption: "Kundli match chart" },
    visual: (
      <svg viewBox="0 0 120 120" className="hd-ring" role="img" aria-label="Sample score: 26 out of 36">
        {Array.from({ length: 60 }, (_, i) => { const [x1, y1] = onRing(i * 6, i % 5 ? 55 : 53), [x2, y2] = onRing(i * 6, 58); return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className="hd-ring__tick" />; })}
        <circle cx="60" cy="60" r="44" className="hd-ring__track" />
        <circle cx="60" cy="60" r="44" className="hd-ring__fill" pathLength={36} strokeDasharray="26 36" transform="rotate(-90 60 60)" />
        <circle cx={onRing(260, 44)[0]} cy={onRing(260, 44)[1]} r="4.5" className="hd-ring__dot" />
        <text x="60" y="62" textAnchor="middle" className="hd-ring__n">26 / 36</text>
        <text x="60" y="76" textAnchor="middle" className="hd-ring__l">GUNAS MATCHED</text>
      </svg>
    ),
    topic: <>🪐 Shukra – Mangal pull</>,
    title: "Compatibility: High intensity",
    sub: <>✦ 26/36 gunas · Strong affinity</>,
    text: "Strong Shukra–Mangal pull, but watch for ego clashes around…",
    chips: [["❤️", "Deep attraction"], ["🔥", "Strong chemistry"], ["⚠️", "Ego balance needed"]],
  },
  {
    key: "ask", badge: "Ask Astro", tag: "Mahadasha query", href: "/ask",
    chart: { lit: 10, grahas: { 10: ["श"], 11: ["गु", "बु"], 7: ["शु"], 9: ["मं"] }, caption: "Kundli & dasha chart" },
    wide: (
      <div className="hd-chat">
        <p className="hd-you"><b>You:</b> Should I switch jobs in the year ahead?</p>
        <p className="hd-astro"><span aria-hidden="true">✦</span><span><b>Astro:</b> Your Mahadasha favours a move after March. Avoid…</span></p>
      </div>
    ),
    title: "",
    chips: [["🪐", "Mahadasha analysis"], ["💼", "Career shift"], ["⏳", "Timing: after March"]],
    foot: <>✦ Guru Mahadasha · 10th house transit active</>,
  },
  {
    key: "daily", badge: "Daily Alerts", tag: "Chandra transit", href: "/daily",
    chart: { lit: 8, grahas: { 8: ["च"] }, caption: "Chandra in your 8th" },
    visual: <span className="hd-radar"><i aria-hidden="true" />Today&apos;s radar: Caution</span>,
    topic: <>🌙 Chandra · 8th house transit</>,
    title: "Chandra in your 8th house",
    sub: <>⏳ Active until after 6:00 PM · Pratyantar dasha: Chandra</>,
    text: "Keep big decisions for after 6 pm. Your best window for…",
    chips: [["🌙", "Chandra in 8th"], ["⏰", "After-6 PM window"], ["⚠️", "Hold big moves"]],
  },
  {
    key: "numerology", badge: "Numerology", tag: "Ank jyotish", href: "/numerology", free: true,
    visual: (
      <div className="hd-nums" aria-hidden="true">
        {([["Mulank", 5, "Budh"], ["Bhagyank", 8, "Shani"], ["Name", 3, "Guru"]] as const).map(([k, n, g]) => (
          <span key={k}><small>{k}</small><b>{n}</b><i>{g}</i></span>
        ))}
      </div>
    ),
    topic: <>✦ Business name check</>,
    title: "Friendly numbers",
    text: "Your brand name adds up to 3 (Guru), a friend of your Mulank 5.",
    chips: [],
  },
];

const Lock = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </svg>
);

const Spark = ({ c }: { c: string }) => <svg viewBox="0 0 10 10" className={`hd-spark ${c}`} aria-hidden="true"><path d="M5 0L6 4L10 5L6 6L5 10L4 6L0 5L4 4Z" /></svg>;

function Face({ c }: { c: Card }) {
  return (
    <>
      <span className="hd-frame" aria-hidden="true" />
      <Spark c="tl" /><Spark c="tr" /><Spark c="bl" /><Spark c="br" />
      <div className="hd-head">
        <span className="hd-badge"><span aria-hidden="true">✦ </span>{c.badge}</span>
        <span className="hd-tag">{c.tag}</span>
      </div>
      {c.chart && (
        <figure className="hd-chart">
          <MiniKundli lit={c.chart.lit} grahas={c.chart.grahas} />
          <figcaption>{c.chart.caption}</figcaption>
        </figure>
      )}
      {c.visual && <div className="hd-visual">{c.visual}</div>}
      <div className="hd-copy">
        {c.wide}
        {c.topic && <span className="hd-topic">{c.topic}</span>}
        {c.title && <h3>{c.title}</h3>}
        {c.sub && <p className="hd-sub">{c.sub}</p>}
        {c.text && <p className="hd-text">{c.text}<i aria-hidden="true" /></p>}
        {c.chips.length > 0 && <ul className="hd-chips">{c.chips.map(([e, t]) => <li key={t}><span aria-hidden="true">{e}</span>{t}</li>)}</ul>}
        {c.foot && <p className="hd-foot">{c.foot}</p>}
        {c.free
          ? <span className="hd-cta">Read my numbers, free <span aria-hidden="true">→</span></span>
          : <span className="hd-cta"><Lock /> Unlock full reading <span aria-hidden="true">→</span></span>}
      </div>
    </>
  );
}

const Chevron = ({ dir }: { dir: "left" | "right" }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d={dir === "left" ? "M10 3.5L5.5 8l4.5 4.5" : "M6 3.5L10.5 8 6 12.5"} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

export function HeroDeck() {
  const [{ active, prev }, setDeck] = useState<{ active: number; prev: number | null }>({ active: 0, prev: null });
  const [held, setHeld] = useState({ hover: false, focus: false });
  const [tick, setTick] = useState(0); // a hidden tab waits a beat instead of cycling unseen
  const [userAt, setUserAt] = useState(0); // the last time the person moved the deck themselves
  const n = CARDS.length;
  const go = (i: number) => setDeck((d) => (d.active === i ? d : { active: i, prev: d.active }));
  const step = (dir: 1 | -1) => { setUserAt(Date.now()); setDeck((d) => ({ active: (d.active + dir + n) % n, prev: d.active })); };
  const swipe = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  // turns by itself every 2.5 s (owner, 19 Dec); waits while hovered or focused, for 8 s after the person moves it,
  // and never with reduced motion
  useEffect(() => {
    if (held.hover || held.focus || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const wait = Math.max(2500, userAt + 8000 - Date.now());
    const t = window.setTimeout(() => { if (!document.hidden) go((active + 1) % n); else setTick((k) => k + 1); }, wait);
    return () => clearTimeout(t);
  }, [active, held, n, tick, userAt]);

  return (
    <div className="hd">
      <div className="hd-wm" aria-hidden="true"><KundliWheel /></div>
      <div className="hd-stack"
        onPointerEnter={(e) => { if (e.pointerType === "mouse") setHeld((h) => ({ ...h, hover: true })); }}
        onPointerLeave={() => setHeld((h) => ({ ...h, hover: false }))}
        onFocus={(e) => { if ((e.target as HTMLElement).matches(":focus-visible")) setHeld((h) => ({ ...h, focus: true })); }}
        onBlur={() => setHeld((h) => ({ ...h, focus: false }))}
        onPointerDown={(e) => { if (e.pointerType !== "mouse") swipe.current = { x: e.clientX, y: e.clientY, moved: false }; }}
        onPointerMove={(e) => {
          const s0 = swipe.current; if (!s0 || s0.moved) return;
          const dx = e.clientX - s0.x, dy = e.clientY - s0.y;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) { s0.moved = true; step(dx < 0 ? 1 : -1); }
        }}
        onPointerUp={() => { window.setTimeout(() => { swipe.current = null; }, 0); }}
        onClickCapture={(e) => { if (swipe.current?.moved) { e.preventDefault(); e.stopPropagation(); swipe.current = null; } }}>
        {CARDS.map((c, i) => {
          const pos = (i - active + n) % n, front = pos === 0;
          return (
            <div key={c.key} className="hd-card" data-front={front || undefined} data-leave={(i === prev && pos === n - 1) || undefined}
              style={{ zIndex: (n - pos) * 10, ["--p" as string]: pos }}>
              {front
                ? <Link href={c.href} className="hd-face" data-nochart={!c.chart || undefined}><Face c={c} /></Link>
                : <button type="button" className="hd-face" data-nochart={!c.chart || undefined} tabIndex={-1} aria-hidden="true" onClick={() => go(i)}><Face c={c} /></button>}
            </div>
          );
        })}
      </div>
      <div className="hd-nav">
        <button type="button" className="hd-arrow" onClick={() => step(-1)} aria-label="Previous sample"><Chevron dir="left" /></button>
        <div className="hd-dots">
          {CARDS.map((c, i) => (
            <button key={c.key} type="button" onClick={() => { setUserAt(Date.now()); go(i); }} aria-label={`Show the ${c.badge} sample`} aria-current={i === active || undefined}><span /></button>
          ))}
        </div>
        <button type="button" className="hd-arrow" onClick={() => step(1)} aria-label="Next sample"><Chevron dir="right" /></button>
      </div>
      <p className="hd-note">Sample readings</p>
    </div>
  );
}
