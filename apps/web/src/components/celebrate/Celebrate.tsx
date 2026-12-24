"use client";
/**
 * After a purchase opens (owner, 24 Dec): the sky rewinds (stars stream back into one point, the way the home page
 * rewinds to your birth night), a soft gold bloom, then a motif made for that reading draws itself:
 *   kundli: the North Indian chart draws and the twelve houses light · match: two constellations meet and join ·
 *   year: twelve month-stars light round the year · numerology: the Lo Shu square fills 1 to 9 ·
 *   ask: a comet lands on one bright star · decide: a road of milestone stars lights up.
 * Mounted once in the layout; anything calls celebrate("year") etc. It sits above the page while the page refreshes
 * underneath, closes by itself (or on a tap / Esc), and keeps to a fade when the person prefers reduced motion.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import "./celebrate.css";

export type CelebrateKind = "kundli" | "match" | "year" | "numerology" | "ask" | "decide" | "gift";
const EVENT = "aa:celebrate";

export function celebrate(kind: CelebrateKind) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: kind }));
}

const COPY: Record<CelebrateKind, { t: string; s: string }> = {
  kundli: { t: "Your kundli is open", s: "Yogas, Mangal Dosh, your dasha timeline and navamsa." },
  match: { t: "Your match is open", s: "The full report, for both of you." },
  year: { t: "Your year ahead is open", s: "All nine life areas and all twelve months." },
  numerology: { t: "Your numbers are open", s: "Lo Shu grid, pinnacles and remedies." },
  ask: { t: "Your answer is ready", s: "Read straight from your chart." },
  decide: { t: "Your Big Decisions report is open", s: "The next 24 months, section by section." },
  gift: { t: "Your gift is ready", s: "Their year ahead is open. Send them the link." },
};

export function CelebrateHost() {
  const [kind, setKind] = useState<CelebrateKind | null>(null);
  const [leaving, setLeaving] = useState(false);
  const timer = useRef<number | null>(null);

  const close = useCallback(() => {
    setLeaving(true);
    window.setTimeout(() => { setKind(null); setLeaving(false); }, 380);
  }, []);

  useEffect(() => {
    const on = (e: Event) => {
      const k = (e as CustomEvent<CelebrateKind>).detail;
      if (!k || !(k in COPY)) return;
      if (timer.current) clearTimeout(timer.current);
      setLeaving(false); setKind(k);
      try { navigator.vibrate?.([18, 60, 28]); } catch { /* not on this phone */ }
      const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      timer.current = window.setTimeout(close, reduce ? 2400 : 4200);
    };
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, [close]);

  useEffect(() => {
    if (!kind) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape" || e.key === "Enter") close(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [kind, close]);

  if (!kind) return null;
  const c = COPY[kind];
  return (
    <div className={`cel${leaving ? " cel--out" : ""}`} data-kind={kind} role="dialog" aria-modal="true" aria-labelledby="cel-t" onClick={close}>
      <Rewind />
      <div className="cel-bloom" aria-hidden="true" />
      <div className="cel-stage">
        <div className="cel-motif" aria-hidden="true"><Motif kind={kind} /></div>
        <p className="cel-cap">Unlocked</p>
        <h2 id="cel-t" className="cel-t">{c.t}</h2>
        <p className="cel-s">{c.s}</p>
        <button type="button" className="cel-go" autoFocus onClick={close}>Read it</button>
      </div>
    </div>
  );
}

/** Stars streaming back into one point: the sky rewinding. Canvas, ~1.1 s, then it fades under the motif. */
function Rewind() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth, h = window.innerHeight;
    cv.width = w * dpr; cv.height = h * dpr; ctx.scale(dpr, dpr);
    const cx = w / 2, cy = h * 0.4, far = Math.hypot(w, h) * 0.62;
    const n = w < 600 ? 170 : 260;
    const stars = Array.from({ length: n }, () => {
      const a = Math.random() * Math.PI * 2;
      return { a, r: far * (0.25 + Math.random() * 0.85), s: 0.6 + Math.random() * 1.6, warm: Math.random() < 0.22, d: Math.random() * 0.25 };
    });
    const T = 1150;
    let raf = 0;
    const t0 = performance.now();
    const ease = (x: number) => x * x * x; // slow start, rushing in at the end
    const frame = (now: number) => {
      const t = Math.min(1, (now - t0) / T);
      ctx.clearRect(0, 0, w, h);
      ctx.lineCap = "round";
      for (const st of stars) {
        const p = Math.min(1, Math.max(0, (t - st.d) / (1 - st.d)));
        const k = ease(p), k2 = ease(Math.max(0, p - 0.08));
        const r = st.r * (1 - k), rt = st.r * (1 - k2); // head and tail
        const x = cx + Math.cos(st.a) * r, y = cy + Math.sin(st.a) * r;
        const xt = cx + Math.cos(st.a) * rt, yt = cy + Math.sin(st.a) * rt;
        const alpha = 0.35 + 0.65 * Math.min(1, p * 1.6);
        ctx.strokeStyle = st.warm ? `rgba(244,210,122,${alpha})` : `rgba(237,233,225,${alpha})`;
        ctx.lineWidth = st.s;
        ctx.beginPath(); ctx.moveTo(xt, yt); ctx.lineTo(x, y); ctx.stroke();
      }
      if (t < 1) raf = requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, w, h);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} className="cel-rewind" aria-hidden="true" />;
}

