"use client";
/** Small shared client hooks for the design system. All SSR-safe (server snapshot = false). */
import { useSyncExternalStore } from "react";

function mq(query: string) {
  return {
    subscribe(cb: () => void) {
      const m = window.matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    get: () => window.matchMedia(query).matches,
  };
}
const cache = new Map<string, ReturnType<typeof mq>>();
export function useMediaQuery(query: string): boolean {
  let m = cache.get(query);
  if (!m) { m = mq(query); cache.set(query, m); }
  return useSyncExternalStore(m.subscribe, m.get, () => false);
}
export const useReducedMotion = () => useMediaQuery("(prefers-reduced-motion: reduce)");
/** Desktop layout from 1024px (PRD 02 §1.3); tablet inherits mobile. */
export const useIsDesktop = () => useMediaQuery("(min-width: 1024px)");
export const useFinePointer = () => useMediaQuery("(hover: hover) and (pointer: fine)");

/** Save-Data or 2G: static mascot, no meteors (PRD 01 §6.3). */
export function prefersLowData(): boolean {
  if (typeof navigator === "undefined") return false;
  const c = (navigator as unknown as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return !!c && (c.saveData === true || c.effectiveType === "2g" || c.effectiveType === "slow-2g");
}

/** Tiny external store helper. */
export function createStore<T>(initial: T) {
  let value = initial;
  const subs = new Set<() => void>();
  return {
    get: () => value,
    set(next: T | ((prev: T) => T)) {
      const v = typeof next === "function" ? (next as (p: T) => T)(value) : next;
      if (Object.is(v, value)) return;
      value = v;
      subs.forEach((s) => s());
    },
    subscribe(cb: () => void) { subs.add(cb); return () => { subs.delete(cb); }; },
  };
}

export function useStore<T>(store: ReturnType<typeof createStore<T>>, server: T): T {
  return useSyncExternalStore(store.subscribe, store.get, () => server);
}
