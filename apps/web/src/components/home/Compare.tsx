"use client";
/**
 * § 04 Compare & price (PRD 02 §3.6 / AC-22/23, PRD 01 §3.6, design v3 §8) as a ruled table.
 * Stepper 1 / 2 (default) / 3 people → the price lands on a split-flap board, with the tier name (and the per-person
 * price at 3). The table's header row (split-flap prices) sticks under the site header on desktop; the column of the
 * chosen tier is highlighted. Mobile shows Feature · Free · the chosen tier. "Most picked" only when
 * MOST_PICKED_VERIFIED. compare_table_view fires once at ≥ 50% visible for 1s; pricing_stepper_change on change.
 * CTA "Start with a free check": primary on desktop (the only one in view), secondary on mobile (sticky bar is primary).
 */
import { useEffect, useRef, useState } from "react";
import { Button, Odometer, Segmented, useIsDesktop } from "@/components/ds";
import { SplitFlap } from "@/components/instrument";
import { track } from "@/lib/analytics";
import { MOST_PICKED_VERIFIED, TIERS, tierPrice } from "@/lib/pricing";
import { COMPARE_COLS, COMPARE_ROWS, PEOPLE_TIER, SQUAD_PER_PERSON } from "./data";
import { goToCheck } from "./nav";
import { Rise } from "./ui";

type People = "1" | "2" | "3";

export function Compare() {
  const [people, setPeople] = useState<People>("2");
  const table = useRef<HTMLTableElement>(null);
  const tier = PEOPLE_TIER[people];
  const desktop = useIsDesktop();

  useEffect(() => {
    const el = table.current;
    if (!el) return;
    let t1 = 0, viewed = false;
    const io = new IntersectionObserver(([e]) => {
      const half = e.intersectionRatio >= 0.5 || e.intersectionRect.height >= window.innerHeight * 0.5;
      if (half && !viewed && !t1) t1 = window.setTimeout(() => { viewed = true; track("compare_table_view"); }, 1000);
      else if (!half) { clearTimeout(t1); t1 = 0; }
    }, { threshold: [0, 0.25, 0.5, 0.75, 1] });
    io.observe(el);
    return () => { io.disconnect(); clearTimeout(t1); };
  }, []);

  function change(p: People) {
    setPeople(p);
    track("pricing_stepper_change", { people: Number(p) });
  }

  return (
    <div className="hm-price">
      <Rise i={0} className="hm-price__head">
        <h2 id="pricing-h" className="hm-h2">Free first. Pay only for the full story.</h2>
        <p className="hm-lede">The free check always comes first. You only pay after you&apos;ve seen your result.</p>
      </Rise>

      <Rise i={1} className="hm-stepper">
        <div className="hm-stepper__q">
          <p className="hm-label" id="people-l">How many people are we checking?</p>
          <Segmented<People> size="lg" label="Number of people" value={people} onChange={change} className="hm-stepper__seg"
            options={[{ value: "1", label: "1 person" }, { value: "2", label: "2 people" }, { value: "3", label: "3 people" }]} />
        </div>
        <div className="hm-stepper__out" aria-live="polite">
          <Odometer value={tierPrice(tier)} className="hm-stepper__price" />
          <p className="hm-stepper__tier">
            <b>{TIERS[tier].name}</b>
            <span>{tier === "squad" ? SQUAD_PER_PERSON : TIERS[tier].people}</span>
          </p>
        </div>
        {/* desktop: the only primary in view (PRD 02 §4.3); mobile: secondary, the flow's sticky bar is the primary (PRD 01 §3.6) */}
        <div className="hm-stepper__cta" data-primary-cta={desktop ? "" : undefined}>
          <Button block variant={desktop ? "primary" : "secondary"} iconRight="arrow-right" onClick={() => goToCheck({ section: "pricing" })}>Start with a free check</Button>
        </div>
      </Rise>

      <Rise i={2}>
        <table ref={table} className="hm-table hm-ptab" aria-label="What each option includes">
          <thead>
            <tr>
              <th scope="col" className="hm-ptab__lab"><span className="hm-muted">Includes</span></th>
              {COMPARE_COLS.map((c) => (
                <th key={c.id} scope="col" data-col={c.id} className={c.id === tier ? "is-sel" : undefined}>
                  <span className="hm-ptab__name">{c.name}</span>
                  <span className="hm-ptab__price">{c.id === "free" ? "FREE" : <SplitFlap value={c.price} onView flips={6} />}</span>
                  {c.id === "match" && MOST_PICKED_VERIFIED && <span className="ds-pill">Most picked</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {COMPARE_ROWS.map((r) => (
              <tr key={r.label}>
                <th scope="row" className="hm-ptab__lab">{r.label}</th>
                {r.cells.map((c, i) => {
                  const col = COMPARE_COLS[i].id;
                  return (
                    <td key={col} data-col={col} className={col === tier ? "is-sel" : undefined}>
                      {c === true ? <><span aria-hidden="true" className="hm-yes">■</span><span className="sr-only">Included</span></>
                        : c === false ? <><span aria-hidden="true" className="hm-no">—</span><span className="sr-only">Not included</span></>
                        : c}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Rise>
    </div>
  );
}
