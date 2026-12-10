"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Card, Icon, Mascot, toast, type IconName } from "@/components/ds";
import type { Plan, PlanScene } from "@/lib/engagement/quest";
import { sceneAt, START_SCORE, STEPS } from "@/lib/engagement/quest";
import { BADGE_LABELS } from "./badgeLabels";
import ShareCardButton from "./ShareCardButton";

const TRAIT: Record<"Fire" | "Earth" | "Air" | "Water", IconName> = { Fire: "flame", Earth: "pin", Air: "star", Water: "moon" };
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
          style={{ left: `${(i * 53) % 100}%`, background: ["var(--gold-400)", "var(--coral-500)", "var(--saffron-500)", "var(--cream-50)"][i % 4],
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
    <div className="kq-in rounded-md border border-gold-400/40 bg-surface-1 p-4 text-center">
      <p className="t-kicker">Challenge</p>
      <p className="t-h4 mt-1">{vs.who} scored <span className="t-mono-inline text-gold-400">{vs.score}</span> ({vs.title})</p>
      <p className="t-micro mt-1 text-muted">Your chart, your odds. Beat it.</p>
    </div>
  );

  async function copyChallenge() {
    if (!result) return;
    try { await navigator.clipboard.writeText(`${location.origin}/quest?vs=${result.id}`); toast("Challenge link copied. Drop it in the group chat.", { tone: "success" }); } catch { /* blocked */ }
  }

  return (
    <div className="relative space-y-4">
      <style>{CSS}</style>

      {phase === "intro" && (
        <div className="space-y-4">
          {vsBanner}
          <Card elevation={3} className="kq-in space-y-5 text-center">
            <div className="flex justify-center"><Mascot pose="hero" size={128} /></div>
            <h2 className="t-h3">Survive one day under today&apos;s sky</h2>
            <p className="t-body text-secondary">6 choices, 60 seconds. Today&apos;s real transits change the scenes. Your chart tilts the odds.</p>
            {!hasChart && <p className="t-micro flex items-center justify-center gap-2 text-gold-400"><Icon name="info" size={16} />Set your Moon rashi on <a className="underline" href="/daily">Daily Kalesh</a> so your chart tilts the odds.</p>}
            {!scoredDone ? (
              <Button variant="primary" size="L" block onClick={() => start(false)}>Play today&apos;s ranked run</Button>
            ) : <p className="t-body text-secondary">Today&apos;s ranked run is done. Practice is unlimited.</p>}
            <Button variant="secondary" block onClick={() => start(true)}>Practice run (unranked)</Button>
            <div aria-live="polite">{err && <p role="alert" className="t-micro flex items-center justify-center gap-2 text-error-400"><Icon name="alert" size={16} />{err}</p>}</div>
          </Card>
        </div>
      )}

      {(phase === "loading" || phase === "submitting") && (
        <Card className="flex flex-col items-center gap-4 py-10 text-center" aria-busy="true">
          <Mascot pose="reading" size={120} />
          <p className="t-body text-secondary">{phase === "loading" ? "Reading today's transits…" : "Planets are tallying your karma…"}</p>
        </Card>
      )}

      {phase === "play" && plan && scene && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex flex-1 gap-1.5" role="progressbar" aria-valuemin={0} aria-valuemax={STEPS} aria-valuenow={step} aria-label={`Scene ${step + 1} of ${STEPS}`}>
              {Array.from({ length: STEPS }, (_, i) => (
                <div key={i} className={`h-2 flex-1 rounded-pill transition-colors duration-500 ${i < step ? "bg-gold-400" : i === step ? "bg-nebula-500" : "bg-surface-3"}`} />
              ))}
            </div>
            <div className="t-data min-w-12 text-right font-bold text-gold-400">{Math.max(0, Math.min(1000, running))}</div>
          </div>
          {step === 0 && plan.modifiers.length > 0 && (
            <ul className="kq-in flex flex-wrap gap-2">
              {plan.modifiers.map((m) => <li key={m.label} className="t-micro rounded-pill border border-subtle bg-surface-1 px-3 py-1.5"><b>{m.label}</b>: {m.detail}</li>)}
            </ul>
          )}
          <Card elevation={3} key={`${step}-${scene.id}`} className="kq-in space-y-5">
            <div className="flex items-center justify-between gap-3">
              <span className="t-data text-muted">{scene.time}</span>
              {scene.tag && <span className="t-micro rounded-pill border border-coral-500/50 px-3 py-1 font-bold text-coral-400">{scene.tag}</span>}
            </div>
            <p className="font-display text-[22px] font-extrabold leading-snug desk:text-[26px]">{scene.text}</p>
            <div className="space-y-2">
              {scene.choices.map((c, i) => {
                const chosen = picked === i, faded = picked !== null && !chosen;
                return (
                  <button key={i} type="button" onClick={() => choose(i)} disabled={picked !== null}
                    className={`kq-in flex min-h-14 w-full items-center justify-between gap-3 rounded-sm border px-4 py-3 text-left transition-[background-color,border-color,opacity] duration-150 active:scale-[.98] ${chosen ? (c.good ? "border-gold-400 bg-surface-3" : "kq-shake border-coral-500 bg-surface-3") : "border-border-default bg-surface-1 hover:border-gold-400"} ${faded ? "opacity-40" : ""}`}
                    style={{ animationDelay: `${0.08 * (i + 1)}s` }}>
                    <span className="t-body-strong flex items-center gap-3"><Icon name={TRAIT[c.trait]} size={18} className="shrink-0 text-gold-400" />{c.label}</span>
                    <span className="t-data shrink-0 text-[12px] text-muted">{c.odds}% vibe</span>
                  </button>
                );
              })}
            </div>
            {picked !== null && (
              <div className="kq-pop space-y-4">
                <div className="rounded-sm border border-subtle bg-surface-1 p-4" role="status">
                  <p className={`t-h4 ${scene.choices[picked].good ? "text-gold-400" : "text-coral-400"}`}>
                    {scene.choices[picked].good ? "Peace " : "Kalesh "}<span className="t-mono-inline">{scene.choices[picked].good ? `+${scene.choices[picked].delta}` : scene.choices[picked].delta}</span>
                  </p>
                  <p className="t-body mt-1">{scene.choices[picked].text}</p>
                </div>
                <Button variant="primary" size="L" block onClick={next}>{step + 1 === STEPS ? "See my verdict" : "Next scene"}</Button>
              </div>
            )}
          </Card>
        </div>
      )}

      {phase === "done" && result && (
        <div className="space-y-4">
          <Card elevation={3} className="kq-pop relative overflow-hidden text-center">
            {result.score >= 700 && <Confetti />}
            <div className="flex justify-center"><Mascot pose={result.score >= 700 ? "success" : result.score >= 400 ? "reveal" : "error"} size={112} /></div>
            <p className="t-kicker mt-3">{result.practice ? "Practice run" : "Today's ranked run"}</p>
            <p className="t-score-xl mt-2 text-gold-400"><Count to={result.score} /><span className="t-data text-muted">/1000</span></p>
            <p className="t-h3 mt-2">{result.title}</p>
            {result.blurb && <p className="t-body mt-1 text-secondary">{result.blurb}</p>}
            {vs && <p className="t-body-strong mt-3">{result.score > vs.score ? `You beat ${vs.who} by ${result.score - vs.score}.` : result.score === vs.score ? `Exact tie with ${vs.who}. Cosmic.` : `${vs.who} wins by ${vs.score - result.score}. Rematch tomorrow?`}</p>}
            {result.reward && (result.reward.coins > 0 || result.reward.xp > 0) && (
              <p className="t-micro mt-3 text-gold-400">+{result.reward.coins} Karma Coins · +{result.reward.xp} XP{result.reward.newBadges.map((b) => ` · Badge: ${BADGE_LABELS[b] ?? b}`).join("")}</p>
            )}
          </Card>
          <ShareCardButton kind="quest" primary src={`/api/quest/card?run=${result.id}`} link={`/quest?vs=${result.id}`} text={`I got "${result.title}" (${result.score}) in today's Kalesh Quest. Beat my score:`} label="Share my score" />
          <Button variant="secondary" block iconLeft="copy" onClick={copyChallenge}>Copy &ldquo;Beat my score&rdquo; link</Button>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" block iconLeft="refresh" onClick={() => start(true)}>Practice again</Button>
            <Button variant="secondary" block href="/leaderboard" iconLeft="score">Leaderboard</Button>
          </div>
          <div aria-live="polite">{err && <p role="alert" className="t-micro text-center text-error-400">{err}</p>}</div>
        </div>
      )}
    </div>
  );
}
