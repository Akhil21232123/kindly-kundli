"use client";
/**
 * The landing's rashi chakra: a gold line-art astrolabe behind the hero copy. On load it draws itself (degree ring,
 * 27 nakshatras, 12 rashis in Devanagari + English, the North Indian kundli at its heart), then turns slowly while the
 * nine grahas travel the zodiac band at their own speeds (Chandra fastest, Shani slowest, Rahu and Ketu backwards and
 * always opposite each other). Scrolling away turns it back and lifts it (CSS scroll timeline).
 * Decorative only (aria-hidden): the positions are an animation, not tonight's chart. All motion is transform /
 * opacity on composited layers; it pauses off screen; reduced motion gets the finished drawing, still.
 */
import { useEffect, useRef } from "react";

const RASHI: [string, string][] = [
  ["मेष", "Mesha"], ["वृषभ", "Vrishabha"], ["मिथुन", "Mithuna"], ["कर्क", "Karka"], ["सिंह", "Simha"], ["कन्या", "Kanya"],
  ["तुला", "Tula"], ["वृश्चिक", "Vrishchika"], ["धनु", "Dhanu"], ["मकर", "Makara"], ["कुंभ", "Kumbha"], ["मीन", "Meena"],
];
/** [glyph, colour, seconds per lap, start angle]. Rahu/Ketu ride together (one node pair). */
const GRAHA: [string, string, number, number][] = [
  ["चं", "#EDE9E1", 46, 20], ["बु", "#9FD3B4", 80, 140], ["शु", "#F3C9B8", 100, 205], ["सू", "#F6B75B", 130, 250],
  ["मं", "#E0714E", 170, 320], ["गु", "#F1D58C", 320, 80], ["श", "#B7A9D6", 520, 175],
];
const C = 300;
const R2 = (v: number) => Math.round(v * 100) / 100;
const P = (r: number, deg: number) => [R2(C + r * Math.cos((deg * Math.PI) / 180)), R2(C + r * Math.sin((deg * Math.PI) / 180))] as const;

export function HeroChakra({ live = true }: { live?: boolean }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const n = el.current;
    if (!n) return;
    const nav = navigator as Navigator & { deviceMemory?: number };
    if ((nav.deviceMemory ?? 8) <= 2 || (nav.hardwareConcurrency ?? 8) <= 4) n.dataset.lite = "";
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) delete n.dataset.off; else n.dataset.off = ""; });
    io.observe(n);
    return () => io.disconnect();
  }, []);

  const ticks = Array.from({ length: 72 }, (_, i) => {
    const a = i * 5, long = i % 6 === 0, [x1, y1] = P(long ? 270 : 276, a), [x2, y2] = P(284, a);
    return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className={long ? "hc-tick hc-tick--l" : "hc-tick"} />;
  });
  const naks = Array.from({ length: 27 }, (_, i) => {
    const a = -90 + (i * 360) / 27, [x1, y1] = P(244, a), [x2, y2] = P(262, a), [dx, dy] = P(253, a + 360 / 54);
    return <g key={i}><line x1={x1} y1={y1} x2={x2} y2={y2} className="hc-div" /><circle cx={dx} cy={dy} r={1.6} className="hc-nak" /></g>;
  });
  const rashis = RASHI.map(([deva, en], i) => {
    const a0 = -90 + i * 30, mid = a0 + 15, [x1, y1] = P(196, a0), [x2, y2] = P(244, a0), [tx, ty] = P(226, mid), [ex, ey] = P(205, mid);
    return (
      <g key={en} className="hc-rashi" style={{ ["--i" as string]: i }}>
        <line x1={x1} y1={y1} x2={x2} y2={y2} className="hc-div" />
        <text x={tx} y={ty} transform={`rotate(${mid + 90} ${tx} ${ty})`} textAnchor="middle" dominantBaseline="middle" className="hc-deva" lang="hi">{deva}</text>
        <text x={ex} y={ey} transform={`rotate(${mid + 90} ${ex} ${ey})`} textAnchor="middle" dominantBaseline="middle" className="hc-en">{en}</text>
      </g>
    );
  });
  const k = 118; // kundli half-side
  return (
    <div ref={el} className="hc" data-live={live || undefined} aria-hidden="true">
      <div className="hc-haze" />
      <div className="hc-turn">
        <div className="hc-spin">
          <svg viewBox="0 0 600 600" className="hc-svg">
            <circle cx={C} cy={C} r={290} pathLength={1} className="hc-ring hc-ring--o" />
            <circle cx={C} cy={C} r={284} pathLength={1} className="hc-ring" />
            <g className="hc-ticks">{ticks}</g>
            <circle cx={C} cy={C} r={262} pathLength={1} className="hc-ring" />
            <circle cx={C} cy={C} r={244} pathLength={1} className="hc-ring" />
            <g className="hc-naks">{naks}</g>
            <circle cx={C} cy={C} r={196} pathLength={1} className="hc-ring" />
            {rashis}
            <circle cx={C} cy={C} r={170} pathLength={1} className="hc-ring hc-ring--dot" />
          </svg>
        </div>
        {/* the kundli stays upright while the zodiac turns round it */}
        <svg viewBox="0 0 600 600" className="hc-svg hc-fixed">
          <g className="hc-kundli">
            <path d={`M${C - k} ${C - k}H${C + k}V${C + k}H${C - k}Z`} pathLength={1} />
            <path d={`M${C - k} ${C - k}L${C + k} ${C + k}M${C + k} ${C - k}L${C - k} ${C + k}`} pathLength={1} />
            <path d={`M${C} ${C - k}L${C + k} ${C}L${C} ${C + k}L${C - k} ${C}Z`} pathLength={1} />
          </g>
        </svg>
        {GRAHA.map(([g, c, T, a0]) => (
          <div key={g} className="hc-orbit" style={{ ["--T" as string]: `${T}s`, ["--a0" as string]: `${a0}deg`, ["--c" as string]: c }}>
            <span className="hc-g"><i /><b lang="hi">{g}</b></span>
          </div>
        ))}
        <div className="hc-orbit hc-orbit--nodes" style={{ ["--T" as string]: "420s", ["--a0" as string]: "100deg" }}>
          <span className="hc-g" style={{ ["--c" as string]: "#8E9BBF" }}><i /><b lang="hi">रा</b></span>
          <span className="hc-g hc-g--ketu" style={{ ["--c" as string]: "#A48C78" }}><i /><b lang="hi">के</b></span>
        </div>
      </div>
    </div>
  );
}
