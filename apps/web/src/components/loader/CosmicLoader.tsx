"use client";
/**
 * One loader per kind of wait, each showing what is actually being worked out (the steps are the real calculation
 * steps, not filler). Vector + CSS only, so it stays razor sharp on any screen and costs almost nothing to animate.
 *
 * overlay (default): full screen, and the page behind is locked while it shows (inert + no scroll), so nothing else
 * can be tapped mid-request. inline: sits in place (route fallbacks, the paid report being written).
 */
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

export type LoaderKind = "match" | "year" | "unlock" | "report" | "daily" | "page";

const STEPS: Record<LoaderKind, string[]> = {
  match: ["Placing both Moons on one sky", "Varna · Vashya · Tara", "Yoni · Graha Maitri", "Gana · Bhakoot · Nadi", "Checking Mangal Dosh both ways", "Adding up the 36 gunas"],
  year: ["Rewinding to your Chandra", "Walking Shani, Guru and Rahu through 2027", "Checking Sade Sati and Dhaiya", "Lining up your dasha periods", "Writing your twelve months"],
  unlock: ["Confirming with your bank", "Breaking the seal"],
  report: ["Reading both kundlis", "Weighing every koota", "Mangal Dosh and its cancellations", "Writing your marksheet"],
  daily: ["Reading today's transits", "Counting houses from your Moon", "Setting the kalesh meter"],
  page: ["Opening the sky"],
};
const PACE: Record<LoaderKind, number> = { match: 650, year: 1500, unlock: 1600, report: 2600, daily: 700, page: 1200 };

const ring = (n: number, r: number, cx = 100, cy = 100, start = -90) =>
  Array.from({ length: n }, (_, i) => {
    const a = ((start + (i * 360) / n) * Math.PI) / 180;
    return [Math.round((cx + r * Math.cos(a)) * 100) / 100, Math.round((cy + r * Math.sin(a)) * 100) / 100] as const;
  });