const G = "#F4D27A";

function Motif({ kind }: { kind: CelebrateKind }) {
  switch (kind) {
    case "kundli": {
      // North Indian chart: square, both diagonals, the inner diamond; twelve house dots light in order
      const houses: [number, number][] = [[120, 70], [70, 40], [40, 70], [70, 120], [40, 170], [70, 200], [120, 170], [170, 200], [200, 170], [170, 120], [200, 70], [170, 40]];
      return (
        <svg viewBox="0 0 240 240" className="m-kundli">
          <rect x="20" y="20" width="200" height="200" className="m-line" style={{ ["--len" as string]: 800 }} />
          <path d="M20 20 L220 220 M220 20 L20 220" className="m-line m-d1" style={{ ["--len" as string]: 570 }} />
          <path d="M120 20 L220 120 L120 220 L20 120 Z" className="m-line m-d2" style={{ ["--len" as string]: 570 }} />
          {houses.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4.5" fill={G} className="m-pop" style={{ ["--i" as string]: i, animationDelay: `${1.25 + i * 0.07}s` }} />)}
        </svg>
      );
    }
    case "match": {
      const left: [number, number][] = [[30, 90], [55, 70], [62, 105], [40, 130], [78, 128]];
      const right: [number, number][] = [[210, 150], [185, 170], [178, 135], [200, 110], [162, 112]];
      const link = (pts: [number, number][]) => "M" + pts.map((p) => p.join(" ")).join(" L");
      return (
        <svg viewBox="0 0 240 240" className="m-match">
          <g className="m-left"><path d={link(left)} className="m-thin" />{left.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === 2 ? 5 : 3.4} fill="#EDE9E1" />)}</g>
          <g className="m-right"><path d={link(right)} className="m-thin" />{right.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === 2 ? 5 : 3.4} fill="#EDE9E1" />)}</g>
          <path d="M96 128 L144 112" className="m-line m-join" style={{ ["--len" as string]: 52 }} />
          <circle cx="120" cy="120" r="46" className="m-ring" />
        </svg>
      );
    }
    case "year":
    case "gift": {
      const dots = Array.from({ length: 12 }, (_, i) => { const a = -Math.PI / 2 + (i / 12) * Math.PI * 2; return [120 + Math.cos(a) * 86, 120 + Math.sin(a) * 86]; });
      return (
        <svg viewBox="0 0 240 240" className="m-year">
          <circle cx="120" cy="120" r="86" className="m-line m-orbit" style={{ ["--len" as string]: 541 }} />
          {dots.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5.5" fill={G} className="m-pop" style={{ animationDelay: `${1.2 + i * 0.09}s` }} />)}
          <circle cx="120" cy="120" r="20" fill={G} className="m-sun" />
          <circle cx="120" cy="120" r="30" className="m-ring m-ring--sun" />
        </svg>
      );
    }
    case "numerology": {
      const sq = [[4, 9, 2], [3, 5, 7], [8, 1, 6]];
      return (
        <svg viewBox="0 0 240 240" className="m-num">
          <path d="M45 45 H195 V195 H45 Z M95 45 V195 M145 45 V195 M45 95 H195 M45 145 H195" className="m-line" style={{ ["--len" as string]: 1200 }} />
          {sq.flatMap((row, r) => row.map((n, c) => (
            <text key={n} x={70 + c * 50} y={78 + r * 50} textAnchor="middle" className="m-digit" style={{ animationDelay: `${1.15 + (n - 1) * 0.11}s` }}>{n}</text>
          )))}
        </svg>
      );
    }
    case "ask":
      return (
        <svg viewBox="0 0 240 240" className="m-ask">
          <path d="M18 30 Q80 70 120 120" className="m-comet" />
          <g className="m-star">
            <path d="M120 84 L128 112 L156 120 L128 128 L120 156 L112 128 L84 120 L112 112 Z" fill={G} />
            <circle cx="120" cy="120" r="44" className="m-ring" />
          </g>
        </svg>
      );
    case "decide": {
      const path = "M30 210 C 90 200, 40 140, 110 130 S 150 60, 210 34";
      const stops: [number, number][] = [[30, 210], [66, 190], [80, 152], [110, 130], [140, 112], [155, 80], [180, 52], [210, 34]];
      return (
        <svg viewBox="0 0 240 240" className="m-decide">
          <path d={path} className="m-line" style={{ ["--len" as string]: 360 }} />
          {stops.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === stops.length - 1 ? 7 : 4.2} fill={G} className="m-pop" style={{ animationDelay: `${1.2 + i * 0.12}s` }} />)}
        </svg>
      );
    }
  }
}
