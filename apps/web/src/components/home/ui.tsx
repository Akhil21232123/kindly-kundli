/**
 * Home section scaffolding (design v3 §4, §7). Server components.
 * <Sec n="02" name="The maths"> renders a full-width section with a rule-label row: `§ 02` left, the section name,
 * a page coordinate right. On entry (ScrollFx adds .is-in to [data-sec]) the 1px ink rule draws left→right (400ms),
 * the mono label types in (per-character opacity), then [data-rise] children fade up 8px (240ms, staggered by --i).
 * Without JS, or under reduced motion, everything is simply there.
 */
import type { CSSProperties, ReactNode } from "react";

export function Typed({ text }: { text: string }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="hm-typed">
        {Array.from(text).map((c, i) => <span key={i} style={{ "--c": i } as CSSProperties}>{c}</span>)}
      </span>
    </>
  );
}

export function RuleLabel({ n, name, right = "IST +05:30", tone }: { n?: ReactNode; name: string; right?: ReactNode; tone?: "ink" }) {
  return (
    <div className={`hm-rl${tone === "ink" ? " hm-rl--ink" : ""}`}>
      <span className="hm-rl__rule" aria-hidden="true" />
      {n && <span className="hm-rl__n">§ {n}</span>}
      <span className="hm-rl__name"><Typed text={name} /></span>
      <span className="hm-rl__right">{right}</span>
    </div>
  );
}

/** Faint 12-column grid lines (desktop), aligned with .hm-wrap's grid. */
export function GridLines() {
  return (
    <div className="hm-cols" aria-hidden="true">
      <div className="hm-wrap hm-cols__in">{Array.from({ length: 12 }, (_, i) => <i key={i} />)}</div>
    </div>
  );
}

export function Sec({ id, n, name, right, labelledBy, className, children, grid = true }: {
  id?: string; n: ReactNode; name: string; right?: ReactNode; labelledBy?: string; className?: string; children: ReactNode; grid?: boolean;
}) {
  return (
    <section id={id} className={`hm-sec${className ? ` ${className}` : ""}`} data-sec="" aria-labelledby={labelledBy}>
      {grid && <GridLines />}
      <div className="hm-wrap">
        <RuleLabel n={n} name={name} right={right} />
        {children}
      </div>
    </section>
  );
}

/** Fade-up child with a stagger index. */
export function Rise({ i = 0, as: Tag = "div", className, children, ...rest }: {
  i?: number; as?: "div" | "li" | "p" | "header" | "figure"; className?: string; children: ReactNode; id?: string;
}) {
  return <Tag data-rise="" className={className} style={{ "--i": i } as CSSProperties} {...rest}>{children}</Tag>;
}
