"use client";
/**
 * Hero (PRD 01 S1 / PRD 02 D1, design v3 §8).
 * Mobile: FIG. 01 eyebrow with the live IST date/time → condensed H1 ("kundli" in --signal-ink) → subhead →
 *   mono spec table → primary CTA #hero-cta (natural zone, top ≈ Y560 at 390×844) → reassurance line.
 *   The live dial follows directly below (§ 01, <SkyFigure/>).
 * Desktop (≥ 1024): 12-col split. Cols 1–7: eyebrow, H1, subhead, secondary "See a sample report", spec table.
 *   Cols 8–12: the form panel #check-card (CheckFlow hero-card, its primary CTA is the one in view). A large faint
 *   ZodiacWheel with today's planets bleeds off the top-right behind the panel and rotates with scroll.
 * The H1 is the LCP element: nothing in the hero hides it, and the clock/dial start only after mount.
 */
import { Button, useIsDesktop } from "@/components/ds";
import { ZodiacWheel } from "@/components/instrument";
import { HERO_CTA, SPEC_ROWS, SUBHEAD_LINES } from "./data";
import { CheckSlot } from "./CheckSlot";
import { goToCheck, scrollToId } from "./nav";
import { useIstClock, useSky } from "./sky";
import { GridLines } from "./ui";

export function Hero({ count }: { count: number | null }) {
  const desktop = useIsDesktop();
  const clock = useIstClock();
  const sky = useSky();
  return (
    <section className="hm-hero" aria-labelledby="hero-h1">
      <GridLines />
      {desktop && (
        <div className="hm-hero__dial" aria-hidden="true">
          <ZodiacWheel bodies={sky?.bodies ?? null} size={1000} scrollRotate={-0.04} />
        </div>
      )}
      <div className="hm-wrap hm-hero__grid">
        <div className="hm-hero__copy">
          <p className="hm-eyebrow">
            <span>FIG. 01 — The sky right now</span>
            <span className="hm-eyebrow__clock" aria-live="off">{clock ?? "·· ··· ···· · ··:·· IST"}</span>
          </p>
          <h1 id="hero-h1" className="hm-h1">
            Kindly check your <span className="hm-accent">kundli</span> before you text back.
          </h1>
          <p className="hm-sub">{SUBHEAD_LINES.join(" ")}</p>

          <dl className="hm-spec" aria-label="How it works">
            {SPEC_ROWS.map((r) => (
              <div key={r.k} className="hm-spec__row"><dt>{r.k}</dt><dd>{r.v}</dd></div>
            ))}
            {count !== null && (
              <div className="hm-spec__row"><dt>Checked</dt><dd>{count.toLocaleString("en-IN")} kundlis this week</dd></div>
            )}
          </dl>

          <div className="hm-hero__cta">
            <Button id="hero-cta" block onClick={() => goToCheck({ hero: true })}>{HERO_CTA}</Button>
            <p className="hm-reassure">No login · No card · Result in 30 sec</p>
          </div>
          <div className="hm-hero__sec">
            <Button variant="secondary" iconRight="arrow-right" onClick={() => scrollToId("sample")}>See a sample report</Button>
          </div>
        </div>

        <div className="hm-hero__card">
          <div id="check-card" className="hm-checkcard">
            <CheckSlot variant="hero-card" />
          </div>
        </div>
      </div>
    </section>
  );
}
