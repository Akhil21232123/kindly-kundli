"use client";
/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import ShareBar from "../ShareBar";
import { track } from "../track";

export type StoryData = {
  id: string; a: string; b: string; modeLabel: string;
  score: number; total: number; verdict: string; shareText: string;
  kootas: { title: string; score: number; max: number }[];
  sections: { title: string; body: string }[];
};

const DUR = 5500;
const BG = [
  "linear-gradient(165deg,#18143d,#2b2266 60%,#e8743b 140%)",
  "linear-gradient(165deg,#262058,#18143d 70%)",
  "linear-gradient(165deg,#3a1d4f,#18143d 55%,#ff5f6d 150%)",
  "linear-gradient(165deg,#18143d,#262058 50%,#ffd166 170%)",
];

function Slide({ kicker, title, children, center }: { kicker: string; title?: ReactNode; children?: ReactNode; center?: boolean }) {
  return (
    <div className={`pop flex h-full flex-col justify-center px-7 ${center ? "items-center text-center" : ""}`}>
      <div className="text-xs font-bold uppercase tracking-[.2em] text-haldi">{kicker}</div>
      {title && <h2 className="mt-3 font-display text-4xl font-extrabold leading-[1.05]">{title}</h2>}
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
    <Slide key="intro" center kicker={`${data.modeLabel} check`} title={<>{data.a} <span className="text-haldi">×</span> {data.b}</>}>
      <p className="text-lg text-cream/80">The stars did the maths. Tap to see how it went.</p>
      <img src="/icon-192.png" alt="" width={120} height={120} className="floaty mx-auto mt-10 rounded-[30px] shadow-2xl" />
    </Slide>,
    <Slide key="score" center kicker="Your score">
      <div className="font-display text-[120px] font-extrabold leading-none"><span className="text-gradient">{data.score}</span><span className="text-3xl text-cream/70">/100</span></div>
      <p className="mt-3 text-lg">Guna Milan <b className="text-haldi">{data.total}/36</b></p>
    </Slide>,
    <Slide key="kootas" kicker="The 8 kootas" title="Where you click, where you clash">
      <ul className="space-y-2.5">
        {data.kootas.map((k) => (
          <li key={k.title}>
            <div className="flex justify-between text-sm font-semibold"><span>{k.title.split(" · ")[1] ?? k.title}</span><span className="text-haldi">{k.score}/{k.max}</span></div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-haldi to-coral" style={{ width: `${(k.score / k.max) * 100}%` }} /></div>
          </li>
        ))}
      </ul>
    </Slide>,
    love && <Slide key="love" kicker={love.title} title={love.title === "Love" ? "💞 The love part" : "🤝 The bond"}><p className="text-xl leading-snug">{love.body}</p></Slide>,
    fights && <Slide key="fights" kicker="Fights" title="🥊 How you fight"><p className="text-xl leading-snug">{fights.body}</p></Slide>,
    flags && <Slide key="flags" kicker="Red flags" title="🚩 Watch out"><p className="text-lg leading-snug">{flags.body}</p></Slide>,
    tips && <Slide key="tips" kicker="Survival tips" title="🧃 Keep it alive"><p className="whitespace-pre-line text-lg leading-relaxed">{tips.body}</p></Slide>,
    <Slide key="verdict" center kicker="The verdict"><p className="font-display text-4xl font-extrabold leading-tight">&ldquo;{data.verdict}&rdquo;</p></Slide>,
    <Slide key="share" kicker="Your turn" title="Post it. Then make them check theirs.">
      <p className="mb-5 text-cream/75">Your challenge link lets a friend enter just their own details.</p>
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
      <button ref={opener} type="button" onClick={start} className="btn-ghost w-full !border-haldi/50 !text-base">
        ▶ Play story mode <span className="text-xs font-semibold text-cream/60">· {slides.length} slides</span>
      </button>
      {open && (
        <div role="dialog" aria-modal="true" aria-label="Report story mode" style={{ height: "100dvh" }} className="fade-in fixed inset-x-0 top-0 z-50 bg-ink">
          <div className="relative mx-auto flex h-full max-w-md flex-col overflow-hidden" style={{ background: BG[i % BG.length], transition: "background .4s" }}>
            <div className="absolute inset-x-0 top-0 z-10 px-3" style={{ paddingTop: "max(10px, env(safe-area-inset-top))" }}>
              <div className="flex gap-1" aria-hidden>
                {slides.map((_, j) => (
                  <div key={j} className="h-1 flex-1 overflow-hidden rounded-full bg-white/25">
                    {j < i && <div className="h-full w-full bg-cream" />}
                    {j === i && <div key={i} className="story-fill h-full w-full bg-cream"
                      style={{ animationDuration: `${DUR}ms`, animationPlayState: paused ? "paused" : "running", ...(reduce || i === last ? { transform: "none", animation: "none" } : {}) }} />}
                  </div>
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-xs font-bold text-cream/80">AstroApocalypse · {i + 1}/{slides.length}</span>
                <button type="button" onClick={close} aria-label="Close story mode" className="grid h-11 w-11 place-items-center rounded-full text-xl">✕</button>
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
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between px-5 text-[11px] text-cream/55" style={{ paddingBottom: "max(14px, env(safe-area-inset-bottom))" }}>
              <span>For entertainment only.</span>
              {i === last ? <button type="button" className="tap px-2 font-semibold text-cream/80" onClick={() => setI(0)}>↺ Replay</button> : <span>Tap to continue →</span>}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
