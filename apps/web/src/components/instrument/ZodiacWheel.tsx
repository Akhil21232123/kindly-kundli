"use client";
/**
 * Sidereal zodiac dial (design v3 §7.1). Real data only: pass planet longitudes (sidereal, Lahiri).
 * Mount: rules draw in (stroke-dashoffset), tick sectors fade in clockwise, then planets travel from 0° Mesha to
 * their positions. Hover/focus a planet for a leader-line readout. Optional scroll rotation. Reduced motion: final state.
 */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { RASHI, GRAHA_NAME, degInSign, rashiOf, polar, lanes, easeOut, prefersReducedMotion, type Body } from "./astro";
import "./instrument.css";

type Props = {
  bodies: Body[] | null;
  /** visual size in px (the SVG is square) */
  size?: number;
  /** degrees of rotation per px scrolled (negative = counter-clockwise); 0 = off */
  scrollRotate?: number;
  /** highlight a sign sector (e.g. the user's moon sign) */
  markSign?: number | null;
  caption?: string;
  className?: string;
  /** play the intro animation (default true) */
  animate?: boolean;
};

const R_OUT = 480, R_SIGN_IN = 424, R_NAK_IN = 384, R_PLANET = 330, LANE = 40;

export function ZodiacWheel({ bodies, size = 520, scrollRotate = 0, markSign = null, caption, className, animate = true }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const root = useRef<SVGSVGElement>(null);
  const dial = useRef<SVGGElement>(null);
  const [drawn, setDrawn] = useState(!animate);
  const [t, setT] = useState(animate ? 0 : 1);
  const [hover, setHover] = useState<string | null>(null);

  // ---------- static geometry ----------
  const ticks = useMemo(() => {
    const out: { d: string; sector: number }[] = [];
    for (let deg = 0; deg < 360; deg++) {
      const len = deg % 30 === 0 ? R_OUT - R_SIGN_IN : deg % 5 === 0 ? 16 : 8;
      const [x1, y1] = polar(deg, R_OUT), [x2, y2] = polar(deg, R_OUT - len);
      out.push({ d: `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`, sector: Math.floor(deg / 30) });
    }
    return out;
  }, []);
  const nak = useMemo(() => Array.from({ length: 27 }, (_, i) => {
    const deg = (i * 360) / 27;
    const [x1, y1] = polar(deg, R_SIGN_IN), [x2, y2] = polar(deg, R_NAK_IN);
    const [lx, ly] = polar(deg + 180 / 27, (R_SIGN_IN + R_NAK_IN) / 2);
    return { d: `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`, lx, ly, n: String(i + 1).padStart(2, "0") };
  }), []);
  const signs = useMemo(() => RASHI.map((name, i) => {
    const mid = i * 30 + 15;
    const [x, y] = polar(mid, (R_OUT + R_SIGN_IN) / 2 + 2);
    // keep text upright-ish: rotate tangentially, flip on the lower half
    let rot = -(180 + mid) + 90;
    rot = ((rot % 360) + 360) % 360;
    if (rot > 90 && rot < 270) rot -= 180;
    return { name, x, y, rot, i };
  }), []);
  const sectorPath = (i: number) => {
    const a = i * 30, b = a + 30;
    const [x1, y1] = polar(a, R_OUT), [x2, y2] = polar(b, R_OUT), [x3, y3] = polar(b, R_SIGN_IN), [x4, y4] = polar(a, R_SIGN_IN);
    return `M${x1} ${y1}A${R_OUT} ${R_OUT} 0 0 0 ${x2} ${y2}L${x3} ${y3}A${R_SIGN_IN} ${R_SIGN_IN} 0 0 1 ${x4} ${y4}Z`;
  };

  // ---------- intro ----------
  useEffect(() => {
    if (!animate || prefersReducedMotion()) { setDrawn(true); setT(1); return; }
    const id1 = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(id1);
  }, [animate]);
  useEffect(() => {
    if (!bodies || !drawn || t >= 1) return;
    if (prefersReducedMotion()) { setT(1); return; }
    let raf = 0; const start = performance.now() + 700; // after the rules draw
    const tick = (now: number) => {
      const p = Math.max(0, Math.min(1, (now - start) / 1500));
      setT(p);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bodies, drawn]);

  // ---------- scroll rotation ----------
  useEffect(() => {
    if (!scrollRotate || prefersReducedMotion()) return;
    let raf = 0, visible = true;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0 });
    if (root.current) io.observe(root.current);
    const on = () => {
      if (raf || !visible) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const deg = Math.max(-30, Math.min(30, window.scrollY * scrollRotate));
        dial.current?.setAttribute("transform", `rotate(${deg.toFixed(2)})`);
      });
    };
    window.addEventListener("scroll", on, { passive: true });
    return () => { window.removeEventListener("scroll", on); io.disconnect(); if (raf) cancelAnimationFrame(raf); };
  }, [scrollRotate]);

  const lane = useMemo(() => lanes(bodies ?? []), [bodies]);
  const sel = bodies?.find((b) => b.id === hover) ?? null;

  return (
    <figure className={`iw ${drawn ? "is-drawn" : ""} ${className ?? ""}`} style={{ width: size, maxWidth: "100%" }}>
      <svg ref={root} viewBox="-500 -500 1000 1000" className="iw-svg" role="img"
        aria-label={bodies ? `Sidereal zodiac with ${bodies.map((b) => `${GRAHA_NAME[b.id]} in ${rashiOf(b.lon)} ${degInSign(b.lon)}`).join(", ")}` : "Sidereal zodiac dial"}>
        <defs>
          <clipPath id={`${uid}-in`}><circle r={R_NAK_IN} /></clipPath>
        </defs>
        <g ref={dial}>
          {markSign != null && <path d={sectorPath(markSign)} className="iw-mark" />}
          <circle r={R_OUT} className="iw-rule iw-draw" pathLength={1} />
          <circle r={R_SIGN_IN} className="iw-rule iw-draw" pathLength={1} style={{ animationDelay: "120ms" }} />
          <circle r={R_NAK_IN} className="iw-rule iw-draw" pathLength={1} style={{ animationDelay: "240ms" }} />
          <circle r={R_PLANET - LANE * 2 - 24} className="iw-hair iw-draw" pathLength={1} style={{ animationDelay: "360ms" }} />
          {Array.from({ length: 12 }, (_, s) => (
            <g key={s} className="iw-sector" style={{ transitionDelay: `${200 + s * 40}ms` }}>
              {ticks.filter((k) => k.sector === s).map((k, i) => <path key={i} d={k.d} className={i === 0 ? "iw-rule" : "iw-tick"} />)}
            </g>
          ))}
          {nak.map((n, i) => (
            <g key={i} className="iw-sector" style={{ transitionDelay: `${500 + i * 12}ms` }}>
              <path d={n.d} className="iw-hair" />
              <text x={n.lx} y={n.ly} className="iw-nak" textAnchor="middle" dominantBaseline="central">{n.n}</text>
            </g>
          ))}
          {signs.map((s) => (
            <text key={s.name} x={s.x} y={s.y} className={`iw-sign iw-sector${markSign === s.i ? " is-mark" : ""}`}
              style={{ transitionDelay: `${300 + s.i * 40}ms` }}
              transform={`rotate(${s.rot} ${s.x} ${s.y})`} textAnchor="middle" dominantBaseline="central">{s.name}</text>
          ))}
          {/* crosshair */}
          <g clipPath={`url(#${uid}-in)`} className="iw-sector" style={{ transitionDelay: "700ms" }}>
            <path d={`M${-R_NAK_IN} 0H${R_NAK_IN}M0 ${-R_NAK_IN}V${R_NAK_IN}`} className="iw-hair" />
          </g>
          {/* planets */}
          {bodies?.map((b, i) => {
            const k = easeOut(Math.max(0, Math.min(1, t * 1.25 - i * 0.04)));
            const lon = b.lon * k;
            const r = R_PLANET - (lane.get(b.id) ?? 0) * LANE;
            const [x, y] = polar(lon, r);
            const [tx, ty] = polar(lon, R_NAK_IN - 4);
            const on = hover === b.id;
            return (
              <g key={b.id} className={`iw-body${on ? " is-on" : ""}`} style={{ opacity: k > 0.01 ? 1 : 0 }}
                tabIndex={0} role="button" aria-label={`${GRAHA_NAME[b.id]} ${rashiOf(b.lon)} ${degInSign(b.lon)}${b.retrograde ? " retrograde" : ""}`}
                onMouseEnter={() => setHover(b.id)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(b.id)} onBlur={() => setHover(null)}>
                <path d={`M${tx} ${ty}L${x} ${y}`} className="iw-leader" />
                <circle cx={x} cy={y} r={on ? 22 : 18} className={b.id === "SU" || b.id === "MO" ? "iw-planet is-lum" : "iw-planet"} />
                <text x={x} y={y + 1} className="iw-pid" textAnchor="middle" dominantBaseline="central">{b.id}</text>
              </g>
            );
          })}
          <circle r={5} className="iw-center" />
        </g>
        {sel && (() => {
          const [x, y] = polar(sel.lon, R_PLANET - (lane.get(sel.id) ?? 0) * LANE);
          const right = x < 0;
          return (
            <g className="iw-readout" pointerEvents="none">
              <path d={`M${x} ${y}L${right ? 40 : -40} ${y}`} className="iw-leader is-on" />
              <rect x={right ? 40 : -330} y={y - 26} width={290} height={52} className="iw-tag" />
              <text x={right ? 56 : -314} y={y + 1} className="iw-tagtext" dominantBaseline="central">
                {sel.id} {degInSign(sel.lon)} {rashiOf(sel.lon)}{sel.retrograde ? " · R" : ""}
              </text>
            </g>
          );
        })()}
      </svg>
      {caption && <figcaption className="iw-cap">{caption}</figcaption>}
    </figure>
  );
}

/** Mono readout table for a set of bodies (pairs with the wheel). */
export function SkyTable({ bodies, className }: { bodies: Body[] | null; className?: string }) {
  return (
    <table className={`iw-table ${className ?? ""}`}>
      <thead><tr><th>Graha</th><th>Rashi</th><th className="num">Deg</th><th className="num">Mo</th></tr></thead>
      <tbody>
        {(bodies ?? Array.from({ length: 9 }, (_, i) => ({ id: ["SU", "MO", "MA", "ME", "JU", "VE", "SA", "RA", "KE"][i], lon: NaN }))).map((b) => (
          <tr key={b.id}>
            <td>{b.id} <span className="iw-muted">{GRAHA_NAME[b.id]}</span></td>
            <td>{Number.isNaN(b.lon) ? "—" : rashiOf(b.lon)}</td>
            <td className="num">{Number.isNaN(b.lon) ? "—" : degInSign(b.lon)}</td>
            <td className="num">{"retrograde" in b && b.retrograde ? "R" : ""}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
