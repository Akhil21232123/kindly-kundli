"use client";
/**
 * A sealed part of a reading (post-launch spec v2.0 §3): a real <button>, never a static overlay. A tap records
 * `paywall_seal_clicked {module, sku_id, section_key}`, keeps the section as the checkout's origin (sent with the
 * order for analytics), then scrolls to that module's pay panel and moves focus to its pay button, so the right
 * unlock (one price per module, lib/pricing.ts) is the one in front of you. Nothing sealed is in the page: the button
 * only says what opens. The price label comes from lib/pricing.ts; the server charges its own price anyway.
 */
import { useState, type ReactNode } from "react";
import { track } from "@/lib/analytics";
import "./seal.css";

export type SealModule = "kundli" | "match" | "year" | "numerology" | "ask";
export type SealSku = "kundli_detail" | "match_detail" | "year_detail" | "numerology_detail" | "ask_question";
/** The server product each SKU buys (lib/products.ts). */
export const SKU_PRODUCT: Record<SealSku, string> = {
  kundli_detail: "kundli_detail", match_detail: "compat_scan", year_detail: "year_full", numerology_detail: "numerology_detail", ask_question: "ask_question",
};
export const SEAL_EVENT = "aa:seal";
const CTX_KEY = "aa_checkout_ctx";

export type CheckoutContext = { originSection: string; sku: SealSku };
/** The section the buyer tapped last (this tab only), to send with the order. */
export function checkoutContext(): CheckoutContext | null {
  try { return JSON.parse(sessionStorage.getItem(CTX_KEY) ?? "null"); } catch { return null; }
}

export function openSeal(module: SealModule, sku: SealSku, section: string, target: string) {
  track("paywall_seal_clicked", { module, sku_id: sku, section_key: section });
  const ctx: CheckoutContext = { originSection: section, sku };
  try { sessionStorage.setItem(CTX_KEY, JSON.stringify(ctx)); } catch { /* private mode: analytics only */ }
  window.dispatchEvent(new CustomEvent(SEAL_EVENT, { detail: ctx }));
  const el = document.getElementById(target);
  if (!el) return;
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  // the pay button itself comes into view (a tall pay panel would otherwise centre on its middle)
  const btn = el.querySelector<HTMLButtonElement>("[data-pay-cta]");
  (btn ?? el).scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
  window.setTimeout(() => btn?.focus({ preventScroll: true }), reduce ? 0 : 450);
}

export function LockedSealButton({ module, sku, section, price, target = "unlock", className = "", label, children }: {
  module: SealModule; sku: SealSku; section: string; price: string; target?: string; className?: string; label?: string; children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <button type="button" className={`seal ${className}`} data-locked="true" aria-expanded={open} aria-controls={target}
      aria-label={label ?? `Unlock detailed reading for ${price}`}
      onClick={() => { setOpen(true); openSeal(module, sku, section, target); }}>
      {children}
    </button>
  );
}

export function LockIcon({ size = 13 }: { size?: number }) {
  return <svg viewBox="0 0 16 16" width={size} height={size} aria-hidden="true" className="seal-lock"><rect x="3" y="7" width="10" height="7" rx="1.2" fill="none" stroke="currentColor" strokeWidth="1.3" /><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" strokeWidth="1.3" /></svg>;
}

/** The line where the free preview stops (spec §2.3: an explicit truncation boundary before the paywall). */
export function SealDivider({ children = "The rest is sealed" }: { children?: ReactNode }) {
  return <div className="seal-divider" role="separator"><span><LockIcon size={12} />{children}</span></div>;
}
