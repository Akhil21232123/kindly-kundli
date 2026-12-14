"use client";
/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import ShareBar from "../ShareBar";
import { SaturnMark, SplitFlap } from "../instrument";
import "../extras/extras.css";
import { track } from "../track";

export type StoryData = {
  id: string; a: string; b: string; modeLabel: string;
  score: number; total: number; verdict: string; shareText: string;
  kootas: { title: string; score: number; max: number }[];
  sections: { title: string; body: string }[];
};

const DUR = 5500;
const BG = ["var(--paper)", "var(--paper)", "var(--paper-2)", "var(--paper)"];   /* flat paper, no gradients */

function Slide({ kicker, title, children, center }: { kicker: string; title?: ReactNode; children?: ReactNode; center?: boolean }) {
  return (
    <div className={`x-in flex h-full flex-col justify-center px-7 ${center ? "items-center text-center" : ""}`} style={{ "--d": "0ms" } as React.CSSProperties}>
      <div className="x-eyebrow">{kicker}</div>
      {title && <h2 className="x-h1 x-h1--m mt-3">{title}</h2>}
      <div className="mt-5">{children}</div>
    </div>
  );
}

const pickSection = (s: StoryData["sections"], names: string[]) => s.find((x) => names.includes(x.title));

export default function StoryMode({ data }: { data: StoryData }) {
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduce, setReduce] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const downAt = useRef(0);
  // hold to pause (like Stories); a long hold should not also skip the slide
  const hold = { onPointerDown: () => { downAt.current = Date.now(); setPaused(true); }, onPointerUp: () => setPaused(false), onPointerLeave: () => setPaused(false) };
  const tap = (d: number) => () => { const ok = !downAt.current || Date.now() - downAt.current < 350; downAt.current = 0; if (ok) go(d); };

  const love = pickSection(data.sections, ["Love", "Bond", "Shared vision"]);
  const fights = pickSection(data.sections, ["Fights"]);
  const flags = pickSection(data.sections, ["Red flags"]);
  const tips = pickSection(data.sections, ["Survival tips"]);

  const slides: ReactNode[] = [
    <Slide key="intro" center kicker={`${data.modeLabel} check`} title={<>{data.a} <span className="x-sig">×</span> {data.b}</>}>
      <p className="x-lede">The stars did the maths. Tap to see how it went.</p>
      <SaturnMark size={96} className="mx-auto mt-10" />
    </Slide>,
    <Slide key="score" center kicker="Your score">
      <p className="x-fig-num !text-[112px]"><SplitFlap value={String(data.score)} className="sf-plain" flips={10} label={`${data.score} out of 100`} /><small>/100</small></p>
      <p className="x-label mt-4">Guna Milan {data.total}/36</p>
    </Slide>,
    <Slide key="kootas" kicker="The 8 kootas" title="Where you click, where you clash">
      <table className="x-table">
        <tbody>
          {data.kootas.map((k) => (
            <tr key={k.title}>
              <td>{k.title.split(" · ")[1] ?? k.title}</td>
              <td style={{ width: "40%" }}><span className="x-bar"><i style={{ width: `${(k.score / k.max) * 100}%` }} /></span></td>
              <td className="num">{k.score}/{k.max}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Slide>,
    love && <Slide key="love" kicker={love.title} title={love.title === "Love" ? "The love part" : "The bond"}><p className="x-lede !text-[20px] !text-ink">{love.body}</p></Slide>,
    fights && <Slide key="fights" kicker="Fights" title="How you fight"><p className="x-lede !text-[20px] !text-ink">{fights.body}</p></Slide>,
    flags && <Slide key="flags" kicker="Red flags" title="Watch out"><p className="x-lede !text-ink">{flags.body}</p></Slide>,
    tips && <Slide key="tips" kicker="Survival tips" title="Keep it alive"><p className="x-lede whitespace-pre-line !text-ink">{tips.body}</p></Slide>,
    <Slide key="verdict" center kicker="The verdict"><p className="x-h1 x-h1--m">&ldquo;{data.verdict}&rdquo;</p></Slide>,
    <Slide key="share" kicker="Your turn" title="Post it. Then make them check theirs.">
      <p className="x-body x-2 mb-5">Your challenge link lets a friend enter just their own details.</p>
      <div onClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}><ShareBar scanId={data.id} text={data.shareText} /></div>
    </Slide>,
  ].filter(Boolean);
  const last = slides.length - 1;

  const close = useCallback(() => { setOpen(false); document.body.style.overflow = ""; opener.current?.focus(); }, []);
  const go = useCallback((d: number) => setI((x) => Math.max(0, Math.min(last, x + d))), [last]);

  useEffect(() => { setReduce(window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  useEffect(() => {
    if (!open || paused || reduce || i >= last) return;
    const t = setTimeout(() => go(1), DUR);
    return () => clearTimeout(t);
  }, [open, paused, reduce, i, last, go]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") close(); if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [open, close, go]);

  function start() { setI(0); setOpen(true); document.body.style.overflow = "hidden"; track("story_mode_opened", data.id); }

  return (
    <>
      <button ref={opener} type="button" onClick={start} className="ds-btn ds-btn--secondary ds-btn--block">
        <span className="ds-btn__inner"><span className="ds-btn__label">Play story mode <span className="x-mono x-muted text-[12px]">· {slides.length} slides</span></span></span>
      </button>
      {open && (
        <div role="dialog" aria-modal="true" aria-label="Report story mode" style={{ height: "100dvh" }} className="fade-in fixed inset-x-0 top-0 z-50 bg-paper">
          <div className="relative mx-auto flex h-full max-w-md flex-col overflow-hidden" style={{ background: BG[i % BG.length], transition: "background .4s" }}>
            <div className="absolute inset-x-0 top-0 z-10 px-3" style={{ paddingTop: "max(10px, env(safe-area-inset-top))" }}>
              <div className="flex gap-1" aria-hidden>
                {slides.map((_, j) => (
                  <div key={j} className="h-[3px] flex-1 overflow-hidden bg-paper-3">
                    {j < i && <div className="h-full w-full bg-ink" />}
                    {j === i && <div key={i} className="story-fill h-full w-full bg-ink"
                      style={{ animationDuration: `${DUR}ms`, animationPlayState: paused ? "paused" : "running", ...(reduce || i === last ? { transform: "none", animation: "none" } : {}) }} />}
                  </div>
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="x-label">AstroApocalypse · {String(i + 1).padStart(2, "0")}/{String(slides.length).padStart(2, "0")}</span>
                <button type="button" onClick={close} aria-label="Close story mode" className="x-mono grid h-11 w-11 place-items-center text-xl">×</button>
              </div>
            </div>

            <div className="relative flex-1 pt-16 pb-16" aria-live="polite">{slides[i]}</div>

            {/* tap zones: left third = back, rest = next. Hold to pause. */}
            {i < last && (
              <>
                <button type="button" aria-label="Previous slide" className="absolute bottom-16 left-0 top-24 w-1/3" onClick={tap(-1)} {...hold} />
                <button type="button" aria-label="Next slide" className="absolute bottom-16 right-0 top-24 w-2/3" onClick={tap(1)} {...hold} />
              </>
            )}
            <div className="x-label absolute inset-x-0 bottom-0 flex items-center justify-between border-t border-ink px-5 pt-3" style={{ paddingBottom: "max(14px, env(safe-area-inset-bottom))" }}>
              <span>For entertainment only.</span>
              {i === last ? <button type="button" className="tap px-2 !text-ink" onClick={() => setI(0)}>Replay</button> : <span>Tap to continue →</span>}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
