"use client";
/**
 * Header CTA slot (PRD 02 §4.2). Pages set what the desktop header button says/does:
 *   useHeaderCta({ label: "Check our match — free", onClick: focusForm });   // set while mounted
 *   useHeaderCta(null);                                                     // hide while mounted
 *   const { cta, setCta } = useHeaderCta();                                 // read / imperative
 * variant "primary" (gradient, 40px "Primary S") or "secondary" (e.g. "View my report" after payment).
 */
import { useEffect, useRef } from "react";
import { createStore, useStore } from "./hooks";

export type HeaderCta = { label: string; onClick?: () => void; href?: string; variant?: "primary" | "secondary" } | null;

export const headerCtaStore = createStore<HeaderCta>(null);
export const setHeaderCta = (cta: HeaderCta) => headerCtaStore.set(cta);

export function useHeaderCta(cta?: HeaderCta) {
  const current = useStore(headerCtaStore, null);
  const click = useRef(cta?.onClick);
  useEffect(() => { click.current = cta?.onClick; });
  const label = cta?.label, variant = cta?.variant, href = cta?.href;
  const managed = cta !== undefined;
  const hidden = cta === null;
  useEffect(() => {
    if (!managed) return;
    if (hidden) { headerCtaStore.set(null); return; }
    headerCtaStore.set({ label: label!, href, variant, onClick: () => click.current?.() });
    return () => headerCtaStore.set(null);
  }, [managed, hidden, label, variant, href]);
  return { cta: current, setCta: setHeaderCta };
}
