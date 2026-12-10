"use client";
/**
 * D9 final CTA band (PRD 02 §3.10, PRD 03 §4.2): full-bleed. Left: "Still typing? Check first." 48/800 + one line.
 * Mascot (static pose, cols 6–7) waves once at 40% visible, gazing toward the CTA. Right: primary 64px
 * "Check our match — free" → hero form, first empty field. Meteors resume in this band.
 */
import { useEffect, useRef, useState } from "react";
import { Mascot } from "@/components/ds";
import { HERO_CTA } from "./data";
import { InlineCta } from "./InlineCta";

export function FinalCta() {
  const band = useRef<HTMLElement>(null);
  const [wave, setWave] = useState(false);
  useEffect(() => {
    const el = band.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.intersectionRatio >= 0.4) { setWave(true); io.disconnect(); } }, { threshold: [0, 0.4] });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <section ref={band} className="hm-final" aria-labelledby="final-h">
      <div className="hm-meteors hm-meteors--band" aria-hidden="true"><i /><i /><i /></div>
      <div className="hm-wrap hm-grid hm-final__grid">
        <div className="hm-final__copy">
          <h2 id="final-h" className="hm-final__h">Still typing? Check first.</h2>
          <p className="hm-lede">Thirty seconds, no login, no card. The message can wait.</p>
        </div>
        <div className={`hm-final__mascot${wave ? " is-waving" : ""}`}>
          <Mascot pose="wait" size={160} animated={false} decorative />
        </div>
        <div className="hm-final__cta">
          <InlineCta section="final" label={HERO_CTA} variant="primary" className="hm-btn-64" />
        </div>
      </div>
    </section>
  );
}
