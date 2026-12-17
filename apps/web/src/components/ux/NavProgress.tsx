"use client";
/**
 * Instant feedback for every in-app navigation (owner, 15 Dec: "after clicking, show the animation right away").
 * One capture-phase click listener: the moment an internal link is tapped, <html data-nav> is set, a brass progress
 * line runs across the top and the tapped link shows a pending state; if the next page still isn't on screen after
 * a beat, a soft cosmic veil fades in. It ends when the URL changes (Next commits the new route or its loading.tsx),
 * or after 12 s. Code that navigates with router.push calls `startNav()` first. Purely visual: never blocks taps.
 */
import { useEffect } from "react";

const EVT = "aa:nav-start";
/** Fired when a tapped link was handled in place after all (no navigation): the pending feedback ends at once. */
export const NAV_CANCEL = "aa:nav-cancel";
const here = () => location.pathname + location.search;

/** Call right before router.push/replace so the tap gets the same instant feedback as a link. */
export function startNav(href?: string) {
  if (typeof window === "undefined") return;
  if (href) {
    try { const u = new URL(href, location.href); if (u.origin !== location.origin || u.pathname + u.search === here()) return; } catch { return; }
  }
  window.dispatchEvent(new CustomEvent(EVT));
}

export function NavProgress() {
  useEffect(() => {
    const html = document.documentElement;
    let from = "", raf = 0, cap = 0, veil = 0, el: Element | null = null;
    const end = () => {
      cancelAnimationFrame(raf); clearTimeout(cap); clearTimeout(veil); raf = 0;
      if (!html.hasAttribute("data-nav")) return;
      html.setAttribute("data-nav", "done");
      el?.removeAttribute("data-navving"); el = null;
      window.setTimeout(() => { if (html.getAttribute("data-nav") === "done") { html.removeAttribute("data-nav"); html.removeAttribute("data-nav-slow"); } }, 420);
    };
    const watch = () => { raf = 0; if (here() !== from) end(); else raf = requestAnimationFrame(watch); };
    const start = (target?: Element | null) => {
      end();
      from = here();
      html.removeAttribute("data-nav-slow");
      html.setAttribute("data-nav", "on");
      el = target ?? null; el?.setAttribute("data-navving", "");
      raf = requestAnimationFrame(watch);
      veil = window.setTimeout(() => html.setAttribute("data-nav-slow", ""), 450);
      cap = window.setTimeout(end, 12_000);
    };
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target && a.target !== "_self" || a.hasAttribute("download") || a.dataset.noNav != null) return;
      let u: URL;
      try { u = new URL(a.href, location.href); } catch { return; }
      if (u.origin !== location.origin || u.pathname.startsWith("/api/")) return;
      if (u.pathname + u.search === here()) return;            // same page (or a #hash jump): nothing to wait for
      start(a);
    };
    const onStart = () => start(document.activeElement && document.activeElement !== document.body ? document.activeElement : null);
    // back/forward and bfcache restores: whatever was pending is over
    const reset = () => end();
    document.addEventListener("click", click, true);
    window.addEventListener(EVT, onStart);
    window.addEventListener(NAV_CANCEL, reset);
    window.addEventListener("pageshow", reset);
    window.addEventListener("popstate", reset);
    return () => {
      end();
      document.removeEventListener("click", click, true);
      window.removeEventListener(EVT, onStart);
      window.removeEventListener(NAV_CANCEL, reset);
      window.removeEventListener("pageshow", reset);
      window.removeEventListener("popstate", reset);
    };
  }, []);
  return (
    <div className="np" aria-hidden="true">
      <div className="np-bar" />
      <div className="np-veil"><svg viewBox="0 0 64 64" className="np-ring"><circle cx="32" cy="32" r="26" pathLength={100} /></svg></div>
    </div>
  );
}
