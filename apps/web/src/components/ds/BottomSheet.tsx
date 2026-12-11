"use client";
/**
 * Bottom sheet (PRD 03 §3.4, PRD 01 §3.9 / AC-4, AC-10): portal, --surface-2, top radius 24, drag handle 36×4
 * 8px from the top, max-height 85svh (pass "70svh" for explainers), offset shadow, scrim ink-950 at 72%.
 * Closes on swipe-down, scrim tap, Esc or the close button; traps focus and returns it to the opener.
 * Slides with --ease-sheet over 360ms (opacity-only under reduced motion). Hides the StickyBar while open.
 */
import { useId, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./Icon";
import { useDialog, usePresence } from "./overlay";

export type BottomSheetProps = {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  /** Visually hide the title (it still names the dialog). */
  titleHidden?: boolean;
  children: ReactNode;
  /** CSS max-height, default "85svh". */
  maxHeight?: string;
  /** Sticky footer area (actions). */
  footer?: ReactNode;
  className?: string;
  /** Show the 48px close button in the header (default true when a title is given). */
  closeButton?: boolean;
};

export function BottomSheet({ open, onClose, title, titleHidden, children, maxHeight = "85svh", footer, className, closeButton }: BottomSheetProps) {
  const state = usePresence(open, 360);
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [drag, setDrag] = useState(0);
  const dragRef = useRef<{ y: number; t: number; id: number } | null>(null);
  useDialog(open, onClose, panel);

  if (state === "closed") return null;

  function down(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest("button,a,input")) return;
    dragRef.current = { y: e.clientY, t: performance.now(), id: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    setDrag(Math.max(0, e.clientY - d.y));
  }
  function up(e: PointerEvent<HTMLDivElement>) {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    dragRef.current = null;
    const dy = Math.max(0, e.clientY - d.y), v = dy / Math.max(1, performance.now() - d.t);
    const h = panel.current?.offsetHeight ?? 400;
    if (dy > h * 0.3 || (dy > 24 && v > 0.6)) onClose();
    setDrag(0);
  }

  const showClose = closeButton ?? !!title;
  return createPortal(
    <div className="ds-overlay ds-overlay--sheet" data-state={state}>
      <div className="ds-scrim" onClick={onClose} aria-hidden="true" />
      <div
        ref={panel} role="dialog" aria-modal="true" aria-labelledby={title ? titleId : undefined} aria-label={title ? undefined : "Dialog"}
        tabIndex={-1} className={`ds-sheet${drag ? " is-dragging" : ""}${className ? ` ${className}` : ""}`}
        style={{ maxHeight, ...(drag ? { transform: `translateY(${drag}px)` } : {}) }}
      >
        <div className="ds-sheet__head" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <span className="ds-sheet__handle" aria-hidden="true" />
          {(title || showClose) && (
            <div className="ds-sheet__bar">
              {title ? <h2 id={titleId} className={`ds-sheet__title${titleHidden ? " sr-only" : ""}`}>{title}</h2> : <span />}
              {showClose && (
                <button type="button" className="ds-iconbtn" onClick={onClose} aria-label="Close">
                  <Icon name="close" size={20} />
                </button>
              )}
            </div>
          )}
        </div>
        <div className="ds-sheet__body">{children}</div>
        {footer && <div className="ds-sheet__foot">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
export default BottomSheet;
