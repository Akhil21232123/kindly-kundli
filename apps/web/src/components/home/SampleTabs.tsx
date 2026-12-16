"use client";
/** Tabs for the landing sample (Rashi Patra · 2027 · Kundli milan). Panels are server-rendered and passed through. */
import { useId, useRef, useState, type ReactNode } from "react";

export function SampleTabs({ labels, children }: { labels: string[]; children: ReactNode[] }) {
  const [on, setOn] = useState(0);
  const id = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const go = (i: number) => { const n = (i + labels.length) % labels.length; setOn(n); tabs.current[n]?.focus(); };
  return (
    <div className="smp">
      <div className="smp-tabs" role="tablist" aria-label="Sample readings">
        {labels.map((l, i) => (
          <button key={l} ref={(el) => { tabs.current[i] = el; }} type="button" role="tab" id={`${id}-t${i}`} aria-controls={`${id}-p${i}`}
            aria-selected={i === on} tabIndex={i === on ? 0 : -1} className="smp-tab" onClick={() => setOn(i)}
            onKeyDown={(e) => { if (e.key === "ArrowRight") { e.preventDefault(); go(i + 1); } if (e.key === "ArrowLeft") { e.preventDefault(); go(i - 1); } }}>
            {l}
          </button>
        ))}
      </div>
      {children.map((c, i) => (
        <div key={i} role="tabpanel" id={`${id}-p${i}`} aria-labelledby={`${id}-t${i}`} hidden={i !== on} className="smp-panel" tabIndex={0}>{c}</div>
      ))}
    </div>
  );
}
