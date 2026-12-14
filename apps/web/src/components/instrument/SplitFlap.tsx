"use client";
/**
 * Departure-board characters (design v3 §7.3). Each changed character flips through intermediate glyphs
 * (60ms per flip, up to `flips`, staggered 40ms per position) before settling. Screen readers get the final value.
 */
import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "./astro";
import "./instrument.css";

const DIGITS = "0123456789";
const ALNUM = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

type Props = { value: string; flips?: number; className?: string; /** start flipping only when scrolled into view */ onView?: boolean; label?: string };

export function SplitFlap({ value, flips = 8, className, onView = false, label }: Props) {
  const [shown, setShown] = useState(() => (onView ? value.replace(/[0-9A-Z]/g, " ") : value));
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(onView ? "" : value);

  useEffect(() => {
    const target = value;
    const run = () => {
      if (prefersReducedMotion()) { setShown(target); prev.current = target; return () => {}; }
      const from = prev.current.padStart(target.length, " ");
      const timers: number[] = [];
      const chars = target.split("");
      const cur = from.slice(-target.length).split("");
      chars.forEach((ch, i) => {
        if (cur[i] === ch) return;
        const pool = /[0-9]/.test(ch) ? DIGITS : ALNUM;
        const n = /[0-9A-Z]/.test(ch) ? flips : 1;
        for (let k = 0; k < n; k++) {
          timers.push(window.setTimeout(() => {
            cur[i] = k === n - 1 ? ch : pool[Math.floor(Math.random() * pool.length)];
            setShown(cur.join(""));
          }, i * 40 + k * 60));
        }
      });
      prev.current = target;
      return () => timers.forEach(clearTimeout);
    };
    if (!onView) return run();
    let cleanup = () => {};
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { cleanup = run(); io.disconnect(); } }, { threshold: 0.4 });
    if (ref.current) io.observe(ref.current);
    return () => { io.disconnect(); cleanup(); };
  }, [value, flips, onView]);

  return (
    <span ref={ref} className={`sf ${className ?? ""}`} aria-label={label ?? value} role="text">
      {shown.split("").map((c, i) => (
        <span key={i} className={`sf-cell${c === " " ? " is-blank" : ""}${/[^0-9A-Z ]/.test(c) ? " is-sym" : ""}`} aria-hidden="true">{c === " " ? " " : c}</span>
      ))}
    </span>
  );
}
