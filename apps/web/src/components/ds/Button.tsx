"use client";
/**
 * Button (design v3 §5). "primary" = --signal fill + ink text + mono arrow (one per viewport); "pay" = --verify fill,
 * paper text, lock glyph (trust zone only). Sizes (primary): L 56px mobile / 52px desktop · M 52px · S 40px.
 * Secondary: 1px ink outline, 48px. Tertiary: ink text, 1px underline at 3px, 48px hit area.
 * States: hover (2px ink bar draws left→right inside the bottom edge, arrow +4px, 200ms) / pressed (fill darkens) /
 * focus-visible (2px ink ring) / loading (label hidden, width locked, scan line, aria-busy) / disabled.
 * `aria-disabled` gives the disabled LOOK while staying clickable (incomplete forms point to the problem).
 */
import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, MouseEvent, PointerEvent, ReactNode, Ref } from "react";
import { Icon, type IconName } from "./Icon";

export type ButtonVariant = "primary" | "secondary" | "tertiary" | "pay";
export type ButtonSize = "L" | "M" | "S";

type Common = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  /** Trailing icon. Default: arrow-right on primary L/M and pay; none elsewhere. `false` removes it. */
  iconRight?: IconName | boolean;
  /** Leading icon. Default: lock on pay. Security glyphs sit left (PRD 03 §3.2). */
  iconLeft?: IconName | boolean;
  /** Full width of the container. */
  block?: boolean;
  /** Spoken while loading (default "Loading"). */
  loadingLabel?: string;
  children: ReactNode;
  className?: string;
};
type AsButton = Common & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & { href?: undefined; ref?: Ref<HTMLButtonElement> };
type AsLink = Common & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "children" | "href"> & { href: string; ref?: Ref<HTMLAnchorElement> };
export type ButtonProps = AsButton | AsLink;

const stripArrow = (c: ReactNode) => (typeof c === "string" ? c.replace(/\s*[→>]\s*$/, "") : c);

function haptic(variant: ButtonVariant) {
  if (variant !== "primary" && variant !== "pay") return;
  try {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    navigator.vibrate?.(8);
  } catch { /* unsupported */ }
}

export function Button(props: ButtonProps) {
  const {
    variant = "primary", size = "L", loading = false, iconRight, iconLeft, block, loadingLabel = "Loading",
    children, className, ...rest
  } = props;
  const isPrimary = variant === "primary" || variant === "pay";
  const right: IconName | null =
    iconRight === false ? null : typeof iconRight === "string" ? iconRight
      : iconRight === true || (isPrimary && size !== "S") ? "arrow-right" : null;
  const left: IconName | null =
    iconLeft === false ? null : typeof iconLeft === "string" ? iconLeft : iconLeft === true || variant === "pay" ? "lock" : null;
  const iconSize = isPrimary ? (variant === "pay" && left ? 18 : 20) : 18;
  const cls = [
    "ds-btn", `ds-btn--${variant}`, isPrimary ? `ds-btn--${size}` : "", block ? "ds-btn--block" : "",
    loading ? "is-loading" : "", className ?? "",
  ].filter(Boolean).join(" ");
  const body = (
    <>
      <span className="ds-btn__inner">
        {left && <Icon name={left} size={variant === "pay" ? 18 : iconSize} className="ds-btn__icon ds-btn__icon--left" />}
        <span className="ds-btn__label">{stripArrow(children)}</span>
        {right === "arrow-right" ? <span className="ds-btn__arrow" aria-hidden="true">→</span>
          : right && <Icon name={right} size={iconSize} className="ds-btn__icon ds-btn__icon--right" />}
      </span>
      {loading && <span className="ds-spinner" aria-hidden="true" />}
      {loading && <span className="sr-only">{loadingLabel}</span>}
    </>
  );

  if ("href" in rest && typeof rest.href === "string") {
    const { href, ref, onClick, onPointerDown, ...a } = rest as AsLink;
    return (
      <Link href={href} ref={ref} className={cls} aria-busy={loading || undefined}
        onPointerDown={(e: PointerEvent<HTMLAnchorElement>) => { haptic(variant); onPointerDown?.(e); }}
        onClick={(e: MouseEvent<HTMLAnchorElement>) => { if (loading) { e.preventDefault(); return; } onClick?.(e); }}
        {...a}>
        {body}
      </Link>
    );
  }
  const { ref, type = "button", disabled, onClick, onPointerDown, ...b } = rest as AsButton;
  return (
    <button ref={ref} type={type} className={cls} disabled={disabled} aria-busy={loading || undefined}
      onPointerDown={(e) => { haptic(variant); onPointerDown?.(e); }}
      onClick={(e) => { if (loading) { e.preventDefault(); return; } onClick?.(e); }}
      {...b}>
      {body}
    </button>
  );
}

export default Button;
