"use client";
/**
 * Live counter (PRD 01 §3.3 / AC-9, PRD 03 §4.2): real 7-day count, Indian digit grouping, mono.
 * Counts from 0 when 50% visible (1,200ms --ease-out, once). The box is sized to the final string from the
 * first paint (fixed-width mono), so nothing shifts. Reduced motion: final value, no count.
 */
import { useEffect, useRef, useState } from "react";

const fmt = (n: number) => Math.round(n).toLocaleString("en-IN");

export function Counter({ value, className }: { value: number; className?: string }) {
  const final = fmt(value);
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(final);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, done = false;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || e.intersectionRatio < 0.5 || done) return;
      done = true;
      io.disconnect();
      const t0 = performance.now();
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / 1200);
        const eased = 1 - Math.pow(1 - k, 3);
        setShown(fmt(value * eased));
        if (k < 1) raf = requestAnimationFrame(step);
      };
      setShown(fmt(0));
      raf = requestAnimationFrame(step);
    }, { threshold: [0, 0.5, 1] });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [value]);
  return (
    <span ref={ref} className={`hm-count${className ? ` ${className}` : ""}`} style={{ minWidth: `${final.length}ch` }}>
      <span className="sr-only">{final}</span>
      <span aria-hidden="true">{shown}</span>
    </span>
  );
}
