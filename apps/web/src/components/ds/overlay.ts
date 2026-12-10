"use client";
/**
 * Shared overlay plumbing for BottomSheet + Modal:
 * - a global "overlay open" counter (the StickyBar hides while any sheet/modal is open, PRD 01 §4.3 / AC-27),
 * - presence state for enter/exit animations,
 * - focus trap, Esc to close, focus return, body scroll lock.
 */
import { useEffect, useRef, useState, type RefObject } from "react";
import { createStore, useStore } from "./hooks";

export const overlayStore = createStore(0);
/** true while any BottomSheet / Modal (or a page-registered overlay such as Razorpay) is open. */
export const useOverlayOpen = () => useStore(overlayStore, 0) > 0;
/** For overlays the DS does not render (e.g. the Razorpay sheet): call on open, call the returned fn on close. */
export function registerOverlay(): () => void {
  overlayStore.set((n) => n + 1);
  let done = false;
  return () => { if (!done) { done = true; overlayStore.set((n) => Math.max(0, n - 1)); } };
}

export type Presence = "closed" | "enter" | "open" | "exit";

/** Mount → next frame "open" (transition in); close → "exit" for `ms` → unmount. */
export function usePresence(open: boolean, ms: number): Presence {
  const [state, setState] = useState<Presence>(open ? "open" : "closed");
  useEffect(() => {
    if (open) {
      setState((s) => (s === "open" ? s : "enter"));
      const r = requestAnimationFrame(() => requestAnimationFrame(() => setState("open")));
      return () => cancelAnimationFrame(r);
    }
    setState((s) => (s === "closed" ? s : "exit"));
    const t = window.setTimeout(() => setState("closed"), ms);
    return () => clearTimeout(t);
  }, [open, ms]);
  return state;
}

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

export function useDialog(open: boolean, onClose: () => void, panel: RefObject<HTMLElement | null>, initialFocus?: RefObject<HTMLElement | null>) {
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const release = registerOverlay();
    const prev = document.activeElement as HTMLElement | null;
    const html = document.documentElement;
    const prevOverflow = html.style.overflow, prevPad = html.style.paddingRight;
    const sbw = window.innerWidth - html.clientWidth;
    html.style.overflow = "hidden";
    if (sbw > 0) html.style.paddingRight = `${sbw}px`;

    const focusIn = () => {
      const p = panel.current;
      if (!p) return;
      const target = initialFocus?.current ?? p.querySelector<HTMLElement>("[data-autofocus]") ?? p;
      target.focus({ preventScroll: true });
    };
    const raf = requestAnimationFrame(focusIn);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); closeRef.current(); return; }
      if (e.key !== "Tab") return;
      const p = panel.current;
      if (!p) return;
      const items = Array.from(p.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (!items.length) { e.preventDefault(); p.focus(); return; }
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === p)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey, true);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("keydown", onKey, true);
      html.style.overflow = prevOverflow;
      html.style.paddingRight = prevPad;
      release();
      if (prev && document.contains(prev)) prev.focus({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
}
