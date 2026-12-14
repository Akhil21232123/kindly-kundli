"use client";

import { P } from "@/lib/palette";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { track } from "@/components/track";
import { Button } from "@/components/ds";
import "@/components/extras/extras.css";
import { tierPrice } from "@/lib/pricing";
import { CRATE_ODDS, SIGNS, SIGN_HUE, narrator, signName } from "@/lib/orbit/content";
import { pickObituary, type Obit } from "@/lib/orbit/obituaries";
import {
  EFFECT_LABEL, TICK_HZ, createSim, scoreOf, step, type SimState,
} from "@/lib/orbit/sim";
import { Fx, Renderer, type Look } from "./render";

type Mission = { id: string; label: string; target: number; progress: number; done: boolean };
type Missions = { day: string; list: Mission[]; allDone: boolean; claimed: { label: string } | null };
type Weather = { id: string; title: string; effect: string };
type Player = { name: string | null; sign: number | null; hidden: boolean; equipped: Record<string, string>; freezes: number };
type GameState = {
  day: string; dailySeed: string; practiceSeeds: string[]; player: Player; streak: number; playedToday: boolean;
  missions: Missions; pb: number; dailyPb: number; unlocks: string[]; weather: Weather[];
  duel: { runId: string; seed: string; score: number; name: string; sign: number | null; expires: string; mine: boolean } | null;
};
type RunResult = {
  ok: boolean; reason?: string; runId?: string; score?: number; mode?: string; ranked?: boolean; flags?: string[];
  obit?: Obit; newObit?: boolean; codexCount?: number; codexTotal?: number; pb?: number; dailyPb?: number;
  rank?: { rank: number; total: number; aboveName: string | null; aboveScore: number | null; best: number } | null;
  streak?: number; usedFreeze?: boolean; coins?: number; newUnlocks?: string[]; missions?: Missions; named?: boolean;
  duel?: { runId: string; theirScore: number; name: string; won: boolean } | null;
};
type Death = {
  score: number; seconds: number; obit: Obit; narrator: string; killer: string | null;
  near: number; smashed: number; result: RunResult | null; pending: boolean; mode: Mode; eased: boolean;
};
type Mode = "daily" | "practice" | "duel";
type Phase = "loading" | "title" | "play" | "dying" | "dead" | "paused";

const QUICK = 8 * TICK_HZ;
const BREAK_MS = 30 * 60 * 1000;
const STEP_MS = 1000 / TICK_HZ;
const now = () => performance.now(); // only ever called from input/loop callbacks, never during render

const UNLOCK_NAMES: Record<string, string> = {
  "hat:cap": "Backwards cap", "hat:party": "Party cone", "hat:shades": "Shades", "hat:crown": "Crown", "hat:headphones": "Lofi headphones",
  "trail:sign": "Sign trail", "trail:sparkle": "Sparkle trail", "trail:fire": "Rage fire trail", "trail:rainbow": "Rainbow trail", "trail:steam": "Chai steam trail",
  "skin:ice": "Ice planet", "skin:lava": "Lava planet", "skin:disco": "Disco planet",
  "title:rookie": "Title: Space Rookie", "title:rock_dodger": "Title: Rock Dodger", "title:near_miss": "Title: Near-Miss Ninja",
  "title:chai_casualty": "Title: Chai Casualty", "title:rage": "Title: Rage Machine", "title:prepper": "Title: Doomsday Prepper",
  "title:regular": "Title: Daily Doomer", "title:cockroach": "Title: Cosmic Cockroach", "title:historian": "Title: Obituary Historian",
};

