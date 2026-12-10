"use client";
/**
 * S2 proof strip (PRD 01 §3.3, AC-9/10): one --surface-1 band. Live counter only at ≥ 1,000 (else not rendered,
 * no space reserved). Three maths badges, 260 × 112, in a horizontal snap carousel (12px gap, 20px peek) with a
 * 3-dot indicator. Tap → bottom sheet (≤ 70svh) with a ≤ 60-word explainer and a "How we calculate" link.
 */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BottomSheet, Icon } from "@/components/ds";
import { Counter } from "./Counter";
import { MATHS } from "./data";

export function ProofStrip({ count }: { count: number | null }) {
  const [open, setOpen] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const track = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const items = Array.from(el.children) as HTMLElement[];
    const io = new IntersectionObserver((es) => {
      for (const e of es) if (e.isIntersecting && e.intersectionRatio > 0.6) setActive(items.indexOf(e.target as HTMLElement));
    }, { root: el, threshold: [0.6, 0.9] });
    items.forEach((i) => io.observe(i));
    return () => io.disconnect();
  }, []);
  const current = MATHS.find((m) => m.id === open);
  return (
    <section className="hm-proof" aria-label="How the maths works">
      {count !== null && (
        <p className="hm-proof__count"><Counter value={count} /> <span>kundlis checked this week</span></p>
      )}
      <ul ref={track} className="hm-badges">
        {MATHS.map((m) => (
          <li key={m.id}>
            <button type="button" className="hm-badge" onClick={() => setOpen(m.id)} aria-haspopup="dialog">
              <span className="hm-badge__icon"><Icon name={m.icon} size={22} /></span>
              <span className="hm-badge__txt"><b>{m.title}</b> — {m.badge}</span>
              <Icon name="info" size={18} className="hm-badge__more" />
            </button>
          </li>
        ))}
      </ul>
      <div className="hm-dots" aria-hidden="true">
        {MATHS.map((m, i) => <span key={m.id} className={i === active ? "is-on" : undefined} />)}
      </div>
      <BottomSheet open={!!current} onClose={() => setOpen(null)} title={current?.title} maxHeight="70svh">
        {current && (
          <div className="hm-explain">
            <p>{current.explainer}</p>
            <Link href={`/how-we-calculate#${current.anchor}`} className="hm-link">How we calculate <Icon name="arrow-right" size={16} /></Link>
          </div>
        )}
      </BottomSheet>
    </section>
  );
}
