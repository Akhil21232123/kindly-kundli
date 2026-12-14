"use client";
/**
 * Terminal-style log of the real computation steps (design v3 §7.4). Lines type in one after another
 * (~4ms per character), the dot leader fills, then the status lands. Lines may arrive over time (append to the
 * array); `pending` lines show an animated "…" until their status arrives.
 */
import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "./astro";
import "./instrument.css";

export type LogLine = { k: string; v: string; status?: "ok" | "…" | "err" };

export function ComputeLog({ lines, className, title = "COMPUTE LOG" }: { lines: LogLine[]; className?: string; title?: string }) {
  const [typed, setTyped] = useState<number[]>([]); // chars typed per line
  const rm = useRef(false);
  useEffect(() => { rm.current = prefersReducedMotion(); }, []);

  useEffect(() => {
    if (rm.current) { setTyped(lines.map((l) => l.k.length + l.v.length + 1)); return; }
    let raf = 0, last = performance.now();
    const step = (now: number) => {
      const dt = now - last; last = now;
      setTyped((prev) => {
        const next = [...prev];
        for (let i = 0; i < lines.length; i++) {
          const total = lines[i].k.length + lines[i].v.length + 1;
          const cur = next[i] ?? 0;
          if (cur < total) { next[i] = Math.min(total, cur + Math.max(1, Math.round(dt / 4))); return next; }
        }
        return prev;
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [lines]);

  return (
    <div className={`cl ${className ?? ""}`} role="log" aria-live="polite" aria-label={title}>
      <div className="cl-head"><span>{title}</span><span className="cl-blink" aria-hidden="true">■</span></div>
      <ol className="cl-body">
        {lines.map((l, i) => {
          const n = typed[i] ?? 0;
          const kShown = l.k.slice(0, n), vShown = n > l.k.length ? l.v.slice(0, n - l.k.length - 1) : "";
          const done = n >= l.k.length + l.v.length + 1;
          if (n === 0) return null;
          return (
            <li key={i} className="cl-line">
              <span className="cl-k">› {kShown}</span>
              <span className="cl-v">{vShown}</span>
              <span className="cl-dots" aria-hidden="true" />
              <span className={`cl-s ${done ? "" : "is-wait"} ${l.status === "err" ? "is-err" : ""}`}>
                {done ? (l.status === "…" || !l.status ? <span className="cl-wait">…</span> : l.status) : ""}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
