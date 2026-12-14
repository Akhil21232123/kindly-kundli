"use client";

import { useCallback, useState } from "react";
import { Button, toast } from "@/components/ds";
import { Err, Meter, Notice, Panel } from "@/components/extras/ui";
import { SplitFlap } from "@/components/instrument";
import type { Plan, PlanScene } from "@/lib/engagement/quest";
import { sceneAt, START_SCORE, STEPS } from "@/lib/engagement/quest";
import { BADGE_LABELS } from "./badgeLabels";
import ShareCardButton from "./ShareCardButton";

type Result = { id: string; practice: boolean; score: number; title: string; blurb: string; reward?: { coins: number; xp: number; newBadges: string[] } };
type Vs = { id: string; score: number; title: string; who: string } | null;
const LETTER = "ABCD";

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
    <table className="x-table">
      <caption>Challenge</caption>
      <tbody><tr><th scope="row">{vs.who}</th><td className="txt">{vs.title}</td><td className="num"><b>{vs.score}</b>/1000</td></tr></tbody>
    </table>
  );

  async function copyChallenge() {
    if (!result) return;
    try { await navigator.clipboard.writeText(`${location.origin}/quest?vs=${result.id}`); toast("Challenge link copied. Drop it in the group chat.", { tone: "success" }); } catch { /* blocked */ }
  }

  return (
    <div className="space-y-6">
      {phase === "intro" && (
        <Panel label="Kalesh Quest · today" id={`${STEPS} SCENES`} className="x-in" style={{ "--d": "200ms" } as React.CSSProperties}>
          {vsBanner}
          <h2 className="x-h2">Survive one day under today&apos;s sky</h2>
          <p className="x-body x-2">{STEPS} choices, 60 seconds. Today&apos;s real transits change the scenes. Your chart tilts the odds.</p>
          {!hasChart && <Notice>Set your Moon rashi on <a href="/daily">Daily Kalesh</a> so your chart tilts the odds.</Notice>}
          {!scoredDone ? (
            <Button variant="primary" size="L" block onClick={() => start(false)}>Play today&apos;s ranked run</Button>
          ) : <p className="x-label">Today&apos;s ranked run is done · practice is unlimited</p>}
          <Button variant="secondary" block onClick={() => start(true)}>Practice run (unranked)</Button>
          <div aria-live="polite">{err && <Err>{err}</Err>}</div>
        </Panel>
      )}

      {(phase === "loading" || phase === "submitting") && (
        <Panel label="Kalesh Quest" id="…" aria-busy="true">
          <p className="x-mono text-[13px]">› {phase === "loading" ? "READING TODAY'S TRANSITS" : "TALLYING YOUR KARMA"} <span className="cl-blink" aria-hidden="true">■</span></p>
        </Panel>
      )}

      {phase === "play" && plan && scene && (
        <div className="space-y-4">
          <div className="grid grid-cols-[1fr_auto] items-end gap-4">
            <div role="progressbar" aria-valuemin={0} aria-valuemax={STEPS} aria-valuenow={step} aria-label={`Scene ${step + 1} of ${STEPS}`}>
              <p className="x-label mb-2">Scene {String(step + 1).padStart(2, "0")}/{String(STEPS).padStart(2, "0")}</p>
              <Meter value={step} n={STEPS} label={`Scene ${step + 1} of ${STEPS}`} />
            </div>
            <p className="x-mono text-[28px] leading-none" aria-label={`Score ${running}`}><SplitFlap value={String(Math.max(0, Math.min(1000, running)))} className="sf-plain" flips={5} /></p>
          </div>
          {step === 0 && plan.modifiers.length > 0 && (
            <table className="x-table">
              <caption>Today&apos;s modifiers</caption>
              <tbody>{plan.modifiers.map((m) => <tr key={m.label}><th scope="row">{m.label}</th><td className="txt">{m.detail}</td></tr>)}</tbody>
            </table>
          )}
          <Panel key={`${step}-${scene.id}`} label={<span className="x-mono">{scene.time}</span>} id={scene.tag ?? `S-${String(step + 1).padStart(2, "0")}`} className="x-in" style={{ "--d": "0ms" } as React.CSSProperties}>
            <p className="x-h3">{scene.text}</p>
            <div className="border-t border-ink">
              {scene.choices.map((c, i) => {
                const chosen = picked === i, faded = picked !== null && !chosen;
                return (
                  <button key={i} type="button" onClick={() => choose(i)} disabled={picked !== null}
                    className={`grid min-h-14 w-full grid-cols-[28px_1fr_auto] items-center gap-3 border-b border-rule px-2 py-3 text-left transition-colors duration-150 ${chosen ? "bg-ink text-paper" : "hover:bg-paper-2"} ${faded ? "opacity-40" : ""}`}>
                    <span className="x-mono text-[13px]">{LETTER[i]}</span>
                    <span className="font-semibold">{c.label}</span>
                    <span className="x-mono text-[12px]">{c.odds}% <span className={chosen ? "" : "x-muted"}>· {c.trait.toUpperCase()}</span></span>
                  </button>
                );
              })}
            </div>
            {picked !== null && (
              <div className="x-in space-y-4" style={{ "--d": "0ms" } as React.CSSProperties}>
                <div role="status" className="border-l-2 pl-4" style={{ borderColor: scene.choices[picked].good ? "var(--ink)" : "var(--signal)" }}>
                  <p className="x-label" style={{ color: scene.choices[picked].good ? "var(--ink)" : "var(--signal-ink)" }}>
                    {scene.choices[picked].good ? "Peace" : "Kalesh"} <span className="x-mono">{scene.choices[picked].good ? `+${scene.choices[picked].delta}` : scene.choices[picked].delta}</span>
                  </p>
                  <p className="x-body mt-1">{scene.choices[picked].text}</p>
                </div>
                <Button variant="primary" size="L" block onClick={next}>{step + 1 === STEPS ? "See my verdict" : "Next scene"}</Button>
              </div>
            )}
          </Panel>
        </div>
      )}

      {phase === "done" && result && (
        <div className="space-y-4">
          <Panel label={result.practice ? "Practice run" : "Today's ranked run"} id={`RUN № ${result.id}`}>
            <p className="x-fig-num"><SplitFlap value={String(result.score)} className="sf-plain" flips={10} label={`${result.score} out of 1000`} /><small>/1000</small></p>
            <p className="x-h2">{result.title}</p>
            {result.blurb && <p className="x-body x-2">{result.blurb}</p>}
            {(vs || (result.reward && (result.reward.coins > 0 || result.reward.xp > 0))) && (
              <table className="x-table">
                <tbody>
                  {vs && <tr><th scope="row">vs {vs.who}</th><td className="txt">{result.score > vs.score ? `You win by ${result.score - vs.score}.` : result.score === vs.score ? "Exact tie. Cosmic." : `${vs.who} wins by ${vs.score - result.score}. Rematch tomorrow?`}</td></tr>}
                  {result.reward && result.reward.coins > 0 && <tr><th scope="row">Karma coins</th><td className="num">+{result.reward.coins}</td></tr>}
                  {result.reward && result.reward.xp > 0 && <tr><th scope="row">XP</th><td className="num">+{result.reward.xp}</td></tr>}
                  {result.reward?.newBadges.map((b) => <tr key={b}><th scope="row">New badge</th><td className="txt">{BADGE_LABELS[b] ?? b}</td></tr>)}
                </tbody>
              </table>
            )}
          </Panel>
          <ShareCardButton kind="quest" primary src={`/api/quest/card?run=${result.id}`} link={`/quest?vs=${result.id}`} text={`I got "${result.title}" (${result.score}) in today's Kalesh Quest. Beat my score:`} label="Share my score" />
          <Button variant="secondary" block iconLeft="copy" onClick={copyChallenge}>Copy &ldquo;Beat my score&rdquo; link</Button>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" block onClick={() => start(true)}>Practice again</Button>
            <Button variant="secondary" block href="/leaderboard">Leaderboard</Button>
          </div>
          <div aria-live="polite">{err && <Err>{err}</Err>}</div>
        </div>
      )}
    </div>
  );
}
