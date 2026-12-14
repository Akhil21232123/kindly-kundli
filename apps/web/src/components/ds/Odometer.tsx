"use client";
/**
 * Odometer (API kept from PRD 03 §4.3) now renders the departure-board <SplitFlap/> (design v3 §7.3): changed
 * characters flip through intermediate glyphs before settling. `duration` scales the flip count (300ms ≈ 5 flips).
 * Reduced motion: the new value appears at once (handled by SplitFlap). Screen readers get the plain value.
 */
import type { CSSProperties } from "react";
import { SplitFlap } from "@/components/instrument/SplitFlap";

export function Odometer({ value, duration = 300, className, style }: { value: number | string; duration?: number; className?: string; style?: CSSProperties }) {
  const text = String(value);
  const flips = Math.max(3, Math.min(12, Math.round(duration / 60)));
  return (
    <span className={`ds-odo${className ? ` ${className}` : ""}`} style={style}>
      <SplitFlap value={text} flips={flips} label={text} />
    </span>
  );
}
export default Odometer;
