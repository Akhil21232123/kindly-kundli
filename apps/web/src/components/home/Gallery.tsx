"use client";
/**
 * D4 sample cards gallery (PRD 02 §3.5, PRD 03 §4.2): heading + ≤ 30 words + ghost "Make ours" (cols 1–5);
 * three 280 × 380 cards fanned −8° / 0° / +8°, overlapping 80px (cols 6–12). Fan opens from a stack at 30%
 * visible (600ms --ease-spring, 80ms stagger). Hover: lift 16px, straighten, come to front, tilt ±8° with the
 * cursor. Click (or Enter/Space): reroll that card's roast line (240ms flip). Reduced motion: static fan.
 */
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Button, ShareCard } from "@/components/ds";
import { ROASTS_EX, ROASTS_PARTNER, ROASTS_SQUAD, SAMPLE_SIGNS } from "./data";
import { goToCheck } from "./nav";
import { useReroll } from "./useReroll";

const CARDS = [
  { id: "ex", names: ["Riya", "Dev"], signs: "Karka moon × Makara moon", score: "31/100", kicker: "Ex check", pool: ROASTS_EX, rot: -8 },
  { id: "partner", names: ["Riya", "Arjun"], signs: SAMPLE_SIGNS, score: "72/100", kicker: "Partner check", pool: ROASTS_PARTNER, rot: 0 },
  { id: "squad", names: ["Riya", "Arjun", "Kabir"], signs: "The Glue: Riya", score: "64/100", kicker: "Squad check", pool: ROASTS_SQUAD, rot: 8 },
] as const;

export function Gallery() {
  const fan = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const el = fan.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.intersectionRatio >= 0.3) { setOpen(true); io.disconnect(); } }, { threshold: [0, 0.3] });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <section id="samples" className="hm-sec hm-gallery" aria-labelledby="gallery-h">
      <div className="hm-wrap hm-grid">
        <div className="hm-gallery__copy" data-reveal="">
          <h2 id="gallery-h" className="hm-h2">This is what lands in your group chat.</h2>
          <p className="hm-lede">Real names (or Person A × Person B), real signs, a real score and a roast you didn&apos;t write. Tap a card to roast them again.</p>
          <Button variant="secondary" iconRight="arrow-right" onClick={() => goToCheck({ section: "samples" })}>Make ours</Button>
        </div>
        <div ref={fan} className={`hm-fan${open ? " is-open" : ""}`}>
          {CARDS.map((c, i) => <FanCard key={c.id} card={c} index={i} />)}
        </div>
      </div>
    </section>
  );
}

function FanCard({ card, index }: { card: (typeof CARDS)[number]; index: number }) {
  const { line, shown, flipping, reroll } = useReroll(card.pool);
  const tilt = useRef<HTMLDivElement>(null);
  function move(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    if (tilt.current) tilt.current.style.transform = `rotateX(${(-y * 16).toFixed(2)}deg) rotateY(${(x * 16).toFixed(2)}deg)`;
  }
  function leave() { if (tilt.current) tilt.current.style.transform = ""; }
  return (
    <div className="hm-fan__card" style={{ ["--rot" as string]: `${card.rot}deg`, ["--i" as string]: index }}
      onPointerMove={move} onPointerLeave={leave}>
      <div
        role="button" tabIndex={0} aria-label={`${card.kicker} sample: ${card.names.join(" and ")}, ${card.score}. ${line} Activate to roast again.`}
        className="hm-fan__btn" onClick={reroll}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); reroll(); } }}>
        <div ref={tilt} className="hm-fan__tilt">
          <div className={`hm-flip${flipping ? " is-flipping" : ""}`}>
            <ShareCard names={[...card.names]} signs={card.signs} score={{ text: card.score }} kicker={card.kicker} line={shown || " "} />
          </div>
        </div>
      </div>
    </div>
  );
}
