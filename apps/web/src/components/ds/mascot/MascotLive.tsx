"use client";
/**
 * Live "Chill Shani" runtime (stands in for the Rive state machine of PRD 03 §5.4).
 * Inputs: pose (1–12), gazeAt (the CTA), isTyping → pose 2, celebrate (signal) → pose 8, reducedMotion.
 * Gaze: desktop pointermove (rAF), 3s idle → back to the CTA over ~600ms; Android deviceorientation (±20°);
 * iOS/touch: last touch point for 2s then back to the CTA; reduced motion: fixed toward the CTA.
 * Idle: blink 2.8–6s (60/40/80ms, 15% double), breathing 4s, halo shine 40s, steam 2.4s, meteor 6–10s,
 * sip 12–18s. Paused when < 10% visible or the tab is hidden. Falls back to static if frames blow the budget.
 */
import { createElement, useEffect, useId, useMemo, useRef, type CSSProperties, type ReactElement, type RefObject } from "react";
import { buildMascot, lidT, POSES, PUPIL_TRAVEL, VARS, type El } from "./geometry";
import type { PoseId } from "./meta";

type Props = {
  pose: PoseId;
  gazeAt?: RefObject<HTMLElement | null>;
  reducedMotion: boolean;
  onBudgetExceeded?: () => void;
};

const camel = (k: string) => k.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
const PAINT = new Set(["fill", "stroke", "stop-color"]);

function toReact(n: El, key: number | string): ReactElement {
  const props: Record<string, unknown> = { key };
  const style: Record<string, string> = {};
  for (const [k, v] of Object.entries(n.a ?? {})) {
    if (v === undefined) continue;
    if (PAINT.has(k) && typeof v === "string" && v.startsWith("var(")) { style[camel(k)] = v; continue; }
    if (k === "class") props.className = v;
    else if (k.startsWith("data-") || k.startsWith("aria-") || k === "xmlns") props[k] = v;
    else props[camel(k)] = v;
  }
  for (const [k, v] of Object.entries(n.s ?? {})) style[camel(k)] = v;
  if (Object.keys(style).length) props.style = style as CSSProperties;
  return createElement(n.t, props, ...(n.c ?? []).map((c, i) => toReact(c, i)));
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a = -1, b = 1) => Math.max(a, Math.min(b, v));

