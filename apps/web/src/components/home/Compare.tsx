"use client";
/**
 * D5 compare & price (PRD 02 §3.6, AC-22/23; PRD 03 §4.3). Stepper 1 / 2 (default) / 3 people → price odometer
 * (mono 56px, 300ms) + tier name (+ per-person at 3). Comparison table: Full Match column raised 8px and enclosed
 * with a 2px --trust-500 border; "Most picked" only when MOST_PICKED_VERIFIED. Header row sticks below the site
 * header. compare_table_view fires once at ≥ 50% visible for 1s. The guarantee seal pulses once after the table
 * is ≥ 50% visible for 3s (PRD 02 §4.6). Primary CTA "Start with a free check" (the only gradient in view).
 */
import { useEffect, useRef, useState } from "react";
import { Button, Icon, Odometer, Segmented } from "@/components/ds";
import { track } from "@/lib/analytics";
import { MOST_PICKED_VERIFIED, REFUND_POLICY_ENABLED, TIERS, tierPrice } from "@/lib/pricing";
import { COMPARE_COLS, COMPARE_ROWS, PEOPLE_TIER, SQUAD_PER_PERSON } from "./data";
import { goToCheck } from "./nav";
import { Seal } from "./Seal";

type People = "1" | "2" | "3";

export function Compare() {
  const [people, setPeople] = useState<People>("2");
  const [pulse, setPulse] = useState(false);
  const table = useRef<HTMLDivElement>(null);
  const tier = PEOPLE_TIER[people];

  useEffect(() => {
    const el = table.current;
    if (!el) return;
    let t1 = 0, t3 = 0, viewed = false, pulsed = false;
    const io = new IntersectionObserver(([e]) => {
      const half = e.intersectionRatio >= 0.5 || e.intersectionRect.height >= window.innerHeight * 0.5;
      if (half) {
        if (!viewed && !t1) t1 = window.setTimeout(() => { viewed = true; track("compare_table_view"); }, 1000);
        if (!pulsed && !t3) t3 = window.setTimeout(() => { pulsed = true; setPulse(true); }, 3000);
      } else {
        clearTimeout(t1); clearTimeout(t3); t1 = 0; t3 = 0;
      }
    }, { threshold: [0, 0.25, 0.5, 0.75, 1] });
    io.observe(el);
    return () => { io.disconnect(); clearTimeout(t1); clearTimeout(t3); };
  }, []);

  function change(p: People) {
    setPeople(p);
    track("pricing_stepper_change", { people: Number(p) });
  }

  return (
    <div className="hm-compare">
      <div className="hm-stepper" data-reveal="">
        <div className="hm-stepper__q">
          <h2 id="pricing-h" className="hm-h2">How many people are we checking?</h2>
          <Segmented<People> size="lg" label="Number of people" value={people} onChange={change} className="hm-stepper__seg"
            options={[{ value: "1", label: "1 person" }, { value: "2", label: "2 people" }, { value: "3", label: "3 people" }]} />
        </div>
        <div className="hm-stepper__out" aria-live="polite">
          <div className="hm-stepper__price">
            <Odometer value={tierPrice(tier)} className="hm-price" />
            {REFUND_POLICY_ENABLED && <Seal pulse={pulse} />}
          </div>
          <p className="hm-stepper__tier">
            <b>{TIERS[tier].name}</b>
            <span>{tier === "squad" ? SQUAD_PER_PERSON : TIERS[tier].people}</span>
          </p>
          <div data-primary-cta="">
            <Button onClick={() => goToCheck({ section: "pricing" })}>Start with a free check</Button>
          </div>
          <p className="hm-note">The free check always comes first. You only pay after you&apos;ve seen your result.</p>
        </div>
      </div>

      <div ref={table} className="hm-table" role="table" aria-label="What each option includes" data-reveal="">
        <div className="hm-table__head" role="rowgroup">
          <div className="hm-table__row" role="row">
            <span role="columnheader" className="hm-table__lab"><span className="sr-only">Feature</span></span>
            {COMPARE_COLS.map((c) => (
              <span key={c.id} role="columnheader" className={`hm-table__col${c.id === "match" ? " is-hl" : ""}${c.id === tier ? " is-sel" : ""}`}>
                {c.id === "match" && MOST_PICKED_VERIFIED && <span className="ds-pill hm-pill--trust">Most picked</span>}
                <span className="hm-table__name">{c.name}</span>
                <span className="hm-table__price">{c.price}</span>
              </span>
            ))}
          </div>
        </div>
        <div role="rowgroup" className="hm-table__body">
          {COMPARE_ROWS.map((r, ri) => (
            <div key={r.label} className={`hm-table__row${ri === COMPARE_ROWS.length - 1 ? " is-last" : ""}`} role="row">
              <span role="rowheader" className="hm-table__lab">{r.label}</span>
              {r.cells.map((c, i) => {
                const col = COMPARE_COLS[i].id;
                return (
                  <span key={col} role="cell" className={`hm-table__cell${col === "match" ? " is-hl" : ""}${col === tier ? " is-sel" : ""}`}>
                    {c === true ? <><Icon name="check" size={20} className="hm-tick" /><span className="sr-only">Included</span></>
                      : c === false ? <><span aria-hidden="true" className="hm-dash">—</span><span className="sr-only">Not included</span></>
                      : <span className={col === "match" && c.startsWith("Exact") ? "hm-strong" : undefined}>{c}</span>}
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
