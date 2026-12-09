"use client";

import { useCallback, useEffect, useState } from "react";
import type { Plan, PlanScene } from "@/lib/engagement/quest";
import { sceneAt, START_SCORE, STEPS } from "@/lib/engagement/quest";
import { BADGE_LABELS } from "./badgeLabels";
import ShareCardButton from "./ShareCardButton";

const TRAIT = { Fire: "🔥", Earth: "🌱", Air: "💨", Water: "🌊" } as const;
type Result = { id: string; practice: boolean; score: number; title: string; blurb: string; reward?: { coins: number; xp: number; newBadges: string[] } };
type Vs = { id: string; score: number; title: string; who: string } | null;

const CSS = `
@keyframes kq-in{from{opacity:0;transform:translateY(18px) scale(.97)}to{opacity:1;transform:none}}
@keyframes kq-pop{0%{transform:scale(.6);opacity:0}60%{transform:scale(1.08);opacity:1}100%{transform:scale(1)}}
@keyframes kq-shake{0%,100%{transform:translateX(0)}20%{transform:translateX(-8px)}40%{transform:translateX(8px)}60%{transform:translateX(-5px)}80%{transform:translateX(5px)}}
@keyframes kq-float{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-10px) rotate(3deg)}}
@keyframes kq-bar{from{transform:scaleX(0)}}
@keyframes kq-confetti{0%{transform:translateY(-20px) rotate(0);opacity:1}100%{transform:translateY(420px) rotate(540deg);opacity:0}}
.kq-in{animation:kq-in .45s cubic-bezier(.2,.8,.2,1) both}
.kq-pop{animation:kq-pop .5s cubic-bezier(.2,.8,.2,1) both}
.kq-shake{animation:kq-shake .45s ease both}
.kq-float{animation:kq-float 3s ease-in-out infinite}
`;

function Confetti() {
  const bits = Array.from({ length: 18 }, (_, i) => i);
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 h-0 overflow-visible">
      {bits.map((i) => (
        <span key={i} className="absolute top-0 h-3 w-2 rounded-sm"
          style={{ left: `${(i * 53) % 100}%`, background: ["#ffd166", "#ff5f6d", "#e8743b", "#fff7ec"][i % 4],
            animation: `kq-confetti ${1.4 + (i % 5) * 0.25}s ease-in ${(i % 6) * 0.08}s both` }} />
      ))}
    </div>
  );
}

