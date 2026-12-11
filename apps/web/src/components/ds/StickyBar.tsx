"use client";
/**
 * Mobile sticky action bar (PRD 01 §4.2/§4.3, AC-24..29).
 * Fixed bottom, 64px + safe-area, --surface-header + 12px blur, 1px top border; 52px primary button with 16px insets.
 * Slides 240ms --ease-out; label cross-fades 160ms and is announced (aria-live polite); never changes height.
 * Sits above the on-screen keyboard (visualViewport). Hidden while any BottomSheet/Modal is open and while the
 * site footer is ≥ 30% visible. `disabled` = disabled LOOK but still clickable (point at the first invalid field);
 * `loading` really blocks. Hidden from 1024px up unless `desktop`.
 */
import { useEffect, useRef, useState } from "react";
import { Button } from "./Button";
import { useOverlayOpen } from "./overlay";

export type StickyBarProps = {
  visible: boolean;
  label: string;
  onClick: () => void;
  loading?: boolean;
  disabled?: boolean;
  /** Extra description announced with the button (e.g. "Fill in your birth city"). */
  helper?: string;
  desktop?: boolean;
  /** "pay" (solid mint) when the bar starts or resumes a payment; "primary" (solid lime) otherwise. */
  variant?: "primary" | "pay";
};

export function StickyBar({ visible, label, onClick, loading, disabled, helper, desktop, variant = "primary" }: StickyBarProps) {
  const overlay = useOverlayOpen();
  const [footer, setFooter] = useState(false);
  const [kb, setKb] = useState(0);
  const [labels, setLabels] = useState<{ cur: string; prev: string | null; n: number }>({ cur: label, prev: null, n: 0 });
  const barRef = useRef<HTMLDivElement>(null);

  // label cross-fade
  useEffect(() => {
    setLabels((l) => (l.cur === label ? l : { cur: label, prev: l.cur, n: l.n + 1 }));
    const t = window.setTimeout(() => setLabels((l) => ({ ...l, prev: null })), 180);
    return () => clearTimeout(t);
  }, [label]);

  // footer ≥ 30% visible → hide
  useEffect(() => {
    const f = document.querySelector("[data-site-footer]");
    if (!f) return;
    const io = new IntersectionObserver(([e]) => setFooter(e.intersectionRatio >= 0.3), { threshold: [0, 0.3, 0.5] });
    io.observe(f);
    return () => io.disconnect();
  }, []);

  // keyboard-aware: keep the bar on top of the on-screen keyboard
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    let raf = 0;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setKb(Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop))));
    };
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    update();
    return () => { cancelAnimationFrame(raf); vv.removeEventListener("resize", update); vv.removeEventListener("scroll", update); };
  }, []);

  const shown = visible && !overlay && !footer;
  return (
    <div ref={barRef} className={`ds-sticky${shown ? " is-shown" : ""}${desktop ? " ds-sticky--desktop" : ""}`}
      style={{ ["--kb" as string]: `${kb}px` }} aria-hidden={!shown || undefined} inert={!shown}>
      <span className="sr-only" aria-live="polite">{shown ? labels.cur : ""}</span>
      <Button variant={variant} size="M" block loading={loading} loadingLabel={label}
        aria-disabled={disabled || undefined} aria-describedby={helper ? "ds-sticky-helper" : undefined}
        className={disabled ? "is-soft-disabled" : undefined}
        iconRight={false}
        onClick={onClick}>
        <span className="ds-xfade">
          {labels.prev && <span key={`p${labels.n}`} className="ds-xfade__out" aria-hidden="true">{labels.prev.replace(/\s*→\s*$/, "")}</span>}
          <span key={`c${labels.n}`} className="ds-xfade__in">{labels.cur.replace(/\s*→\s*$/, "")}</span>
        </span>
        {!loading && /→\s*$/.test(labels.cur) && <svg className="ds-btn__icon ds-btn__icon--right" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4.5 12h15 M13.5 6l6 6-6 6" /></svg>}
      </Button>
      {helper && <span id="ds-sticky-helper" className="sr-only">{helper}</span>}
    </div>
  );
}
export default StickyBar;