export default function OrbitGame() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<Renderer | null>(null);
  const fxRef = useRef(new Fx());
  const simRef = useRef<SimState | null>(null);
  const flipsRef = useRef<number[]>([]);
  const pendingRef = useRef(0);
  const accRef = useRef(0);
  const lastRef = useRef(0);
  const phaseRef = useRef<Phase>("loading");
  const modeRef = useRef<Mode>("daily");
  const seedRef = useRef("");
  const tokenRef = useRef<Promise<string | null> | null>(null);
  const easeRef = useRef<0 | 1>(0);
  const recentTicksRef = useRef<number[]>([]);
  const sessionRunsRef = useRef(0);
  const sessionStartRef = useRef(0);
  const lastEndRef = useRef(0);
  const deadAtRef = useRef(0);
  const idleThetaRef = useRef(-Math.PI / 2);
  const lookRef = useRef<Look>({ hat: "hat:none", trail: "trail:none", skin: "skin:classic", signHue: null, weather: new Set(), reducedMotion: false });
  const gsRef = useRef<GameState | null>(null);
  const fpsRef = useRef({ frames: 0, total: 0, worst: 0 });
  const hudRef = useRef<{ score: number; pb: number }>({ score: 0, pb: 0 });
  const loopRef = useRef<{ onDeath: () => void; drawHud: (r: Renderer, s: SimState) => void }>({ onDeath: () => {}, drawHud: () => {} });

  const [phase, setPhase] = useState<Phase>("loading");
  const [gs, setGs] = useState<GameState | null>(null);
  const [mode, setMode] = useState<Mode>("daily");
  const [death, setDeath] = useState<Death | null>(null);
  const [extra, setExtra] = useState<"promo-check" | "promo-daily" | "break" | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const setPhaseBoth = (p: Phase) => { phaseRef.current = p; setPhase(p); };

  // ---------- load state ----------
  const loadState = useCallback(async () => {
    const duel = new URLSearchParams(window.location.search).get("duel");
    const res = await fetch("/api/orbit/state" + (duel ? `?duel=${encodeURIComponent(duel)}` : ""), { cache: "no-store" });
    if (!res.ok) throw new Error("state " + res.status);
    const s = (await res.json()) as GameState;
    gsRef.current = s;
    setGs(s);
    const eq = s.player.equipped ?? {};
    lookRef.current = {
      ...lookRef.current,
      hat: eq.hat ?? "hat:none", trail: eq.trail ?? (s.player.sign != null ? "trail:sign" : "trail:none"), skin: eq.skin ?? "skin:classic",
      signHue: s.player.sign != null ? SIGN_HUE[s.player.sign] : null,
      weather: new Set(s.weather.map((w) => w.id)),
    };
    return s;
  }, []);

  useEffect(() => {
    lookRef.current.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the fetch resolves, not synchronously
    loadState().then((s) => {
      if (s.duel && !s.duel.mine) { modeRef.current = "duel"; setMode("duel"); }
      setPhaseBoth("title");
    }).catch(() => { setErr("Couldn't reach the cosmos. Check your connection and refresh."); });
  }, [loadState]);

  // ---------- canvas + loop ----------
  useEffect(() => {
    const canvas = canvasRef.current!, wrap = wrapRef.current!;
    const r = new Renderer(canvas);
    rendererRef.current = r;
    const fit = () => r.resize(wrap.clientWidth, wrap.clientHeight);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(wrap);
    let raf = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = lastRef.current ? now - lastRef.current : STEP_MS;
      lastRef.current = now;
      const f = fpsRef.current;
      if (dt < 250) { f.frames++; f.total += dt; if (f.frames > 30) f.worst = Math.max(f.worst, dt); }
      (window as unknown as { __orbitFps: unknown }).__orbitFps = { frames: f.frames, avgMs: f.total / Math.max(1, f.frames), worstMs: f.worst };

      const ph = phaseRef.current;
      const sim = simRef.current;
      if (ph === "play" && sim) {
        accRef.current += Math.min(dt, 100);
        let n = 0;
        while (accRef.current >= STEP_MS && n < 6) {
          accRef.current -= STEP_MS; n++;
          let flip = false;
          if (pendingRef.current > 0) { pendingRef.current--; flip = true; flipsRef.current.push(sim.tick); }
          const ev = step(sim, flip);
          if (ev.length) fxRef.current.onEvents(ev, lookRef.current.reducedMotion);
          if (ev.some((e) => e.t === "near") && !lookRef.current.reducedMotion) navigator.vibrate?.(8);
          if (!sim.alive) { loopRef.current.onDeath(); break; }
        }
      } else if (ph === "title" || ph === "loading") {
        idleThetaRef.current += 0.012;
      }
      const target = ph === "title" || ph === "loading" ? 0.4 : 0.5;
      if (Math.abs(r.cyFrac - target) > 0.001) { r.cyFrac += (target - r.cyFrac) * 0.12; r.recenter(); }
      r.draw(ph === "title" || ph === "loading" ? null : sim, fxRef.current, lookRef.current, { idleTheta: idleThetaRef.current, dead: ph === "dying" || ph === "dead" });
      if (sim && (ph === "play" || ph === "dying" || ph === "paused")) loopRef.current.drawHud(r, sim);
    };
    raf = requestAnimationFrame(frame);
    if (process.env.NODE_ENV !== "production") {
      // Dev-only hook for headless play-tests (scripts drive a look-ahead bot through it).
      (window as unknown as { __orbit: unknown }).__orbit = { sim: () => simRef.current, step, flip: () => { pendingRef.current++; } };
    }
    const vis = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf); raf = 0;
        if (phaseRef.current === "play") setPhaseBoth("paused");
      } else if (!raf) { lastRef.current = 0; raf = requestAnimationFrame(frame); }
    };
    document.addEventListener("visibilitychange", vis);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener("visibilitychange", vis); };
  }, []);

  function drawHud(r: Renderer, s: SimState) {
    const ctx = r.ctx;
    const f = r.fonts;
    const score = scoreOf(s);
    ctx.textAlign = "center";
    ctx.fillStyle = P.ink;
    ctx.font = `500 44px ${f.mono}`;
    ctx.fillText(String(score), r.w / 2, 58);
    ctx.font = `400 11px ${f.mono}`;
    ctx.fillStyle = P.ink3;
    const pb = hudRef.current.pb;
    ctx.fillText(`T+${(s.tick / TICK_HZ).toFixed(1)}S${pb ? `  ·  PB ${pb}` : ""}`, r.w / 2, 78);
    // chaos meter: 20 ink segments, signal while raging
    const segs = 20, gap = 2, bw = 160, bx = r.w / 2 - bw / 2, by = 88, sw = (bw - gap * (segs - 1)) / segs;
    const fill = s.rage > 0 ? s.rage / 300 : s.chaos / 100;
    for (let i = 0; i < segs; i++) {
      ctx.fillStyle = i < Math.round(fill * segs) ? (s.rage > 0 ? P.signal : P.ink) : P.paper3;
      ctx.fillRect(bx + i * (sw + gap), by, sw, 6);
    }
    ctx.font = `500 9px ${f.mono}`; ctx.fillStyle = s.rage > 0 ? P.signalInk : P.ink3;
    ctx.fillText(s.rage > 0 ? "COSMIC RAGE · SMASH EVERYTHING" : "CHAOS METER", r.w / 2, by + 20);
    // mode label
    ctx.textAlign = "left"; ctx.font = `500 10px ${f.mono}`;
    ctx.fillStyle = P.ink;
    ctx.fillText(modeRef.current === "daily" ? "§ DAILY DOOMSDAY" : modeRef.current === "duel" ? "§ DUEL" : "§ PRACTICE", 14, 22);
    if (easeRef.current) { ctx.fillStyle = P.ink3; ctx.fillText("WARM-UP · UNRANKED", 14, 38); }
    if (s.effect) {
      ctx.textAlign = "center"; ctx.font = `500 11px ${f.mono}`; ctx.fillStyle = P.signalInk;
      ctx.fillText(EFFECT_LABEL[s.effect].toUpperCase(), r.w / 2, r.h - 28);
    }
    const duel = gsRef.current?.duel;
    if (modeRef.current === "duel" && duel) {
      ctx.textAlign = "right"; ctx.font = `500 10px ${f.mono}`;
      ctx.fillStyle = score > duel.score ? P.verify : P.ink;
      ctx.fillText(`${duel.name.toUpperCase()}: ${duel.score}`, r.w - 14, 22);
    }
    hudRef.current.score = score;
  }

  // ---------- run control ----------
  const nextSeed = useCallback((): string | null => {
    const s = gsRef.current;
    if (!s) return null;
    if (modeRef.current === "duel" && s.duel) return s.duel.seed;
    if (modeRef.current === "daily") return s.dailySeed;
    const seed = s.practiceSeeds.shift() ?? null;
    if (s.practiceSeeds.length < 2) loadState().catch(() => {});
    return seed;
  }, [loadState]);

  const startRun = useCallback(() => {
    const seed = nextSeed();
    if (!seed) return;
    const t0 = now();
    if (t0 - lastEndRef.current > 5 * 60 * 1000 || !sessionStartRef.current) sessionStartRef.current = t0;
    const rt = recentTicksRef.current;
    easeRef.current = rt.length >= 3 && rt.slice(-3).every((t) => t < QUICK) ? 1 : 0;
    seedRef.current = seed;
    simRef.current = createSim(seed, easeRef.current);
    flipsRef.current = [];
    pendingRef.current = 0;
    accRef.current = 0;
    fxRef.current.reset();
    hudRef.current.pb = Math.max(gsRef.current?.pb ?? 0, 0);
    setDeath(null);
    setExtra(null);
    setPhaseBoth("play");
    tokenRef.current = fetch("/api/orbit/start", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ seed, mode: modeRef.current, ease: easeRef.current }),
    }).then((r) => (r.ok ? r.json() : null)).then((j) => j?.token ?? null).catch(() => null);
  }, [nextSeed]);

  function onDeath() {
    const sim = simRef.current!;
    setPhaseBoth("dying");
    deadAtRef.current = now();
    lastEndRef.current = now();
    sessionRunsRef.current++;
    recentTicksRef.current = [...recentTicksRef.current.slice(-4), sim.tick];
    const g = gsRef.current;
    const score = scoreOf(sim);
    const quick = recentTicksRef.current.slice(-3).filter((t) => t < QUICK).length;
    const d: Death = {
      score, seconds: sim.tick / TICK_HZ, killer: sim.killer, near: sim.stats.nearMisses, smashed: sim.stats.smashed,
      obit: pickObituary(sim.seed, sim.tick, flipsRef.current.length, sim.killer),
      narrator: narrator({
        score, seconds: sim.tick / TICK_HZ, pb: g?.pb ?? 0, flips: sim.stats.flips, near: sim.stats.nearMisses, smashed: sim.stats.smashed,
        rages: sim.stats.rages, quickDeaths: quick, runsThisSession: sessionRunsRef.current, sign: g?.player.sign ?? null, killer: sim.killer,
      }),
      result: null, pending: true, mode: modeRef.current, eased: easeRef.current === 1,
    };
    setTimeout(() => { if (phaseRef.current === "dying") setPhaseBoth("dead"); }, 420);
    setDeath(d);

    // Post-run extras: at most ONE promo per session, never during a run. Break nudge after 30 min.
    if (now() - sessionStartRef.current > BREAK_MS && !sessionStorage.getItem("orbit_break")) {
      sessionStorage.setItem("orbit_break", "1"); setExtra("break");
    } else if (sessionRunsRef.current >= 2 && !sessionStorage.getItem("orbit_promo")) {
      sessionStorage.setItem("orbit_promo", "1");
      const kind = g?.playedToday && sessionRunsRef.current % 2 === 0 ? "promo-daily" : "promo-check";
      setExtra(kind);
      track("orbit_promo_view", undefined, { promo: kind });
    }

    submitRun(sim, score, d);
  }

  async function submitRun(sim: SimState, score: number, d: Death) {
    const token = await Promise.race([tokenRef.current ?? Promise.resolve(null), new Promise<null>((r) => setTimeout(() => r(null), 2000))]);
    const g = gsRef.current;
    let result: RunResult;
    try {
      const res = await fetch("/api/orbit/run", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({
          seed: sim.seed, flips: flipsRef.current, ticks: sim.tick, claimedScore: score, ease: sim.ease, token,
          duelOf: modeRef.current === "duel" ? g?.duel?.runId : undefined,
        }),
      });
      result = await res.json();
    } catch {
      result = { ok: false, reason: "offline" };
    }
    setDeath((cur) => (cur && cur.score === d.score && cur.obit.id === d.obit.id ? { ...cur, result, pending: false, obit: result.obit ?? cur.obit } : cur));
    if (result.ok && g) {
      const ng: GameState = {
        ...g, pb: Math.max(g.pb, result.score ?? 0), streak: result.streak ?? g.streak, playedToday: true,
        missions: result.missions ?? g.missions, unlocks: [...g.unlocks, ...(result.newUnlocks ?? [])],
      };
      gsRef.current = ng; setGs(ng);
    }
  }

  // ---------- input ----------
  const tap = useCallback(() => {
    const ph = phaseRef.current;
    if (ph === "play") { if (pendingRef.current < 2) pendingRef.current++; return; }
    if (ph === "paused") { lastRef.current = 0; accRef.current = 0; setPhaseBoth("play"); return; }
    if (ph === "title") { startRun(); return; }
    if (ph === "dead" && now() - deadAtRef.current > 650) startRun();
  }, [startRun]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT")) return;
      if (e.code === "Space" || e.key === "Enter" || e.key === "ArrowLeft" || e.key === "ArrowRight") {
        if (e.key === "Enter" && t.tagName === "BUTTON") return;
        e.preventDefault();
        if (!e.repeat) tap();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [tap]);

  useEffect(() => { loopRef.current = { onDeath, drawHud }; });

  const chooseMode = (m: Mode) => { modeRef.current = m; setMode(m); };

  // ---------- render ----------
  return (
    <div ref={wrapRef} className="relative w-full flex-1 touch-none select-none overflow-hidden bg-paper" style={{ minHeight: "calc(100dvh - var(--header-h))" }}
      onPointerDown={(e) => { if (e.button === 0 || e.pointerType !== "mouse") tap(); }}>
      <canvas ref={canvasRef} className="absolute inset-0 block" aria-label="Last Orbit game. Tap or press space to flip direction." />

      {err && <div className="absolute inset-x-4 top-24 border border-ink bg-paper p-4 text-center"><p className="x-err">{err}</p></div>}

      {phase === "title" && gs && (
        <TitleScreen gs={gs} mode={mode} onMode={chooseMode} onMissionsChanged={loadState} />
      )}

      {phase === "paused" && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <div className="x-panel w-[min(320px,calc(100%-32px))]">
            <div className="x-panel__head"><span>Last Orbit</span><span>Paused</span></div>
            <div className="x-panel__body text-center">
              <p className="x-h2">Paused</p>
              <p className="x-micro">Tap to continue. Saturn is holding his breath.</p>
            </div>
          </div>
        </div>
      )}

      {phase === "dead" && death && gs && (
        <DeathScreen death={death} gs={gs} extra={extra} onAgain={startRun} onMode={chooseMode} mode={mode} onProfile={loadState} />
      )}
    </div>
  );
}

