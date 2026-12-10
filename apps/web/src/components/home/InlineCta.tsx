"use client";
/** Contextual CTA (PRD 01 §3.6, PRD 02 §4.3): scrolls to the form, opens step 1, fires inline_cta_tap{section}. */
import { Button, type ButtonVariant } from "@/components/ds";
import { goToCheck } from "./nav";

export function InlineCta({ section, label, variant = "secondary", size, className }: {
  section: string; label: string; variant?: ButtonVariant; size?: "L" | "M"; className?: string;
}) {
  const btn = (
    <Button variant={variant} size={size} iconRight="arrow-right" className={className} onClick={() => goToCheck({ section })}>{label}</Button>
  );
  // primary CTAs are marked so the desktop header CTA steps aside while they're on screen (one gradient per viewport)
  return variant === "primary" ? <div data-primary-cta="" className="hm-ctawrap">{btn}</div> : btn;
}
