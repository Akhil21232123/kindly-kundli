"use client";
/**
 * § 01 The sky right now (design v3 §7.1, §8). Real data only: today's sidereal longitudes from /api/sky.
 * The ZodiacWheel mounts when the figure comes near the viewport (its box is reserved 1:1, so no shift), then the
 * rules draw in and the nine grahas travel from 0° Mesha to their positions. Scroll rotates the dial (−0.04°/px).
 * Readout: the mono SkyTable on desktop, a 3 × 3 grid on mobile. The Moon's sign is marked on the dial.
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { GRAHA_NAME, ZodiacWheel, SkyTable, degInSign, rashiOf, type Body } from "@/components/instrument";
import { istStamp, useSky } from "./sky";
import { Rise } from "./ui";

const IDS = ["SU", "MO", "MA", "ME", "JU", "VE", "SA", "RA", "KE"];

export function SkyFigure() {
  const sky = useSky();
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: "0px 0px -15% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const bodies = sky?.bodies ?? null;
  const moon = bodies?.find((b) => b.id === "MO");
  const markSign = moon ? Math.floor((((moon.lon % 360) + 360) % 360) / 30) : null;
  const stamp = sky?.at ? istStamp(new Date(sky.at)) : null;

  return (
    <div className="hm-sky">
      <Rise i={0} as="figure" className="hm-sky__fig">
        <div ref={box} className="hm-sky__dial">
          {near && <ZodiacWheel bodies={bodies} size={720} scrollRotate={-0.04} markSign={markSign} />}
        </div>
        <figcaption className="hm-cap">
          <span>FIG. 01 — Ecliptic · Lahiri</span>
          <span>{stamp ?? "Loading positions"}</span>
        </figcaption>
      </Rise>
      <div className="hm-sky__side">
        <Rise i={1}>
          <h2 id="sky-h" className="hm-h2">Nine grahas, placed to the arc-minute.</h2>
          <p className="hm-lede">
            Live from the Swiss Ephemeris engine your check runs on.
            {moon ? <> The Moon is in {cap(rashiOf(moon.lon))} today, marked on the dial.</> : null}
            <span className="ds-only-desktop"> Hover a planet for its exact position.</span>
          </p>
        </Rise>
        <Rise i={2} className="ds-only-desktop">
          <p className="hm-tabcap"><span>TAB. 01 — Graha positions</span><span>Mo = motion</span></p>
          <SkyTable bodies={bodies} className="hm-skytable" />
        </Rise>
        <Rise i={2} className="ds-only-mobile">
          <ul className="hm-skygrid" aria-label="Graha positions today">
            {IDS.map((id) => {
              const b: Body | undefined = bodies?.find((x) => x.id === id);
              return (
                <li key={id}>
                  <span className="hm-skygrid__id">{id}</span>
                  <span className="hm-skygrid__v">{b ? <>{short(rashiOf(b.lon))} {degInSign(b.lon)}{b.retrograde ? <span className="hm-r"> R</span> : null}</> : "—"}</span>
                  <span className="sr-only">{GRAHA_NAME[id]}</span>
                </li>
              );
            })}
          </ul>
        </Rise>
        <Rise i={3}>
          <p className="hm-foot">
            <span>Source: Swiss Ephemeris · Lahiri ayanamsa · Mean node</span>
            <Link href="/how-we-calculate" className="hm-link">How we calculate <span aria-hidden="true">→</span></Link>
          </p>
        </Rise>
      </div>
    </div>
  );
}

const cap = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();
const short = (s: string) => s.slice(0, 4);
