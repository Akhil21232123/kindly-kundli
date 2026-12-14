"use client";
/**
 * Story mode (lazy-loaded), design v3: full-screen slides that alternate ink and paper, condensed display type,
 * mono progress rules and counters, no gradients, no mascot. The score slide lands on a split-flap.
 * Tap right = next, left = back, hold = pause, ←/→/Space keys, Esc closes; 6s per slide; the last slide offers sharing.
 */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { registerOverlay, useReducedMotion } from "@/components/ds";
import { SaturnMark, SplitFlap } from "@/components/instrument";
import { EvidenceChips } from "./ResultParts";
import { SharePanel } from "./Share";
import type { FreeResult, ReportReady } from "./lib";

const DUR = 6000;

export default function StoryMode({ r, report, onClose }: { r: FreeResult; report: ReportReady; onClose: () => void }) {
  const slides = report.story;
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [t, setT] = useState(0);
  const rm = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const hold = useRef<number>(0);
  const held = useRef(false);
  const last = i === slides.length - 1;

  useEffect(() => {
    const release = registerOverlay();
    const prev = document.activeElement as HTMLElement | null;
    const html = document.documentElement;
    const o = html.style.overflow;
    html.style.overflow = "hidden";
    root.current?.focus();
    return () => { release(); html.style.overflow = o; prev?.focus?.({ preventScroll: true }); };
  }, []);

  useEffect(() => {
    if (paused || last) return;
    let raf = 0;
    const start = performance.now() - t;
    const tick = (now: number) => {
      const el = now - start;
      if (el >= DUR) { setT(0); setI((x) => Math.min(slides.length - 1, x + 1)); return; }
      setT(el);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, paused, last, slides.length]);

  const go = (d: number) => { setT(0); setI((x) => Math.max(0, Math.min(slides.length - 1, x + d))); };
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); onClose(); }
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === " " && (e.target as HTMLElement)?.tagName !== "BUTTON") { e.preventDefault(); setPaused((p) => !p); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  const s = slides[i];
  const exact = report.score ? Math.round(report.score.value) : null;
  const ink = i % 2 === 0 && !last; // share buttons sit on paper
  const chips = (s as { chips?: string[] }).chips;
  const title = s.kind === "score" && exact != null
    ? <><SplitFlap value={String(exact)} flips={10} label={`${exact} out of 100`} className="sf-plain" /><span style={{ fontSize: "0.4em", opacity: 0.6 }}>/100</span></>
    : s.title;
  return createPortal(
    <div ref={root} role="dialog" aria-modal="true" aria-label="Story mode" tabIndex={-1} className={`ck-story${ink ? " is-ink" : ""}`}>
      <div className="ck-story__in">
        <div className="ck-story__bars" aria-hidden="true">
          {slides.map((_, k) => (
            <span key={k}><i style={{ width: k < i ? "100%" : k === i ? `${last ? 100 : (t / DUR) * 100}%` : "0%" }} /></span>
          ))}
        </div>
        <div className="ck-story__top">
          <span className="flex items-center gap-2"><SaturnMark size={20} tone={ink ? "paper" : "ink"} />Astroapocalypse · {pad(i + 1)}/{pad(slides.length)}</span>
          <span className="flex items-center">
            <button type="button" aria-pressed={paused} onClick={() => setPaused((p) => !p)}>{paused ? "Play" : "Pause"}</button>
            <button type="button" aria-label="Close story mode" onClick={onClose}>Close ✕</button>
          </span>
        </div>
        <div className="relative flex-1 select-none flex"
          onPointerDown={() => { held.current = false; hold.current = window.setTimeout(() => { held.current = true; setPaused(true); }, 220); }}
          onPointerUp={(e) => {
            clearTimeout(hold.current);
            if (held.current) { setPaused(false); return; }
            const rect = e.currentTarget.getBoundingClientRect();
            go(e.clientX - rect.left < rect.width / 3 ? -1 : 1);
          }}
          onPointerCancel={() => { clearTimeout(hold.current); setPaused(false); }}>
          <div key={i} className={`ck-story__slide${rm ? "" : " ck-story__enter"}`} aria-live="polite">
            <p className="ck-story__kicker">{KICKER[s.kind] ?? s.kind} · Check № {r.id.toUpperCase()}</p>
            <h2 className="ck-story__title">{title}</h2>
            <p className="ck-story__body">{s.body}</p>
            {s.kind !== "score" && Array.isArray(chips) && <EvidenceChips chips={chips} />}
          </div>
        </div>
        {last ? (
          <div className="space-y-3" onPointerDown={(e) => e.stopPropagation()}>
            <SharePanel r={r} exact={exact} surface="story" primary />
            <p className="ck-story__hint">For entertainment only.</p>
          </div>
        ) : (
          <p className="ck-story__hint">Tap to go on · hold to pause · Esc to close</p>
        )}
      </div>
    </div>,
    document.body,
  );
}

const pad = (n: number) => String(n).padStart(2, "0");
const KICKER: Record<string, string> = {
  intro: "Fig. 00 · Cover", score: "Fig. 01 · Index /100", chemistry: "§ Chemistry", communication: "§ Communication", fights: "§ Fights",
  red_flag: "Rank 01 · Red flag", timing: "§ Next 12 months", tip: "§ Survival tip", verdict: "§ Verdict", core: "§ Core", power: "§ Power",
  yoga: "§ Yoga", era: "§ Era", manglik: "§ Manglik",
};
