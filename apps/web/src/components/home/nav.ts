"use client";
/**
 * "Go to the check" for every home CTA (PRD 01 §3.5 / AC-8, PRD 02 §4.3 / AC-21).
 * Mobile: smooth-scroll to the S4 container (#check). Desktop (≥ 1024): the hero form card (#check-card).
 * Then dispatch `aa:open-check`: CheckFlow (agent B) opens step 1 and focuses the first empty field.
 */
import { track } from "@/lib/analytics";

export const isDesktopNow = () => typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches;
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function goToCheck(source: { hero?: boolean; section?: string } = {}) {
  if (source.hero) track("hero_cta_tap");
  else if (source.section) track("inline_cta_tap", { section: source.section });
  const target = document.getElementById(isDesktopNow() ? "check-card" : "check");
  target?.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
  window.dispatchEvent(new CustomEvent("aa:open-check"));
}

export function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
}
