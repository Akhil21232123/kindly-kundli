"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const COLORS = ["var(--lime-400)", "var(--pink-500)", "var(--bone-50)", "var(--amber-400)", "var(--trust-500)"];

function Confetti() {
  const pieces = useRef(Array.from({ length: 70 }, (_, i) => ({
    left: Math.random() * 100, dx: (Math.random() - 0.5) * 160, rot: (Math.random() - 0.5) * 900,
    dur: 2.2 + Math.random() * 1.6, delay: Math.random() * 0.4, c: COLORS[i % COLORS.length], round: i % 3 === 0,
  }))).current;
  return (
    <div aria-hidden>
      {pieces.map((p, i) => (
        <span key={i} className="confetti-piece" style={{
          left: `${p.left}%`, background: p.c, borderRadius: p.round ? 999 : 2, width: p.round ? 9 : 8, height: p.round ? 9 : 14,
          ["--dx" as string]: `${p.dx}px`, ["--rot" as string]: `${p.rot}deg`, ["--dur" as string]: `${p.dur}s`, ["--delay" as string]: `${p.delay}s`,
        }} />
      ))}
    </div>
  );
}

/** Paid score: counts up once per scan per session, with a confetti burst. Respects reduced motion. */
export default function ScoreReveal({ id, score, total, band }: { id: string; score: number; total: number; band: string }) {
  const [n, setN] = useState(score);
  const [party, setParty] = useState(false);

  useEffect(() => {
    const key = `aa_scored_${id}`;
    let seen = false;
    try { seen = sessionStorage.getItem(key) === "1"; } catch {}
    if (seen || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0; const t0 = performance.now(); const D = 1400;
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / D);
      setN(Math.round(score * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick); else { try { sessionStorage.setItem(key, "1"); } catch {} setParty(true); setTimeout(() => setParty(false), 4200); }
    };
    setN(0);
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); setN(score); };
  }, [id, score]);

  const label = band === "excellent" ? "Rare match" : band === "good" ? "Solid match" : band === "average" ? "Mixed signals" : "Plot-twist pairing";
  return (
    <div className="card glow-ring relative overflow-hidden p-6 text-center">
      {party && createPortal(<Confetti />, document.body)}
      <div className="text-xs font-bold uppercase tracking-widest text-lime-400">Your compatibility</div>
      <div className="font-display text-[96px] font-extrabold leading-none tabular-nums" aria-label={`${score} out of 100`}>
        <span className="text-gradient">{n}</span><span className="text-2xl text-secondary">/100</span>
      </div>
      <div className="mt-2 flex items-center justify-center gap-2 text-sm">
        <span className="chip">Guna Milan <b className="text-lime-400">{total}/36</b></span>
        <span className="chip">{label}</span>
      </div>
    </div>
  );
}
