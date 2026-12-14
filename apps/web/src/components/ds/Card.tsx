/**
 * Card = Panel (design v3 §4): paper with a 1px ink border (tone "low": paper-2 fill, no border; tone "trust": 1px
 * --verify border for the payment zone). Square, no shadow. Optional mono header strip: `label` left, `meta` right
 * (e.g. label="CHECK YOUR MATCH" meta="STEP 1/2"). `elevation` is kept for API compatibility (no visual effect).
 * Server-safe.
 */
import type { ElementType, HTMLAttributes, ReactNode } from "react";

export type CardProps = HTMLAttributes<HTMLElement> & {
  as?: ElementType;
  tone?: "default" | "trust" | "low";
  elevation?: 2 | 3;
  padding?: "default" | "none";
  /** Mono header strip, left. */
  label?: ReactNode;
  /** Mono header strip, right (id / number / step). */
  meta?: ReactNode;
  children: ReactNode;
};

export function Card({ as: Tag = "div", tone = "default", elevation = 2, padding = "default", label, meta, className, children, ...rest }: CardProps) {
  return (
    <Tag className={`ds-card ds-card--${tone} ds-card--e${elevation}${padding === "none" ? " ds-card--flush" : ""}${className ? ` ${className}` : ""}`} {...rest}>
      {(label || meta) && (
        <div className="ds-card__head"><span>{label}</span>{meta && <span>{meta}</span>}</div>
      )}
      {children}
    </Tag>
  );
}
/** Design v3 name for the same component. */
export const Panel = Card;
export default Card;
