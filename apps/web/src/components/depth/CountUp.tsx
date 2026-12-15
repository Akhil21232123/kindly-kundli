"use client";
/** A number that counts up (ease-out) the first time it scrolls into view. Server HTML already holds the final value. */
import { useEffect, useRef } from "react";

export function CountUp({ to, ms = 1100, className }: { to: number; ms?: number; className?: string }) {
  const el = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const n = el.current; if (!n || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (t: number) => {
        const k = Math.min(1, (t - t0) / ms), v = Math.round(to * (1 - Math.pow(1 - k, 4)));
        n.textContent = String(v);
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      n.textContent = "0"; raf = requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(n);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [to, ms]);
  return <span ref={el} className={className}>{to}</span>;
}
