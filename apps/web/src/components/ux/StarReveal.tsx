"use client";
import { useEffect, useState, useSyncExternalStore } from "react";

export type RevealStep = { label: string; value: string };

const KEY = "aa_reveal";
/** Call right before navigating to /s/{id} after a fresh scan, so the reveal plays exactly once. */
export function queueReveal(id: string) {
  try { sessionStorage.setItem(KEY, id); } catch {}
}
const noop = () => () => {};

/**
 * Theatrical "reading your stars" overlay (labor-illusion done honestly: every value shown is a real
 * computed chart fact, never the score). Plays once, only right after the user's own submit.
 */
export default function StarReveal({ id, steps }: { id: string; steps: RevealStep[] }) {
  const queued = useSyncExternalStore(noop, () => { try { return sessionStorage.getItem(KEY) === id; } catch { return false; } }, () => false);
  const [done, setDone] = useState(false);
  const [n, setN] = useState(0);
  const show = queued && !done;

  useEffect(() => {
    if (!show) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { setDone(true); return; }
    document.body.style.overflow = "hidden";
    const per = 430;
    const timers = steps.map((_, i) => setTimeout(() => setN(i + 1), 250 + i * per));
    timers.push(setTimeout(() => setDone(true), 250 + steps.length * per + 650));
    return () => { timers.forEach(clearTimeout); document.body.style.overflow = ""; };
  }, [show, steps]);

  useEffect(() => {
    if (!done) return;
    document.body.style.overflow = "";
    try { sessionStorage.removeItem(KEY); } catch {}
  }, [done]);

  if (!show) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label="Reading your stars" style={{ height: "100dvh" }} className="fade-in fixed inset-x-0 top-0 z-50 flex flex-col items-center justify-center bg-paper px-6">
      <div className="w-full max-w-sm">
        <p className="t-label" style={{ color: "var(--ink-3)" }}>Compute log · reading your stars</p>
        <ol className="mt-4 border-t border-[var(--ink)]" aria-live="polite">
          {steps.slice(0, n).map((s, i) => (
            <li key={i} className="t-data flex items-baseline justify-between gap-3 border-b border-[var(--rule)] py-2">
              <span style={{ color: "var(--ink-3)" }}>› {s.label.toUpperCase()}</span>
              <span className="text-right">{s.value}</span>
            </li>
          ))}
        </ol>
        <div className="mt-6 grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${steps.length}, 1fr)` }} aria-hidden>
          {steps.map((_, i) => <i key={i} className="h-2" style={{ background: i < n ? "var(--ink)" : "var(--paper-3)" }} />)}
        </div>
      </div>
      <button type="button" onClick={() => setDone(true)} className="t-label tap absolute right-5 px-4 underline underline-offset-4"
        style={{ bottom: "max(24px, env(safe-area-inset-bottom))" }}>
        Skip
      </button>
    </div>
  );
}