export default function MascotLive({ pose, gazeAt, reducedMotion, onBudgetExceeded }: Props) {
  const rid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const svgRef = useRef<SVGSVGElement>(null);
  const poseRef = useRef(pose);
  const tree = useMemo(() => buildMascot(pose, { live: true, pal: VARS, id: `ms${rid}` }), [pose, rid]);
  // the root <svg> attributes come from the tree; render its children inside our own svg element
  const children = useMemo(() => (tree.c ?? []).map((c, i) => toReact(c, i)), [tree]);

  // ---------- runtime ----------
  const rt = useRef({
    gx: 0, gy: 0, tx: 0, ty: 0, tau: 80, raf: 0, last: 0, running: false, visible: true, active: true,
    pointerAt: 0, px: 0, py: 0, touchAt: 0, orient: null as null | { gx: number; gy: number; at: number },
    beta0: null as number | null, poseAt: 0, blinkT: 0, sipT: 0, meteorT: 0, slow: 0, frames: 0, winStart: 0, badWindows: 0,
  });

  useEffect(() => {
    poseRef.current = pose;
    rt.current.poseAt = performance.now();
    kick();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pose]);

  const q = (sel: string) => svgRef.current?.querySelector<SVGGElement>(`[data-part="${sel}"]`) ?? null;

  function gazeTarget(now: number): [number, number, number] {
    const r = rt.current;
    const cfg = POSES[poseRef.current];
    if (cfg.look === "fixed") return [cfg.gaze[0], cfg.gaze[1], 120];
    const userLook: [number, number, number] = [0, 0.08, 120];
    if (cfg.look === "user" && !(poseRef.current === 9 && now - r.poseAt > 1200 && gazeAt?.current)) return userLook;
    const svg = svgRef.current;
    if (!svg) return [cfg.gaze[0], cfg.gaze[1], 80];
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height * 0.5;
    const toPoint = (x: number, y: number): [number, number] => {
      const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1;
      const m = Math.min(1, d / Math.max(120, rect.width * 0.6));
      return [(dx / d) * m, (dy / d) * m];
    };
    if (!reducedMotion && poseRef.current !== 9) {
      if (now - r.touchAt < 2000) { const [a, b] = toPoint(r.px, r.py); return [a, b, 80]; }
      if (now - r.pointerAt < 3000) { const [a, b] = toPoint(r.px, r.py); return [a, b, 80]; }
      if (r.orient && now - r.orient.at < 1000) return [r.orient.gx, r.orient.gy, 80];
    }
    const el = gazeAt?.current;
    if (el) {
      const b = el.getBoundingClientRect();
      if (b.width || b.height) { const [a, c] = toPoint(b.left + b.width / 2, b.top + b.height / 2); return [a, c, 200]; }
    }
    return [cfg.gaze[0], cfg.gaze[1], 200];
  }

  function frame(now: number) {
    const r = rt.current;
    r.raf = 0;
    if (!r.active) { r.running = false; return; }
    const dt = Math.min(64, now - (r.last || now));
    r.last = now;
    // CPU budget: if most frames in two consecutive 1s windows run long, fall back to static
    if (!r.winStart) r.winStart = now;
    r.frames++; if (dt > 34) r.slow++;
    if (now - r.winStart > 1000) {
      if (r.frames > 10 && r.slow / r.frames > 0.6) r.badWindows++; else r.badWindows = 0;
      r.frames = 0; r.slow = 0; r.winStart = now;
      if (r.badWindows >= 2) { onBudgetExceeded?.(); return; }
    }
    const [tx, ty, tau] = gazeTarget(now);
    const k = 1 - Math.exp(-dt / tau);
    r.gx += (tx - r.gx) * k; r.gy += (ty - r.gy) * k;
    const t = `translate(${(r.gx * PUPIL_TRAVEL).toFixed(2)} ${(r.gy * PUPIL_TRAVEL).toFixed(2)})`;
    q("pupil_l")?.setAttribute("transform", t);
    q("pupil_r")?.setAttribute("transform", t);
    const moving = Math.abs(tx - r.gx) + Math.abs(ty - r.gy) > 0.004;
    const inputLive = now - r.pointerAt < 3600 || now - r.touchAt < 2600 || (r.orient && now - r.orient.at < 1000);
    if (moving || inputLive) {
      r.raf = requestAnimationFrame(frame);
    } else r.running = false;
  }
  function kick() {
    const r = rt.current;
    if (!r.active || r.raf) return;
    r.running = true; r.last = performance.now();
    r.raf = requestAnimationFrame(frame);
  }

  // blink / sip / meteor schedulers
  function blink(double = false) {
    const cfg = POSES[poseRef.current];
    if (cfg.eyes !== "open") return;
    for (const side of [-1, 1] as const) {
      const el = q(side < 0 ? "lid_l" : "lid_r");
      if (!el) continue;
      const base = lidT(side, cfg.lids, cfg.lidTilt).css, shut = lidT(side, 1, cfg.lidTilt).css;
      el.animate([{ transform: base }, { transform: shut, offset: 60 / 180 }, { transform: shut, offset: 100 / 180 }, { transform: base }],
        { duration: 180, easing: "ease-in-out" });
    }
    if (double) setTimeout(() => blink(false), 300);
  }
  function sip() {
    const cfg = POSES[poseRef.current];
    if (!cfg.cupHeld || reducedMotion) return;
    const lift = [{ transform: "translate(0px, 0px)" }, { transform: "translate(0px, -16px)", offset: 0.25 }, { transform: "translate(0px, -16px)", offset: 0.75 }, { transform: "translate(0px, 0px)" }];
    const opt = { duration: 1200, easing: "cubic-bezier(0.65, 0, 0.35, 1)" };
    q("cup_wrap")?.animate(lift, opt);
    q("hands")?.animate(lift, opt);
    if (cfg.eyes === "open") {
      for (const side of [-1, 1] as const) {
        const el = q(side < 0 ? "lid_l" : "lid_r");
        const base = lidT(side, cfg.lids, cfg.lidTilt).css, rest = lidT(side, 0.78, cfg.lidTilt).css;
        el?.animate([{ transform: base }, { transform: rest, offset: 0.3 }, { transform: rest, offset: 0.75 }, { transform: base }], opt);
      }
    }
  }
  function meteor() {
    const el = q(`meteor_${1 + Math.floor(Math.random() * 4)}`);
    el?.animate([
      { transform: "translate(150px, -112px)", opacity: 0 },
      { opacity: 1, offset: 0.15 },
      { opacity: 1, offset: 0.55 },
      { transform: "translate(-150px, 112px)", opacity: 0 },
    ], { duration: 900 + 400, easing: "linear" });
  }

  useEffect(() => {
    const r = rt.current;
    const svg = svgRef.current!;
    const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
    const timers: number[] = [];
    let alive = true;
    const schedule = (fn: () => void, min: number, max: number) => {
      const loop = () => {
        const id = window.setTimeout(() => { if (!alive) return; if (r.active) fn(); loop(); }, rand(min, max));
        timers.push(id);
      };
      loop();
    };
    if (reducedMotion) schedule(() => blink(false), 6000, 6000);
    else {
      schedule(() => blink(Math.random() < 0.15), 2800, 6000);
      schedule(sip, 12000, 18000);
      schedule(meteor, 6000, 10000);
    }

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType === "mouse" || e.pointerType === "pen") { r.pointerAt = performance.now(); r.px = e.clientX; r.py = e.clientY; kick(); }
    };
    const onTouch = (e: TouchEvent) => {
      const t = e.touches[0]; if (!t) return;
      r.touchAt = performance.now(); r.px = t.clientX; r.py = t.clientY; kick();
    };
    const onOrient = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      if (r.beta0 == null) r.beta0 = e.beta;
      r.orient = { gx: clamp(e.gamma / 20), gy: clamp((e.beta - r.beta0) / 20), at: performance.now() };
      kick();
    };
    const onScroll = () => kick();
    if (!reducedMotion) {
      if (fine) window.addEventListener("pointermove", onPointer, { passive: true });
      window.addEventListener("touchstart", onTouch, { passive: true });
      window.addEventListener("touchmove", onTouch, { passive: true });
      // Android: orientation without a permission prompt. iOS (requestPermission) is skipped: no prompts (PRD 03 §5.4).
      const DOE = (window as unknown as { DeviceOrientationEvent?: { requestPermission?: unknown } }).DeviceOrientationEvent;
      if (!fine && DOE && typeof DOE.requestPermission !== "function") window.addEventListener("deviceorientation", onOrient);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    const setActive = () => {
      const on = r.visible && document.visibilityState === "visible";
      r.active = on;
      svg.classList.toggle("ms-paused", !on);
      if (on) kick();
    };
    const io = new IntersectionObserver((es) => { for (const e of es) r.visible = e.intersectionRatio >= 0.1; setActive(); }, { threshold: [0, 0.1, 0.2] });
    io.observe(svg);
    document.addEventListener("visibilitychange", setActive);
    kick();

    return () => {
      alive = false;
      timers.forEach(clearTimeout);
      io.disconnect();
      document.removeEventListener("visibilitychange", setActive);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("touchstart", onTouch);
      window.removeEventListener("touchmove", onTouch);
      window.removeEventListener("deviceorientation", onOrient);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (r.raf) cancelAnimationFrame(r.raf);
      r.raf = 0;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion]);

  return (
    <svg ref={svgRef} viewBox="-256 -256 512 512" className={`ms-svg ms-live${reducedMotion ? " ms-rm" : ""}`} aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}
