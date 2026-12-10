"use client";
/**
 * Odometer (PRD 03 §4.3): mono digits that roll vertically (300ms default) when the value changes.
 * Non-digits (₹, /, %) stay static. Reduced motion: the new value appears with a 150ms fade.
 * Screen readers get the plain value.
 */
import type { CSSProperties } from "react";
import { useReducedMotion } from "./hooks";

const DIGITS = "0123456789".split("");

export function Odometer({ value, duration = 300, className, style }: { value: number | string; duration?: number; className?: string; style?: CSSProperties }) {
  const rm = useReducedMotion();
  const text = String(value);
  const chars = text.split("");
  return (
    <span className={`ds-odo${className ? ` ${className}` : ""}`} style={style}>
      <span className="sr-only">{text}</span>
      {rm ? (
        <span key={text} className="ds-odo__fade" aria-hidden="true">{text}</span>
      ) : (
        <span className="ds-odo__row" aria-hidden="true">
          {chars.map((c, i) => {
            const k = chars.length - i; // key from the right so units stay units
            if (!/\d/.test(c)) return <span key={`s${k}`} className="ds-odo__sym">{c}</span>;
            return (
              <span key={`d${k}`} className="ds-odo__col">
                <span className="ds-odo__strip" style={{ transform: `translateY(${-Number(c) * 10}%)`, transitionDuration: `${duration}ms` }}>
                  {DIGITS.map((d) => <span key={d}>{d}</span>)}
                </span>
              </span>
            );
          })}
        </span>
      )}
    </span>
  );
}
export default Odometer;
