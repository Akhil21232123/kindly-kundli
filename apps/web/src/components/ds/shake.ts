"use client";
/** Blocked-submit feedback (PRD 01 §5.5): shake 6px × 2, or a 2px outline pulse under reduced motion. */
export function shake(el: Element | null | undefined) {
  if (!el || !(el instanceof HTMLElement)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    el.animate([{ boxShadow: "0 0 0 0 transparent" }, { boxShadow: "0 0 0 2px var(--error-400)" }, { boxShadow: "0 0 0 0 transparent" }], { duration: 300, iterations: 2 });
    return;
  }
  el.animate(
    [{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(0)" }],
    { duration: 360, easing: "ease-in-out" },
  );
}

/** Scroll a field into the natural zone, focus it and shake it. */
export function pointAt(el: HTMLElement | null | undefined) {
  if (!el) return;
  el.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  const focusable = el.matches("input,button,select,textarea,[tabindex]") ? el : el.querySelector<HTMLElement>("input,button,select,textarea,[tabindex]");
  focusable?.focus({ preventScroll: true });
  shake(el.closest(".ds-field") ?? el);
}
