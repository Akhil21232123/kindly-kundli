/**
 * Card (PRD 03 §3.4): --surface-2, radius 16 mobile / 24 desktop, padding 20 / 32, --elev-2, 1px --border-subtle.
 * tone "trust" = payment zone (teal, PRD 03 §1.3). Server-safe.
 */
import type { ElementType, HTMLAttributes, ReactNode } from "react";

export type CardProps = HTMLAttributes<HTMLElement> & {
  as?: ElementType;
  tone?: "default" | "trust" | "low";
  elevation?: 2 | 3;
  padding?: "default" | "none";
  children: ReactNode;
};

export function Card({ as: Tag = "div", tone = "default", elevation = 2, padding = "default", className, children, ...rest }: CardProps) {
  return (
    <Tag className={`ds-card ds-card--${tone} ds-card--e${elevation}${padding === "none" ? " ds-card--flush" : ""}${className ? ` ${className}` : ""}`} {...rest}>
      {children}
    </Tag>
  );
}
export default Card;
