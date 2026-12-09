"use client";
/* eslint-disable @next/next/no-img-element */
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
    <div role="dialog" aria-modal="true" aria-label="Reading your stars" style={{ height: "100dvh" }} className="starfield fade-in fixed inset-x-0 top-0 z-50 flex flex-col items-center justify-center overflow-hidden px-6">
      <span className="meteor" style={{ top: "8%", left: "85%" }} />
      <span className="meteor" style={{ top: "22%", left: "110%", animationDelay: "1.1s" }} />
      <div className="relative mb-8 grid h-40 w-40 place-items-center">
        <div className="orbit absolute inset-0 rounded-full border border-dashed border-haldi/40">
          <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-coral shadow-[0_0_12px_#ff5f6d]" />
        </div>
        <img src="/icon-192.png" alt="" width={112} height={112} className="floaty rounded-[28px] shadow-2xl" />
      </div>
      <div className="font-display text-2xl font-extrabold">Reading your stars…</div>
      <ol className="mt-5 w-full max-w-xs space-y-2" aria-live="polite">
        {steps.slice(0, n).map((s, i) => (
          <li key={i} className="pop flex items-baseline justify-between gap-3 rounded-2xl bg-white/5 px-4 py-2 text-sm">
            <span className="text-cream/70">{s.label}</span>
            <span className="text-right font-bold text-haldi">{s.value}</span>
          </li>
        ))}
      </ol>
      <div className="mt-6 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-gradient-to-r from-haldi to-coral transition-[width] duration-300" style={{ width: `${(n / steps.length) * 100}%` }} />
      </div>
      <button type="button" onClick={() => setDone(true)} className="tap absolute bottom-6 right-5 rounded-full px-4 text-sm text-cream/60 underline-offset-4 hover:underline"
        style={{ bottom: "max(24px, env(safe-area-inset-bottom))" }}>
        Skip
      </button>
    </div>
  );
}
