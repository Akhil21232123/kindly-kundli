"use client";
import { useEffect, useState, type RefObject } from "react";

/**
 * Mobile sticky-bar trigger: show the bar while `zone` is on screen but the in-flow primary button is not,
 * so only one gradient button is ever visible per viewport (PRD 03 §1.2).
 */
export function useStickyCta(zone: RefObject<HTMLElement | null>, button: RefObject<HTMLElement | null>) {
  const [zoneIn, setZoneIn] = useState(false);
  const [btnIn, setBtnIn] = useState(true);
  useEffect(() => {
    const z = zone.current, b = button.current;
    if (!z || !b || typeof IntersectionObserver === "undefined") return;
    const io1 = new IntersectionObserver(([e]) => setZoneIn(e.isIntersecting), { threshold: 0 });
    const io2 = new IntersectionObserver(([e]) => setBtnIn(e.isIntersecting), { threshold: 0.5 });
    io1.observe(z); io2.observe(b);
    return () => { io1.disconnect(); io2.disconnect(); };
  }, [zone, button]);
  return zoneIn && !btnIn;
}