const stop = { onPointerDown: (e: React.PointerEvent) => e.stopPropagation() };

// ---------- title ----------
function TitleScreen({ gs, mode, onMode, onMissionsChanged }: { gs: GameState; mode: Mode; onMode: (m: Mode) => void; onMissionsChanged: () => void }) {
  const done = gs.missions.list.filter((m) => m.done).length;
  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col items-center px-4 pb-3 pt-3">
      <div className="w-full max-w-md">
        <table className="x-table bg-paper">
          <tbody>
            <tr><th scope="row">Streak</th><td className="num">{gs.streak} day{gs.streak === 1 ? "" : "s"}</td><th scope="row" className="!pl-4">Freezes</th><td className="num">{gs.player.freezes}</td><th scope="row" className="!pl-4">PB</th><td className="num">{gs.pb}</td></tr>
          </tbody>
        </table>
        {gs.duel && !gs.duel.mine && (
          <p className="x-micro mt-3 border border-ink bg-paper p-3 text-center" style={{ color: "var(--ink)" }}>
            <b>{gs.duel.name}{signName(gs.duel.sign) ? ` (${signName(gs.duel.sign)})` : ""}</b> scored <b>{gs.duel.score}</b> on this exact seed. Beat it before the duel expires.
          </p>
        )}
      </div>

      <div className="mt-4 text-center">
        <p className="x-eyebrow">FIG. 01 — Last Orbit · <b>free game</b></p>
        <h1 className="x-h1 x-h1--m mt-2">Tap. Don&apos;t die.</h1>
      </div>

      <div className="mt-auto w-full max-w-md space-y-2">
        <div {...stop} role="radiogroup" aria-label="Mode" className="pointer-events-auto grid grid-cols-2 border border-ink bg-paper">
          {(gs.duel && !gs.duel.mine ? (["duel", "daily"] as Mode[]) : (["daily", "practice"] as Mode[])).map((m) => (
            <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => onMode(m)}
              className={`x-label tap px-3 ${mode === m ? "bg-ink !text-paper" : "!text-ink"}`}>
              {m === "daily" ? "Daily Doomsday" : m === "duel" ? "Duel seed" : "Practice"}
            </button>
          ))}
        </div>
        <p className="x-notice bg-paper text-center">
          {mode === "daily" ? "Same doom for everyone today. Ranked. Resets 00:00 IST." : mode === "duel" ? "Same seed as your friend. 24-hour duel." : "Random seed. Not ranked. Go wild."}
        </p>
        <div {...stop} className="pointer-events-auto x-panel">
          <div className="x-panel__head"><span>Doom missions · {done}/3</span><a href="/orbit/codex" className="x-link !text-ink">Codex & locker →</a></div>
          <div className="px-4 py-2">
            <ul>
              {gs.missions.list.map((m) => (
                <li key={m.id} className="grid grid-cols-[20px_1fr_auto] items-center gap-2 border-b border-rule py-1.5 text-[13px] last:border-0">
                  <span className="x-mono text-[12px]" aria-hidden>{m.done ? "✓" : "□"}</span>
                  <span className={m.done ? "x-muted line-through" : ""}>{m.label}</span>
                  <span className="x-mono text-[11px] x-muted">{m.progress}/{m.target}</span>
                </li>
              ))}
            </ul>
            <CrateButton missions={gs.missions} onOpened={onMissionsChanged} />
          </div>
        </div>
        {gs.weather.length > 0 ? (
          <p className="x-notice bg-paper text-center"><b style={{ color: "var(--ink)" }}>{gs.weather[0].title}:</b> {gs.weather[0].effect} Cosmetic only, same for everyone.</p>
        ) : (
          <p className="x-notice bg-paper text-center">Clear cosmic weather. No excuses today.</p>
        )}
        <div className="flex items-center justify-between gap-2">
          <a {...stop} href="/orbit/boards" className="x-label pointer-events-auto tap inline-flex items-center !text-ink">Boards →</a>
          <span className="x-label !text-ink"><span className="x-dot" aria-hidden />Tap anywhere to start</span>
          <a {...stop} href="/daily" className="x-label pointer-events-auto tap inline-flex items-center !text-ink">Forecast →</a>
        </div>
      </div>
    </div>
  );
}

