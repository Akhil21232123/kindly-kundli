"use client";
/**
 * Story mode (lazy-loaded): full-screen tap-through of the report's story slides. Tap right = next, left = back,
 * hold = pause, ←/→/Space keys, Esc closes; 6s per slide; the last slide offers sharing.
 */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon, Mascot, MascotMark, registerOverlay, useReducedMotion, Wordmark, type MascotPose } from "@/components/ds";
import { EvidenceChips } from "./ResultParts";
import { SharePanel } from "./Share";
import type { FreeResult, ReportReady } from "./lib";

const DUR = 6000;
const POSE: Record<string, MascotPose> = {
  intro: "hero", score: "reveal", chemistry: "reveal", communication: "listening", fights: "error", red_flag: "wait",
  timing: "pending", tip: "confident", verdict: "success", core: "hero", power: "confident", yoga: "reading", era: "pending", manglik: "wait",
};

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
    let raf = 0, start = performance.now() - t;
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
  return createPortal(
    <div ref={root} role="dialog" aria-modal="true" aria-label="Story mode" tabIndex={-1}
      className="fixed inset-0 z-[70] flex flex-col bg-[var(--cosmos-950)] outline-none"
      style={{ backgroundImage: "radial-gradient(120% 80% at 50% 0%, var(--cosmos-700), var(--cosmos-950))" }}>
      <div className="mx-auto flex w-full max-w-[480px] flex-1 flex-col px-5 pt-[max(12px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))]">
        <div className="flex gap-1" aria-hidden="true">
          {slides.map((_, k) => (
            <span key={k} className="h-[3px] flex-1 overflow-hidden rounded bg-[var(--border-default)]">
              <i className="block h-full bg-[var(--gold-400)]" style={{ width: k < i ? "100%" : k === i ? `${last ? 100 : (t / DUR) * 100}%` : "0%" }} />
            </span>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between">
          <span className="flex items-center gap-2"><MascotMark size={24} /><Wordmark /></span>
          <div className="flex items-center gap-1">
            <button type="button" className="t-micro min-h-12 px-3 font-semibold text-secondary" aria-pressed={paused} onClick={() => setPaused((p) => !p)}>
              {paused ? "Play" : "Pause"}
            </button>
            <button type="button" className="ds-iconbtn" aria-label="Close story mode" onClick={onClose}><Icon name="close" size={22} /></button>
          </div>
        </div>
        <div className="relative flex-1 select-none"
          onPointerDown={() => { held.current = false; hold.current = window.setTimeout(() => { held.current = true; setPaused(true); }, 220); }}
          onPointerUp={(e) => {
            clearTimeout(hold.current);
            if (held.current) { setPaused(false); return; }
            const rect = e.currentTarget.getBoundingClientRect();
            go(e.clientX - rect.left < rect.width / 3 ? -1 : 1);
          }}
          onPointerCancel={() => { clearTimeout(hold.current); setPaused(false); }}>
          <div key={i} className={`flex h-full flex-col justify-center gap-5 py-8 text-center ${rm ? "ck-fade" : "ck-step"}`} aria-live="polite">
            <Mascot pose={POSE[s.kind] ?? "reveal"} size={112} animated={false} decorative className="mx-auto" />
            <p className="t-kicker">{i + 1} / {slides.length}</p>
            <h2 className={s.kind === "score" ? "t-score-xl text-gold-400" : "t-h2"}>{s.title}</h2>
            <p className="t-body-l text-secondary" style={{ fontSize: 19 }}>{s.body}</p>
            {s.kind !== "score" && "chips" in s && Array.isArray((s as { chips?: string[] }).chips) && <EvidenceChips chips={(s as { chips?: string[] }).chips!} className="justify-center" />}
          </div>
        </div>
        {last ? (
          <div className="space-y-3" onPointerDown={(e) => e.stopPropagation()}>
            <SharePanel r={r} exact={exact} surface="story" primary />
            <p className="t-legal text-center text-muted">For entertainment only.</p>
          </div>
        ) : (
          <p className="t-micro text-center text-muted">Tap to go on · hold to pause · Esc to close</p>
        )}
      </div>
    </div>,
    document.body,
  );
}