function Count({ to }: { to: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf = 0; const t0 = performance.now();
    const tick = (t: number) => { const k = Math.min(1, (t - t0) / 1200); setN(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <>{n}</>;
}

export default function QuestGame({ played, vs, hasChart }: { played: Result | null; vs: Vs; hasChart: boolean }) {
  const [phase, setPhase] = useState<"intro" | "loading" | "play" | "submitting" | "done">(played ? "done" : "intro");
  const [plan, setPlan] = useState<Plan | null>(null);
  const [nonce, setNonce] = useState<string | null>(null);
  const [choices, setChoices] = useState<number[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [result, setResult] = useState<Result | null>(played);
  const [err, setErr] = useState("");
  const [scoredDone, setScoredDone] = useState(!!played);

  const step = choices.length;
  const scene: PlanScene | null = plan && step < STEPS ? sceneAt(plan, [...choices, 0], step) : null;
  const running = plan ? choices.reduce((s, c, i) => s + sceneAt(plan, choices, i).choices[c].delta, START_SCORE) : START_SCORE;

  const start = useCallback(async (practice: boolean) => {
    setErr(""); setPhase("loading");
    const r = await fetch(`/api/quest/plan${practice ? "?practice=1" : ""}`);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(j.error ?? "The stars are buffering."); setPhase("intro"); return; }
    setPlan(j.plan); setNonce(j.nonce); setChoices([]); setPicked(null); setPhase("play");
  }, []);

  async function finish(all: number[]) {
    setPhase("submitting");
    const r = await fetch("/api/quest/submit", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ day: plan!.day, nonce, choices: all, vs: vs?.id ?? null }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok && !j.id) { setErr(j.error ?? "Couldn't score that run."); setPhase("intro"); return; }
    if (!j.practice) setScoredDone(true);
    setResult({ ...j, blurb: j.blurb ?? "" }); setPhase("done");
  }

  function choose(i: number) {
    if (picked !== null) return;
    setPicked(i);
  }
  function next() {
    const all = [...choices, picked!];
    setPicked(null);
    setChoices(all);
    if (all.length === STEPS) finish(all);
  }

  const vsBanner = vs && (
    <div className="kq-in rounded-2xl border border-haldi/40 bg-haldi/10 p-4 text-center">
      <div className="text-xs uppercase tracking-widest text-haldi">Challenge</div>
      <div className="font-display text-lg font-extrabold">{vs.who} scored {vs.score} ({vs.title})</div>
      <div className="text-sm text-cream/70">Your chart, your odds. Beat it.</div>
    </div>
  );

  return (
    <div className="relative space-y-4">
      <style>{CSS}</style>

      {phase === "intro" && (
        <div className="space-y-4">
          {vsBanner}
          <div className="card kq-in space-y-4 p-6 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icon-512.png" alt="" width={120} height={120} className="kq-float mx-auto rounded-[28px]" />
            <h2 className="font-display text-2xl font-extrabold">Survive one day under today&apos;s sky</h2>
            <p className="text-sm text-cream/75">6 choices, 60 seconds. Today&apos;s real transits change the scenes. Your chart tilts the odds.</p>
            {!hasChart && <p className="text-xs text-haldi">Tip: set your Moon rashi on <a className="underline" href="/daily">/daily</a> so your chart tilts the odds.</p>}
            {!scoredDone ? (
              <button className="btn-primary" onClick={() => start(false)}>Play today&apos;s ranked run</button>
            ) : <p className="text-sm text-cream/70">Today&apos;s ranked run is done. Practice is unlimited.</p>}
            <button className="w-full rounded-full border border-white/20 px-4 py-3 font-semibold" onClick={() => start(true)}>Practice run (unranked)</button>
            {err && <p className="text-sm font-semibold text-coral">{err}</p>}
          </div>
        </div>
      )}

      {(phase === "loading" || phase === "submitting") && (
        <div className="card p-10 text-center">
          <div className="kq-float mx-auto w-fit text-5xl">🪐</div>
          <p className="mt-4 text-cream/70">{phase === "loading" ? "Reading today's transits…" : "Planets are tallying your karma…"}</p>
        </div>
      )}

      {phase === "play" && plan && scene && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex flex-1 gap-1.5">
              {Array.from({ length: STEPS }, (_, i) => (
                <div key={i} className={`h-2 flex-1 rounded-full transition-colors duration-500 ${i < step ? "bg-haldi" : i === step ? "bg-coral" : "bg-white/15"}`} />
              ))}
            </div>
            <div className="font-display text-lg font-extrabold tabular-nums text-haldi">{Math.max(0, Math.min(1000, running))}</div>
          </div>
          {step === 0 && plan.modifiers.length > 0 && (
            <div className="kq-in flex flex-wrap gap-2">
              {plan.modifiers.map((m) => <span key={m.label} className="rounded-full bg-white/10 px-3 py-1 text-[11px]"><b>{m.label}</b>: {m.detail}</span>)}
            </div>
          )}
          <div key={`${step}-${scene.id}`} className="card kq-in space-y-4 p-5">
            <div className="flex items-center justify-between text-xs uppercase tracking-widest text-cream/60">
              <span>{scene.time}</span>
              {scene.tag && <span className="rounded-full bg-coral/20 px-3 py-1 font-bold text-coral">{scene.tag}</span>}
            </div>
            <p className="font-display text-xl font-extrabold leading-snug">{scene.text}</p>
            <div className="space-y-2">
              {scene.choices.map((c, i) => {
                const chosen = picked === i, faded = picked !== null && !chosen;
                return (
                  <button key={i} onClick={() => choose(i)} disabled={picked !== null}
                    className={`kq-in w-full rounded-2xl border px-4 py-3 text-left transition active:scale-[.98] ${chosen ? (c.good ? "border-haldi bg-haldi/15" : "border-coral bg-coral/15 kq-shake") : "border-white/15 bg-white/5 hover:bg-white/10"} ${faded ? "opacity-35" : ""}`}
                    style={{ animationDelay: `${0.08 * (i + 1)}s` }}>
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-semibold">{TRAIT[c.trait]} {c.label}</span>
                      <span className="shrink-0 text-[11px] text-cream/55">{c.odds}% vibe</span>
                    </div>
                  </button>
                );
              })}
            </div>
            {picked !== null && (
              <div className="kq-pop space-y-3">
                <div className={`rounded-2xl p-4 ${scene.choices[picked].good ? "bg-haldi/15" : "bg-coral/15"}`}>
                  <div className={`font-display text-lg font-extrabold ${scene.choices[picked].good ? "text-haldi" : "text-coral"}`}>
                    {scene.choices[picked].good ? "Peace +" : "Kalesh "}{scene.choices[picked].good ? scene.choices[picked].delta : scene.choices[picked].delta}
                  </div>
                  <p className="text-sm">{scene.choices[picked].text}</p>
                </div>
                <button className="btn-primary" onClick={next}>{step + 1 === STEPS ? "See my verdict" : "Next →"}</button>
              </div>
            )}
          </div>
        </div>
      )}

      {phase === "done" && result && (
        <div className="space-y-4">
          <div className="card kq-pop relative overflow-hidden p-6 text-center">
            {result.score >= 700 && <Confetti />}
            <div className="text-xs uppercase tracking-widest text-cream/60">{result.practice ? "Practice run" : "Today's ranked run"}</div>
            <div className="mt-2 font-display text-7xl font-extrabold text-haldi tabular-nums"><Count to={result.score} /><span className="text-2xl text-cream/70">/1000</span></div>
            <div className="mt-2 font-display text-2xl font-extrabold">{result.title}</div>
            {result.blurb && <p className="text-sm text-cream/75">{result.blurb}</p>}
            {vs && <p className="mt-3 font-semibold">{result.score > vs.score ? `You beat ${vs.who} by ${result.score - vs.score}! 👑` : result.score === vs.score ? `Exact tie with ${vs.who}. Cosmic.` : `${vs.who} wins by ${vs.score - result.score}. Rematch tomorrow?`}</p>}
            {result.reward && (result.reward.coins > 0 || result.reward.xp > 0) && (
              <p className="mt-3 text-sm text-haldi">+{result.reward.coins} Karma Coins · +{result.reward.xp} XP{result.reward.newBadges.map((b) => ` · 🏅 ${BADGE_LABELS[b] ?? b}`).join("")}</p>
            )}
          </div>
          <ShareCardButton kind="quest" src={`/api/quest/card?run=${result.id}`} link={`/quest?vs=${result.id}`} text={`I got "${result.title}" (${result.score}) in today's Kalesh Quest. Beat my score:`} label="Share my score" />
          <button className="w-full rounded-full border border-white/20 px-4 py-3 text-sm font-semibold"
            onClick={async () => { await navigator.clipboard.writeText(`${location.origin}/quest?vs=${result.id}`); setErr("Challenge link copied. Drop it in the group chat."); }}>
            Copy &ldquo;Beat my score&rdquo; link
          </button>
          <div className="grid grid-cols-2 gap-3">
            <button className="rounded-full bg-white/10 px-4 py-3 font-bold" onClick={() => start(true)}>Practice again</button>
            <a href="/leaderboard" className="rounded-full bg-white/10 px-4 py-3 text-center font-bold">Leaderboard</a>
          </div>
          {err && <p className="text-center text-sm text-haldi">{err}</p>}
        </div>
      )}
    </div>
  );
}