function CrateButton({ missions, onOpened }: { missions: Missions; onOpened: () => void }) {
  const [busy, setBusy] = useState(false);
  const [reward, setReward] = useState<string | null>(missions.claimed?.label ?? null);
  if (!missions.allDone) return <p className="x-micro mt-1.5">Finish all 3 for a free reward crate.</p>;
  if (reward) return <p className="x-micro mt-1.5" style={{ color: "var(--ink)" }}>Crate opened: {reward}</p>;
  return (
    <div className="mt-2">
      <Button variant="secondary" size="S" block loading={busy} loadingLabel="Opening"
        onClick={async () => {
          setBusy(true);
          const r = await fetch("/api/orbit/missions", { method: "POST" }).then((x) => x.json()).catch(() => null);
          setBusy(false);
          if (r?.reward) { setReward(r.reward.label); onOpened(); }
        }}>
        Open free reward crate
      </Button>
      <p className="x-micro mt-1 text-center">Odds: {CRATE_ODDS.map((o) => `${o.label} ${Math.round(o.p * 100)}%`).join(" · ")}. Free, never sold.</p>
    </div>
  );
}

// ---------- death ----------
function DeathScreen({ death, gs, extra, onAgain, mode, onMode, onProfile }: {
  death: Death; gs: GameState; extra: string | null; onAgain: () => void; mode: Mode; onMode: (m: Mode) => void; onProfile: () => Promise<unknown>;
}) {
  const r = death.result;
  const [shareMsg, setShareMsg] = useState<string | null>(null);
  const prevPb = r?.pb ?? gs.pb;
  const isPb = r?.ok ? (r.score ?? 0) > (r.pb ?? 0) && (r.pb ?? 0) > 0 : false;

  let soClose: string | null = null;
  if (r?.ok) {
    if (r.rank && r.rank.aboveScore != null && r.rank.aboveName) soClose = `#${r.rank.rank} today · ${r.rank.aboveScore - r.rank.best + 1} points to pass @${r.rank.aboveName}`;
    else if (r.rank) soClose = r.rank.rank === 1 ? "#1 today. The cosmos fears you." : `#${r.rank.rank} today`;
    if (!isPb && prevPb > 0 && (r.score ?? 0) < prevPb) {
      const gap = prevPb - (r.score ?? 0);
      soClose = (soClose ? soClose + " · " : "") + (gap <= 60 ? `SO close: ${gap} short of your PB` : `${gap} short of your PB`);
    }
  }

  async function share() {
    if (!r?.runId) return;
    const url = `${location.origin}/orbit/r/${r.runId}`;
    const text = `I survived ${death.seconds.toFixed(1)}s in Last Orbit and scored ${death.score}. "${death.obit.text}" Beat me:`;
    track("orbit_share", undefined, { runId: r.runId, mode: death.mode });
    try {
      const png = await fetch(`/api/orbit/card/${r.runId}`).then((x) => x.blob());
      const file = new File([png], "last-orbit.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text: `${text} ${url}` }); return; }
      if (navigator.share) { await navigator.share({ text, url }); return; }
    } catch (e) { if ((e as Error)?.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(`${text} ${url}`); setShareMsg("Link copied. Go cause some kalesh."); } catch { setShareMsg(url); }
  }

  async function duelLink() {
    if (!r?.runId) return;
    const url = `${location.origin}/orbit/duel/${r.runId}`;
    track("orbit_duel_create", undefined, { runId: r.runId });
    try {
      if (navigator.share) { await navigator.share({ text: `Beat my ${death.score} on the same seed in Last Orbit. 24 hours. Go.`, url }); return; }
    } catch (e) { if ((e as Error)?.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(url); setShareMsg("Duel link copied. 24 hours on the clock."); } catch { setShareMsg(url); }
  }

  const missionsDone = (r?.missions ?? gs.missions).list.filter((m) => m.done).length;
  return (
    <div {...stop} className="x-in absolute inset-0 overflow-y-auto px-4 pb-8 pt-5" style={{ "--d": "0ms", background: "color-mix(in srgb, var(--paper) 88%, transparent)" } as React.CSSProperties}>
      <div className="mx-auto max-w-md space-y-4">
        <section className="x-panel">
          <div className="x-panel__head"><span>Run report · RIP Saturn</span><span>{death.mode === "daily" ? "Daily" : death.mode === "duel" ? "Duel" : "Practice"}</span></div>
          <div className="x-panel__body">
            <div className="flex items-end justify-between gap-3">
              <p className="x-fig-num">{death.score}<small>pts</small></p>
              {isPb && <span className="x-label bg-signal px-2 py-1 !text-ink">New personal best</span>}
            </div>
            <table className="x-table">
              <tbody>
                <tr><th scope="row">Survived</th><td className="num">{death.seconds.toFixed(1)} s</td></tr>
                {death.near ? <tr><th scope="row">Close calls</th><td className="num">{death.near}</td></tr> : null}
                {death.smashed ? <tr><th scope="row">Smashed</th><td className="num">{death.smashed}</td></tr> : null}
                <tr><th scope="row">Streak</th><td className="num">{r?.streak ?? gs.streak} day{(r?.streak ?? gs.streak) === 1 ? "" : "s"}{r?.usedFreeze ? " · freeze used" : ""}</td></tr>
                <tr><th scope="row">Missions</th><td className="num">{missionsDone}/3</td></tr>
                {r?.coins ? <tr><th scope="row">Karma coins</th><td className="num">+{r.coins}</td></tr> : null}
              </tbody>
            </table>
            {soClose && <p className="x-label !text-ink">{soClose}</p>}
            {death.pending && <p className="x-micro">Verifying your run with the cosmos…</p>}
            {r && !r.ok && <p className="x-err">Run not saved ({r.reason === "offline" ? "you're offline" : r.reason?.replace(/_/g, " ")}).</p>}
            {r?.ok && !r.ranked && death.mode !== "practice" && (
              <p className="x-micro">{death.eased ? "Warm-up run: easier start, not ranked." : "Not ranked this time."}</p>
            )}
          </div>
        </section>

        <section className="x-panel">
          <div className="x-panel__head"><span style={death.obit.rarity === "legendary" ? { color: "var(--signal-ink)" } : undefined}>{death.obit.rarity} obituary</span>{r?.newObit ? <span>New in codex · {r.codexCount}/{r.codexTotal}</span> : <span>F-01</span>}</div>
          <div className="x-panel__body">
            <p className="x-h3">&ldquo;{death.obit.text}&rdquo;</p>
            <p className="x-micro">{death.narrator}</p>
          </div>
        </section>

        {r?.duel && (
          <p className="x-panel x-body p-3 text-center" style={r.duel.won ? { borderColor: "var(--verify)", color: "var(--verify)" } : undefined}>
            {r.duel.won ? `You beat ${r.duel.name}'s ${r.duel.theirScore}. Send them the receipts.` : `${r.duel.name} still leads with ${r.duel.theirScore}. ${r.duel.theirScore - death.score + 1} more points.`}
          </p>
        )}

        <Button variant="primary" size="L" block onClick={onAgain}>Again (tap / space)</Button>
        <div className="grid grid-cols-3 gap-2">
          <Button variant="secondary" size="S" block onClick={share} disabled={!r?.runId}>Share</Button>
          <Button variant="secondary" size="S" block onClick={duelLink} disabled={!r?.runId}>Duel</Button>
          <Button variant="secondary" size="S" block href="/orbit/boards">Boards</Button>
        </div>
        {shareMsg && <p className="x-micro text-center" style={{ color: "var(--ink)" }}>{shareMsg}</p>}

        {r?.ok && r.ranked && !r.named && <NamePrompt gs={gs} onSaved={onProfile} />}

        {r?.newUnlocks && r.newUnlocks.length > 0 && (
          <p className="x-panel x-body p-3">
            <b>Unlocked:</b> {r.newUnlocks.map((u) => UNLOCK_NAMES[u] ?? u).join(", ")}. <a href="/orbit/codex" className="x-link">Equip →</a>
          </p>
        )}

        <div className="flex justify-center">
          <Button variant="tertiary" size="S" onClick={() => onMode(mode === "practice" ? "daily" : "practice")}>Switch to {mode === "practice" ? "Daily" : "Practice"}</Button>
        </div>

        <nav className="bg-paper">
          {(r?.streak ?? gs.streak) >= 7 && (
            <Link href="/roast" onClick={() => track("orbit_promo_click", undefined, { promo: "streak7_roast" })} className="x-rowlink">
              <span className="x-label">P-01</span><span className="x-rowlink__t">7-day streak perk: a free Rashi Roast line is waiting for you</span><span className="x-rowlink__arr">→</span>
            </Link>
          )}
          {extra === "promo-check" && (
            <Link href="/#check" onClick={() => track("orbit_promo_click", undefined, { promo: "check" })} className="x-rowlink">
              <span className="x-label">P-02</span><span><span className="x-rowlink__t block">Is your situationship also doomed?</span><span className="x-micro">Real kundli maths, free peek, {tierPrice("match")} for the full report</span></span><span className="x-rowlink__arr">→</span>
            </Link>
          )}
          {extra === "promo-daily" && (
            <a href="/daily" onClick={() => track("orbit_promo_click", undefined, { promo: "daily" })} className="x-rowlink">
              <span className="x-label">P-03</span><span className="x-rowlink__t">Free daily forecast for your moon sign</span><span className="x-rowlink__arr">→</span>
            </a>
          )}
          {death.mode === "daily" && extra !== "promo-daily" && (
            <a href="/daily" className="x-rowlink"><span className="x-label">P-04</span><span className="x-rowlink__t">Read today&apos;s Daily Kalesh</span><span className="x-rowlink__arr">→</span></a>
          )}
        </nav>
        {extra === "break" && (
          <p className="x-panel x-body p-3 text-center">You&apos;ve been dodging doom for 30 minutes. Saturn suggests a chai break. The rocks will wait, promise.</p>
        )}
        <p className="x-notice text-center">For entertainment only. The planets do not control your reflexes.</p>
      </div>
    </div>
  );
}

function NamePrompt({ gs, onSaved }: { gs: GameState; onSaved: () => Promise<unknown> }) {
  const [name, setName] = useState("");
  const [sign, setSign] = useState<number | "">(gs.player.sign ?? "");
  const [msg, setMsg] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  if (done) return <p className="x-panel x-body p-3 text-center">You&apos;re on the board. Go defend your rank.</p>;
  return (
    <form className="x-panel" onSubmit={async (e) => {
      e.preventDefault();
      const r = await fetch("/api/orbit/profile", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, sign: sign === "" ? null : sign }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { setMsg(j.error ?? "Couldn't save."); return; }
      setDone(true); onSaved().catch(() => {});
    }}>
      <div className="x-panel__head"><span>Rank-worthy</span><span>Board name</span></div>
      <div className="x-panel__body !space-y-3">
        <p className="x-body">Put a name on the board?</p>
        <div className="flex gap-2">
          <input className="field" maxLength={16} placeholder="display name" value={name} onChange={(e) => setName(e.target.value)} aria-label="Display name" />
          <select className="field w-28" value={sign} onChange={(e) => setSign(e.target.value === "" ? "" : Number(e.target.value))} aria-label="Sun sign (optional)">
            <option value="">Sign?</option>
            {SIGNS.map(([n], i) => <option key={n} value={i}>{n}</option>)}
          </select>
        </div>
        <Button type="submit" variant="secondary" block>Save</Button>
        {msg && <p className="x-err">{msg}</p>}
        <p className="x-notice">Nickname only, no email. Sign is cosmetic (your Zodiac Wars team). You can hide from boards anytime in the Codex.</p>
      </div>
    </form>
  );
}
