"use client";
/**
 * Chill Shani (PRD 03 §5). Renders the static per-pose SVG first (no JS cost, no CLS), then — after LCP via
 * requestIdleCallback (timeout 2s) — swaps in the live runtime if this is the one animated instance on screen.
 *
 *   <Mascot pose="hero" size={176} gazeAt={ctaRef} />
 *   const m = useRef<MascotHandle>(null); m.current?.celebrate();
 */
import { lazy, Suspense, useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type Ref, type RefObject } from "react";
import { POSE_BY_NAME, POSE_LABEL, type PoseId, type PoseName } from "./mascot/meta";
import { prefersLowData, useReducedMotion } from "./hooks";

const MascotLive = lazy(() => import("./mascot/MascotLive"));

export type MascotPose = PoseId | PoseName;
export type MascotHandle = {
  /** Pose 8 + 24 meteor-confetti particles (1.6s). Reduced motion: a single 150ms mint ring. */
  celebrate: () => void;
};
export type MascotProps = {
  pose?: MascotPose;
  /** Rendered square size in px. Header 28/32 → use <MascotMark/>. */
  size?: number;
  /** The element the mascot looks at when idle (the primary CTA). */
  gazeAt?: RefObject<HTMLElement | null>;
  /** Default: true for size ≥ 96. Only one animated instance per page; the rest render static. */
  animated?: boolean;
  /** Form focus → pose 2 "listening". */
  isTyping?: boolean;
  /** Override the accessible label. */
  label?: string;
  /** Hide from assistive tech (when adjacent copy already says it). */
  decorative?: boolean;
  className?: string;
  style?: CSSProperties;
  ref?: Ref<MascotHandle>;
};

// one animated instance per page (PRD 03 §5.4)
let slotOwner: object | null = null;

const file = (p: PoseId) => `/mascot/pose-${String(p).padStart(2, "0")}.svg`;
const toId = (p: MascotPose): PoseId => (typeof p === "number" ? p : POSE_BY_NAME[p]);

export function Mascot({ pose = 1, size = 176, gazeAt, animated, isTyping, label, decorative, className, style, ref }: MascotProps) {
  const reduced = useReducedMotion();
  const [live, setLive] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const rootRef = useRef<HTMLSpanElement>(null);
  const fxRef = useRef<HTMLSpanElement>(null);
  const wantsLive = animated ?? size >= 96;

  const base = toId(pose);
  const effective: PoseId = celebrating ? 8 : isTyping ? 2 : base;

  useEffect(() => {
    if (!wantsLive || prefersLowData()) return;
    const token = {};
    if (slotOwner) return;
    slotOwner = token;
    const w = window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    let idle = 0, timer = 0;
    if (w.requestIdleCallback) idle = w.requestIdleCallback(() => setLive(true), { timeout: 2000 });
    else timer = window.setTimeout(() => setLive(true), 300);
    return () => {
      if (idle && w.cancelIdleCallback) w.cancelIdleCallback(idle);
      if (timer) clearTimeout(timer);
      if (slotOwner === token) slotOwner = null;
      setLive(false);
    };
  }, [wantsLive]);

  useImperativeHandle(ref, () => ({
    celebrate() {
      const root = rootRef.current, fx = fxRef.current;
      if (!root || !fx) return;
      const rm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setCelebrating(true);
      window.setTimeout(() => setCelebrating(false), 2400);
      if (rm) {
        root.animate([{ filter: "drop-shadow(0 0 0 transparent)" }, { filter: "drop-shadow(0 0 0 var(--trust-500)) drop-shadow(3px 3px 0 var(--trust-500))" }, { filter: "drop-shadow(0 0 0 transparent)" }], { duration: 150 });
        return;
      }
      confetti(fx, size);
    },
  }), [size]);

  const img = (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={file(effective)} alt="" width={size} height={size} draggable={false} decoding="async"
      fetchPriority={size >= 150 ? "high" : undefined} className="ds-mascot-img" />
  );
  return (
    <span ref={rootRef} className={`ds-mascot${className ? ` ${className}` : ""}`} style={{ width: size, height: size, ...style }}
      role={decorative ? undefined : "img"} aria-label={decorative ? undefined : (label ?? POSE_LABEL[effective])} aria-hidden={decorative || undefined}
      data-pose={effective}>
      {live ? (
        <Suspense fallback={img}>
          <MascotLive pose={effective} gazeAt={gazeAt} reducedMotion={reduced} onBudgetExceeded={() => setLive(false)} />
        </Suspense>
      ) : img}
      <span ref={fxRef} className="ds-mascot-fx" aria-hidden="true" />
    </span>
  );
}

const COLORS = ["var(--lime-400)", "var(--pink-500)", "var(--bone-50)", "var(--lime-300)"];
function confetti(layer: HTMLElement, size: number) {
  const n = 24, dur = 1600, reach = Math.max(140, size * 1.1), g = reach * 1.6;
  for (let i = 0; i < n; i++) {
    const p = document.createElement("i");
    const streak = i % 3 === 0;
    p.className = "ds-confetti";
    p.style.background = COLORS[i % COLORS.length];
    p.style.width = streak ? "4px" : `${6 + (i % 3) * 2}px`;
    p.style.height = streak ? "14px" : p.style.width;
    p.style.borderRadius = streak ? "4px" : i % 2 ? "50%" : "2px";
    layer.appendChild(p);
    const a = (-160 + (140 * i) / (n - 1) + (Math.random() * 14 - 7)) * (Math.PI / 180);
    const v = reach * (0.55 + Math.random() * 0.55);
    const vx = Math.cos(a) * v, vy = Math.sin(a) * v, spin = (Math.random() * 2 - 1) * 540;
    const frames: Keyframe[] = [];
    for (let k = 0; k <= 10; k++) {
      const t = k / 10;
      frames.push({
        transform: `translate(${(vx * t).toFixed(1)}px, ${(vy * t + 0.5 * g * t * t).toFixed(1)}px) rotate(${(spin * t).toFixed(0)}deg)`,
        opacity: t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3,
      });
    }
    p.animate(frames, { duration: dur, easing: "cubic-bezier(0.22, 1, 0.36, 1)", delay: Math.random() * 60 }).onfinish = () => p.remove();
  }
}

/** Header mark (28 mobile / 32 desktop): head + halo only, static SVG, transparent (PRD 03 §5.2). */
export function MascotMark({ size = 28, className }: { size?: number; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/mascot/mark.svg" alt="" width={size} height={size} className={className} draggable={false} />;
}

export default Mascot;
