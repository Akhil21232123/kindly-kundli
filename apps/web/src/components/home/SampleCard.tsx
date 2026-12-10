"use client";
/**
 * S3 sample card (PRD 01 §3.4): ShareCard 300 × 400 rotated −3°, tilts with device orientation (±6°, Android;
 * no iOS permission prompt), "Roast them again" ghost button rerolls from 12 lines (never the previous one).
 */
import { useEffect, useRef } from "react";
import { Button, ShareCard } from "@/components/ds";
import { ROASTS_PARTNER, SAMPLE_SIGNS } from "./data";
import { useReroll } from "./useReroll";

export function SampleCard() {
  const tilt = useRef<HTMLDivElement>(null);
  const { line, shown, flipping, reroll } = useReroll(ROASTS_PARTNER);

  useEffect(() => {
    const el = tilt.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const D = window.DeviceOrientationEvent as unknown as { requestPermission?: unknown } | undefined;
    if (!D || typeof D.requestPermission === "function") return; // iOS: never prompt
    let raf = 0, visible = false, b0: number | null = null;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0 });
    io.observe(el);
    const on = (e: DeviceOrientationEvent) => {
      if (!visible || e.gamma == null || e.beta == null) return;
      if (b0 == null) b0 = e.beta;
      const ry = Math.max(-6, Math.min(6, (e.gamma / 20) * 6));
      const rx = Math.max(-6, Math.min(6, (-(e.beta - b0) / 20) * 6));
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => { el.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`; });
    };
    window.addEventListener("deviceorientation", on);
    return () => { window.removeEventListener("deviceorientation", on); io.disconnect(); cancelAnimationFrame(raf); };
  }, []);

  return (
    <section className="hm-sample" aria-labelledby="sample-h">
      <h2 id="sample-h" className="hm-sample__h">This is what lands in your group chat</h2>
      <div className="hm-sample__stage">
        <div ref={tilt} className="hm-tilt">
          <div className={`hm-flip${flipping ? " is-flipping" : ""}`}>
            <ShareCard names={["Riya", "Arjun"]} signs={SAMPLE_SIGNS} score={{ text: "72/100" }} line={shown || " "} kicker="Partner check" tilt={-3} />
          </div>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">{line}</p>
      <div className="hm-sample__act">
        <Button variant="secondary" iconRight="refresh" onClick={reroll}>Roast them again</Button>
      </div>
      <p className="hm-caption">Yours gets your real score and your own roast.</p>
    </section>
  );
}
