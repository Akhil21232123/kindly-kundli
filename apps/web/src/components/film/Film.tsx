/**
 * v4 "Cinematic cosmic" primitives (docs/design-v4.md). Film titling over the real sky: Bodoni titles, Plex Mono
 * captions, bone-solid or hairline buttons, square corners, no shadows, no gradients, no emoji.
 * Server-safe (no hooks) except where noted; styles in film.css (imported by globals.css).
 */
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/** Mono uppercase caption ("14 APR 2003 · 22:40 IST"). tone: muted (default) | bright | sindoor. */
export function Caption({ children, tone = "muted", className, as: As = "p" }: { children: ReactNode; tone?: "muted" | "bright" | "sindoor"; className?: string; as?: "p" | "span" | "div" | "h2" | "h3" }) {
  return <As className={cx("f-cap", tone !== "muted" && `f-cap--${tone}`, className)}>{children}</As>;
}

/** Bodoni display title. Wrap a word in <em> for the italic cut. size: xl (names) | l (scene titles) | m | s. */
export function Title({ children, size = "l", className, as: As = "h1" }: { children: ReactNode; size?: "xl" | "l" | "m" | "s"; className?: string; as?: "h1" | "h2" | "h3" | "p" | "div" }) {
  return <As className={cx("f-title", `f-title--${size}`, className)}>{children}</As>;
}

type BtnProps = { variant?: "solid" | "line" | "text"; glyph?: ReactNode; block?: boolean; busy?: boolean; className?: string; children: ReactNode };
/** The one primary action per screen is `solid` (bone). Secondary is `line` (hairline). Glyph sits at the far right. */
export function Btn({ variant = "solid", glyph, block, busy, className, children, ...rest }: BtnProps & Omit<ComponentProps<"button">, "children">) {
  return (
    <button {...rest} aria-busy={busy || undefined} disabled={rest.disabled || busy} className={cx("f-btn", `f-btn--${variant}`, block && "f-btn--block", className)}>
      <span>{children}</span>{glyph != null && <span aria-hidden="true" className="f-btn__glyph">{busy ? "…" : glyph}</span>}
    </button>
  );
}
export function BtnLink({ variant = "solid", glyph, block, className, children, href, ...rest }: Omit<BtnProps, "busy"> & ComponentProps<typeof Link>) {
  return (
    <Link href={href} {...rest} className={cx("f-btn", `f-btn--${variant}`, block && "f-btn--block", className)}>
      <span>{children}</span>{glyph != null && <span aria-hidden="true" className="f-btn__glyph">{glyph}</span>}
    </Link>
  );
}

/** Translucent hairline panel that floats over the sky. */
export function Panel({ children, className, as: As = "div", ...rest }: { children: ReactNode; className?: string; as?: "div" | "section" | "form" | "aside" } & Record<string, unknown>) {
  return <As {...rest} className={cx("f-panel", className)}>{children}</As>;
}

/** Row of labelled facts separated by hairlines: [{k:"MOON", v:"Kanya"}, …]. */
export function Facts({ items, className }: { items: { k: string; v: ReactNode }[]; className?: string }) {
  return (
    <dl className={cx("f-facts", className)}>
      {items.map((i) => <div key={i.k}><dt>{i.k}</dt><dd>{i.v}</dd></div>)}
    </dl>
  );
}

/** Label + control, underline style. Pass the input as children. */
export function Field({ label, hint, error, children, htmlFor }: { label: string; hint?: ReactNode; error?: string | null; children: ReactNode; htmlFor?: string }) {
  return (
    <div className={cx("f-field", error && "f-field--error")}>
      <label className="f-cap" htmlFor={htmlFor}>{label}</label>
      {children}
      {error ? <p className="f-field__msg" role="alert">{error}</p> : hint ? <p className="f-field__hint">{hint}</p> : null}
    </div>
  );
}

/**
 * The sealed score: a sindoor wax seal. Carries NO digits, ever (CLAUDE.md rule 2, owner decision 11 Dec).
 * `label` defaults to "out of 36 · sealed".
 */
export function Seal({ label = "out of 36 · sealed", size = 132, className }: { label?: string; size?: number; className?: string }) {
  const r = size / 2, id = "seal-path";
  return (
    <svg className={cx("f-seal", className)} width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Score sealed until unlocked">
      <defs><path id={id} d={`M ${r} ${r} m -${r * 0.7} 0 a ${r * 0.7} ${r * 0.7} 0 1 1 ${r * 1.4} 0 a ${r * 0.7} ${r * 0.7} 0 1 1 -${r * 1.4} 0`} /></defs>
      <path className="f-seal__wax" d={blob(r)} />
      <circle cx={r} cy={r} r={r * 0.56} className="f-seal__ring" />
      <text className="f-seal__arc"><textPath href={`#${id}`} startOffset="0">{`${label.toUpperCase()} · ${label.toUpperCase()} ·`}</textPath></text>
      <text x={r} y={r + r * 0.16} textAnchor="middle" className="f-seal__mark">?</text>
    </svg>
  );
}
function blob(r: number) {
  const n = 14, pts: string[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, k = r * (0.9 + ((i * 37) % 7) / 70);
    pts.push(`${(r + Math.cos(a) * k).toFixed(1)},${(r + Math.sin(a) * k).toFixed(1)}`);
  }
  return `M ${pts.join(" L ")} Z`;
}

/** Cinema letterbox bars; `open` 0..1 (0 = no bars). Purely decorative. */
export function Letterbox({ open, size = 72 }: { open: number; size?: number }) {
  const h = Math.round(open * size);
  return (<><div aria-hidden="true" className="f-bar" style={{ top: 0, height: h }} /><div aria-hidden="true" className="f-bar" style={{ bottom: 0, height: h }} /></>);
}

/** Required on every result screen (CLAUDE.md rule 7). */
export function EntertainmentNote({ className }: { className?: string }) {
  // owner, 19 Dec: no "For entertainment only" anywhere; instead a quiet AI note at the foot of every reading
  return <p className={cx("f-cap f-note ai-foot", className)}>Computed from the details you entered (Drik Ganita maths, Lahiri ayanamsa) and written with AI help. AI can make mistakes, so please double-check anything important.</p>;
}
