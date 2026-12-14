"use client";
/**
 * Accordion (PRD 01 §3.7, PRD 02 §3.9, design v3): a ruled list numbered Q.01…, one item open at a time, 56px rows
 * mobile / 64px desktop, the mono + turns to × in 200ms, Enter/Space toggle (native buttons), ↑/↓/Home/End move between questions.
 */
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export type AccordionItem = { id: string; title: ReactNode; content: ReactNode };

export function Accordion({ items, defaultOpen = null, onToggle, className }: {
  items: AccordionItem[];
  defaultOpen?: string | null;
  onToggle?: (id: string, open: boolean) => void;
  className?: string;
}) {
  const [open, setOpen] = useState<string | null>(defaultOpen);
  const base = useId().replace(/[^a-zA-Z0-9]/g, "");
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  function key(e: KeyboardEvent, i: number) {
    const n = items.length;
    const to = e.key === "ArrowDown" ? (i + 1) % n : e.key === "ArrowUp" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    refs.current[to]?.focus();
  }
  return (
    <div className={`ds-acc${className ? ` ${className}` : ""}`}>
      {items.map((it, i) => {
        const on = open === it.id;
        const hid = `${base}-h-${i}`, pid = `${base}-p-${i}`;
        return (
          <div key={it.id} className={`ds-acc__item${on ? " is-open" : ""}`}>
            <h3 className="ds-acc__h">
              <button ref={(n) => { refs.current[i] = n; }} id={hid} type="button" className="ds-acc__btn" aria-expanded={on} aria-controls={pid}
                onClick={() => { const next = on ? null : it.id; setOpen(next); onToggle?.(it.id, !on); }} onKeyDown={(e) => key(e, i)}>
                <span>{it.title}</span>
                <span className="ds-acc__chev" aria-hidden="true">+</span>
              </button>
            </h3>
            <div id={pid} role="region" aria-labelledby={hid} className="ds-acc__panel" inert={!on}>
              <div className="ds-acc__inner"><div className="ds-acc__content">{it.content}</div></div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
export default Accordion;
