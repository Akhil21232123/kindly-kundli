"use client";
/**
 * Page-level scroll choreography (PRD 03 §4.2, PRD 02 §4.6). One component, a few IntersectionObservers:
 *  - [data-reveal]: fade up (opacity 0 → 1, translateY 24 → 0) at 15% visible, once; children with --i stagger 60ms.
 *  - [data-draw]: maths diagrams draw on at 60% visible (hover also draws them, in CSS).
 *  - [data-primary-cta]: while one is on screen, the desktop header CTA steps aside (one gradient per viewport).
 *  - Desktop trust toast: scrolled past 60% of the page without starting the form → bottom-left toast with the
 *    counter line (or the maths line) + "Start free check"; auto-hides after 6s; once per session.
 * Reduced motion: reveals are opacity-only (CSS). Without JS nothing is hidden (the .hm-fx gate is added here).
 */
import { useEffect } from "react";
import { toast } from "@/components/ds";
import { goToCheck, isDesktopNow } from "./nav";

export function ScrollFx({ counterLine }: { counterLine: string }) {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("hm-fx");

    const reveal = new IntersectionObserver((es) => {
      for (const e of es) if (e.isIntersecting) { e.target.classList.add("is-in"); reveal.unobserve(e.target); }
    }, { threshold: 0.15 });
    document.querySelectorAll("[data-reveal]").forEach((n) => reveal.observe(n));

    const draw = new IntersectionObserver((es) => {
      for (const e of es) if (e.intersectionRatio >= 0.6) { e.target.classList.add("is-drawn"); draw.unobserve(e.target); }
    }, { threshold: [0, 0.6] });
    document.querySelectorAll("[data-draw]").forEach((n) => draw.observe(n));

    const live = new Set<Element>();
    const prim = new IntersectionObserver((es) => {
      for (const e of es) { if (e.isIntersecting) live.add(e.target); else live.delete(e.target); }
      root.classList.toggle("hm-inline-primary", live.size > 0);
    }, { threshold: 0 });
    document.querySelectorAll("[data-primary-cta]").forEach((n) => prim.observe(n));

    // trust toast (desktop only, once per session, never after the form has been started)
    let started = false;
    const onFocus = (e: FocusEvent) => {
      if ((e.target as HTMLElement | null)?.closest?.("#check-card, #check")) started = true;
    };
    document.addEventListener("focusin", onFocus);
    const onOpen = () => { started = true; };
    window.addEventListener("aa:open-check", onOpen);
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (started || !isDesktopNow()) return;
        const doc = document.documentElement;
        const p = (window.scrollY + window.innerHeight) / doc.scrollHeight;
        if (p < 0.6) return;
        try { if (sessionStorage.getItem("aa_trust_toast")) return; sessionStorage.setItem("aa_trust_toast", "1"); } catch { /* private mode */ }
        window.removeEventListener("scroll", onScroll);
        toast(counterLine, { tone: "trust", icon: "shield", duration: 6000, action: { label: "Start free check", onClick: () => goToCheck({ section: "trust_toast" }) } });
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    // "/#check" links (nav "Compatibility"): on desktop the form lives in the hero card, not in S4
    const onLink = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.("a[href$='#check']");
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      goToCheck({ section: "nav" });
    };
    document.addEventListener("click", onLink, true);
    if (location.hash === "#check") window.setTimeout(() => goToCheck(), 50);

    return () => {
      document.removeEventListener("click", onLink, true);
      reveal.disconnect(); draw.disconnect(); prim.disconnect();
      document.removeEventListener("focusin", onFocus);
      window.removeEventListener("aa:open-check", onOpen);
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
      root.classList.remove("hm-fx", "hm-inline-primary");
    };
  }, [counterLine]);
  return null;
}
