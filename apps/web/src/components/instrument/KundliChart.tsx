"use client";
/**
 * North-Indian diamond chart (design v3 §7.2). Whole-sign houses from a lagna (or the Moon sign when the birth time
 * is unknown: a Chandra chart, labelled as such). Lines draw themselves, house sign numbers appear, then planet
 * labels drop into their houses. Reduced motion: final state.
 */
import { useEffect, useState } from "react";
import { RASHI, prefersReducedMotion } from "./astro";
import "./instrument.css";

export type KundliPlanet = { id: string; signIndex: number; retrograde?: boolean };
type Props = {
  /** sign index (0 = Mesha) of house 1 */
  lagnaSign: number;
  planets: KundliPlanet[];
  /** "LAGNA" (birth time known) or "CHANDRA" (Moon sign as house 1) */
  basis?: "LAGNA" | "CHANDRA";
  title?: string;
  size?: number;
  className?: string;
};

// 400 × 400 square: label anchors for houses 1–12 (North-Indian layout, house 1 top centre, counter-clockwise).
const ANCHOR: [number, number][] = [
  [200, 100], [100, 42], [42, 100], [100, 200], [42, 300], [100, 358],
  [200, 300], [300, 358], [358, 300], [300, 200], [358, 100], [300, 42],
];
// where the sign number sits (near the inner corner of each house)
const NUM: [number, number][] = [
  [200, 172], [100, 84], [84, 100], [172, 200], [84, 300], [100, 316],
  [200, 228], [300, 316], [316, 300], [228, 200], [316, 100], [300, 84],
];

export function KundliChart({ lagnaSign, planets, basis = "LAGNA", title, size = 360, className }: Props) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (prefersReducedMotion()) { setOn(true); return; }
    const id = requestAnimationFrame(() => setOn(true));
    return () => cancelAnimationFrame(id);
  }, []);
  const byHouse: KundliPlanet[][] = Array.from({ length: 12 }, () => []);
  for (const p of planets) byHouse[(((p.signIndex - lagnaSign) % 12) + 12) % 12].push(p);

  return (
    <figure className={`kc ${on ? "is-drawn" : ""} ${className ?? ""}`} style={{ width: size, maxWidth: "100%" }}>
      <svg viewBox="-8 -8 416 416" role="img"
        aria-label={`${basis === "LAGNA" ? "Birth chart" : "Moon chart"}, house 1 in ${RASHI[lagnaSign]}: ${byHouse.map((ps, h) => ps.length ? `house ${h + 1} ${ps.map((p) => p.id).join(" ")}` : "").filter(Boolean).join(", ")}`}>
        <rect x={0} y={0} width={400} height={400} className="kc-line kc-draw" pathLength={1} />
        <path d="M0 0L400 400" className="kc-line kc-draw" pathLength={1} style={{ animationDelay: "160ms" }} />
        <path d="M400 0L0 400" className="kc-line kc-draw" pathLength={1} style={{ animationDelay: "240ms" }} />
        <path d="M200 0L400 200L200 400L0 200Z" className="kc-line kc-draw" pathLength={1} style={{ animationDelay: "320ms" }} />
        {NUM.map(([x, y], h) => (
          <text key={h} x={x} y={y} className="kc-num kc-fade" style={{ transitionDelay: `${700 + h * 30}ms` }}
            textAnchor="middle" dominantBaseline="central">{((lagnaSign + h) % 12) + 1}</text>
        ))}
        {byHouse.map((ps, h) => ps.map((p, i) => {
          const [x, y] = ANCHOR[h];
          const cols = ps.length > 2 ? 2 : ps.length;
          const dx = cols === 1 ? 0 : (i % 2 === 0 ? -18 : 18);
          const dy = (Math.floor(i / 2) - (Math.ceil(ps.length / 2) - 1) / 2) * 22;
          return (
            <text key={p.id} x={x + dx} y={y + dy} className={`kc-p kc-drop${p.id === "AS" ? " is-asc" : ""}`}
              style={{ transitionDelay: `${1100 + (h * 3 + i) * 45}ms` }} textAnchor="middle" dominantBaseline="central">
              {p.id}{p.retrograde ? "ᴿ" : ""}
            </text>
          );
        }))}
        {basis === "LAGNA" && <text x={200} y={128} className="kc-asc kc-fade" style={{ transitionDelay: "900ms" }} textAnchor="middle">ASC</text>}
      </svg>
      <figcaption className="kc-cap">
        <span>{title ?? (basis === "LAGNA" ? "RASHI CHART · WHOLE SIGN" : "CHANDRA CHART · MOON AS H1")}</span>
        <span>H1 {RASHI[lagnaSign]}</span>
      </figcaption>
    </figure>
  );
}
