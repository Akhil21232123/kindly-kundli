"use client";
/** Mounts its children the first time the box nears the viewport, so mount-time animations (KundliChart) play in
 *  view. The box keeps its CSS size before mounting (no layout shift). */
import { useEffect, useRef, useState, type ReactNode } from "react";

export function InView({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { rootMargin: "0px 0px -10% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={className}>{on ? children : null}</div>;
}
