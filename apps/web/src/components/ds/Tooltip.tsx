"use client";
/**
 * Tooltip (PRD 02 §3.1/§4.4: nav price after 400ms). Shows on hover after `delay`, immediately on keyboard focus;
 * Esc or leave hides it. The trigger gets aria-describedby. Hover-only content must also exist elsewhere.
 */
import { cloneElement, isValidElement, useEffect, useId, useRef, useState, type ReactElement, type ReactNode } from "react";

export function Tooltip({ content, children, delay = 400, side = "bottom", className }: {
  content: ReactNode;
  children: ReactElement<Record<string, unknown>>;
  delay?: number;
  side?: "top" | "bottom";
  className?: string;
}) {
  const [show, setShow] = useState(false);
  const id = `tt${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!show) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setShow(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [show]);
  const open = (ms: number) => { clearTimeout(timer.current); timer.current = window.setTimeout(() => setShow(true), ms); };
  const close = () => { clearTimeout(timer.current); setShow(false); };
  const trigger = isValidElement(children) ? cloneElement(children, { "aria-describedby": id }) : children;
  return (
    <span className={`ds-tip-wrap${className ? ` ${className}` : ""}`}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") open(delay); }} onPointerLeave={close}
      onFocus={(e) => { if ((e.target as HTMLElement).matches(":focus-visible")) open(0); }} onBlur={close}>
      {trigger}
      <span id={id} role="tooltip" className={`ds-tip ds-tip--${side}${show ? " is-on" : ""}`}>{content}</span>
    </span>
  );
}
export default Tooltip;
