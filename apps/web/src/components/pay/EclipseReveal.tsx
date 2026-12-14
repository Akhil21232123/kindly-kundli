"use client";
/**
 * The paid reveal (docs/design-v4.md §4.8): B's brass Moon slides across A's bone Moon; at totality the score fades up
 * in Bodoni, out of 36. Plays once per device per check (then shows the settled frame). Reduced motion: crossfade.
 * SVG over the sky; no canvas work, no libraries.
 */
import { useEffect, useState } from "react";
import { Caption } from "@/components/film";

/** 27.5 → "27½" (gunas come in halves). */
export const gunaText = (n: number) => {
  const whole = Math.floor(n), half = n - whole >= 0.5;
  return whole === 0 && half ? "½" : `${whole}${half ? "½" : ""}`;
};

/** The same number for display: the ½ glyph set small and high (Bodoni's fraction is as tall as the digits). */
export function Guna({ n }: { n: number }) {
  const whole = Math.floor(n), half = n - whole >= 0.5;
  if (whole === 0 && half) return <>½</>;
  return <>{whole}{half && <span className="g-half" aria-label=" and a half">½</span>}</>;
}

export function EclipseReveal({ id, total, names, onDone }: { id: string; total: number; names: [string, string]; onDone?: () => void }) {
  const key = `aa_ecl_${id}`;
  const [mode, setMode] = useState<"play" | "still" | null>(null);
  useEffect(() => {
    let seen = false;
    try { seen = !!localStorage.getItem(key); localStorage.setItem(key, "1"); } catch { /* private mode */ }
    setMode(seen ? "still" : "play");
    if (seen) onDone?.();
    else {
      const t = window.setTimeout(() => onDone?.(), matchMedia("(prefers-reduced-motion: reduce)").matches ? 500 : 3700);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const label = `${names[0]} and ${names[1]}: ${gunaText(total)} out of 36`;
  return (
    <div className={`ecl ${mode === "play" ? "is-play" : mode === "still" ? "is-still" : ""}`} role="img" aria-label={label}>
      <svg viewBox="0 0 200 120" aria-hidden="true">
        <circle cx="100" cy="60" r="44" className="ecl-ring" />
        <circle cx="100" cy="60" r="34" className="ecl-a" />
        <g className="ecl-b-wrap"><circle cx="100" cy="60" r="34" className="ecl-b" /></g>
      </svg>
      <p className="ecl-score ecl-num" style={mode === null ? { opacity: 0 } : undefined}><Guna n={total} /><small>/36</small></p>
      <Caption className="ecl-cap">Guna Milan · 36 mein se</Caption>
    </div>
  );
}