function Art({ kind, names }: { kind: LoaderKind; names?: [string, string] }) {
  if (kind === "match") {
    const ticks = ring(8, 82);
    return (
      <svg viewBox="0 0 200 200" className="cl-art cl-art--match" aria-hidden>
        <circle cx="100" cy="100" r="82" className="cl-track" />
        {ticks.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.2" className="cl-tick" style={{ animationDelay: `${i * 0.62}s` }} />)}
        <g className="cl-spiral cl-spiral--a"><circle cx="100" cy="42" r="9" className="cl-moon cl-moon--a" /></g>
        <g className="cl-spiral cl-spiral--b"><circle cx="100" cy="158" r="9" className="cl-moon cl-moon--b" /></g>
        <circle cx="100" cy="100" r="14" className="cl-conj" />
        {names && <text x="100" y="212" textAnchor="middle" className="cl-names">{short(names[0])} × {short(names[1])}</text>}
      </svg>
    );
  }
  if (kind === "year") {
    return (
      <svg viewBox="0 0 200 200" className="cl-art cl-art--year" aria-hidden>
        <g className="cl-wheel">
          {ring(12, 80).map(([x, y], i) => {
            const [x2, y2] = ring(12, 64)[i];
            return <line key={i} x1={x} y1={y} x2={x2} y2={y2} className="cl-month" style={{ animationDelay: `${i * 0.28}s` }} />;
          })}
          <circle cx="100" cy="100" r="88" className="cl-track" />
        </g>
        <g className="cl-orb cl-orb--shani"><circle cx="100" cy="46" r="5.5" className="cl-g cl-g--shani" /><ellipse cx="100" cy="46" rx="9.5" ry="2.6" className="cl-ringlet" /></g>
        <g className="cl-orb cl-orb--guru"><circle cx="100" cy="30" r="4.5" className="cl-g cl-g--guru" /></g>
        <g className="cl-orb cl-orb--rahu"><circle cx="100" cy="56" r="3.4" className="cl-g cl-g--rahu" /></g>
        <text x="100" y="108" textAnchor="middle" className="cl-yr">2027</text>
      </svg>
    );
  }
  if (kind === "unlock") {
    const shards = ring(14, 1);
    return (
      <svg viewBox="0 0 200 200" className="cl-art cl-art--unlock" aria-hidden>
        <circle cx="100" cy="100" r="70" className="cl-track" />
        <circle cx="100" cy="100" r="70" className="cl-sweep" pathLength={100} />
        <g className="cl-lock">
          <path d="M80 92 v-14 a20 20 0 0 1 40 0 v14" className="cl-shackle" />
          <rect x="72" y="92" width="56" height="44" rx="10" className="cl-body" />
          <circle cx="100" cy="112" r="5" className="cl-key" />
        </g>
        {shards.map(([dx, dy], i) => <circle key={i} cx="100" cy="114" r="2" className="cl-shard" style={{ ["--dx" as string]: `${dx * 70}px`, ["--dy" as string]: `${dy * 70}px`, animationDelay: `${(i % 7) * 0.05}s` }} />)}
      </svg>
    );
  }
  if (kind === "report") {
    // North Indian kundli: square, both diagonals, inner diamond; grahas drop into houses
    const H = [[100, 52], [58, 30], [30, 58], [52, 100], [30, 142], [58, 170], [100, 148], [142, 170], [170, 142], [148, 100], [170, 58], [142, 30]];
    const G = ["सू", "चं", "मं", "बु", "गु", "शु", "श", "रा", "के"];
    return (
      <svg viewBox="0 0 200 200" className="cl-art cl-art--report" aria-hidden>
        <path d="M10 10 H190 V190 H10 Z" className="cl-draw" pathLength={100} />
        <path d="M10 10 L190 190 M190 10 L10 190" className="cl-draw cl-draw--2" pathLength={100} />
        <path d="M100 10 L190 100 L100 190 L10 100 Z" className="cl-draw cl-draw--3" pathLength={100} />
        {G.map((g, i) => { const [x, y] = H[(i * 5 + 1) % 12]; return <text key={g} x={x} y={y + 5} textAnchor="middle" className="cl-graha" style={{ animationDelay: `${1.2 + i * 0.32}s` }}>{g}</text>; })}
      </svg>
    );
  }
  if (kind === "daily") {
    return (
      <svg viewBox="0 0 200 200" className="cl-art cl-art--daily" aria-hidden>
        {ring(12, 84).map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.4" className="cl-rashi" />)}
        <g className="cl-orb cl-orb--moon"><circle cx="100" cy="16" r="7" className="cl-moon cl-moon--a" /></g>
        <path d="M55 128 a50 50 0 0 1 90 0" className="cl-meter-track" />
        <path d="M55 128 a50 50 0 0 1 90 0" className="cl-meter" pathLength={100} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 200 200" className="cl-art cl-art--page" aria-hidden>
      {ring(27, 70).map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2" className="cl-nak" style={{ animationDelay: `${(i * 2.4) / 27}s` }} />)}
      <circle cx="100" cy="100" r="6" className="cl-core" />
    </svg>
  );
}

export function CosmicLoader({ kind, names, label, overlay = true, note }: {
  kind: LoaderKind; names?: [string, string]; label?: string; overlay?: boolean; note?: ReactNode;
}) {
  const steps = label ? [label] : STEPS[kind];
  const [i, setI] = useState(0);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  // walk the steps; hold on the last one until the work is actually done (the component unmounts)
  useEffect(() => {
    if (steps.length < 2) return;
    const t = setInterval(() => setI((x) => Math.min(x + 1, steps.length - 1)), PACE[kind]);
    return () => clearInterval(t);
  }, [kind, steps.length]);
  // lock the page behind a full-screen loader: no taps, no keyboard focus, no scrolling
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!overlay || !box) return;
    // everything on the page except this loader (skip link, header, main, footer, toasts) stops taking taps and focus
    const els = Array.from(document.body.children).filter((e): e is HTMLElement => e instanceof HTMLElement && !e.contains(box) && !e.hasAttribute("inert"));
    els.forEach((e) => e.setAttribute("inert", ""));
    box.focus({ preventScroll: true });
    const html = document.documentElement, prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => { els.forEach((e) => e.removeAttribute("inert")); html.style.overflow = prev; };
  }, [overlay, box]);

  const body = (
    <div ref={setBox} className={`cl ${overlay ? "cl--overlay" : "cl--inline"}`} role="status" aria-live="polite" aria-busy="true" tabIndex={-1}>
      <div className="cl-stars" aria-hidden />
      <div className="cl-stage">
        <Art kind={kind} names={names} />
      </div>
      <div className="cl-steps">
        {steps.map((s, k) => <p key={s} className="cl-step" data-state={k < i ? "done" : k === i ? "now" : "next"} aria-hidden={k !== i}>{s}</p>)}
      </div>
      {steps.length > 1 && <div className="cl-pips" aria-hidden>{steps.map((s, k) => <i key={s} data-on={k <= i || undefined} />)}</div>}
      {note && <p className="cl-note">{note}</p>}
    </div>
  );
  if (!overlay) return body;
  return mounted ? createPortal(body, document.body) : null;
}

/** Long nicknames would run off the art (QA L4/L10). */
function short(n: string) { return n.length > 12 ? n.slice(0, 11) + "…" : n; }
