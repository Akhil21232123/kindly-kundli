"use client";
/**
 * Roast reroll (PRD 01 §3.4 / AC-11, PRD 03 §4.3): flip on Y in 240ms, swap the line at the midpoint, then type
 * it on at 18ms per character. Never repeats the previous line. Reduced motion: 150ms opacity swap, no typing.
 */
import { useEffect, useRef, useState } from "react";

export function useReroll(pool: readonly string[], start = 0) {
  const [idx, setIdx] = useState(start);
  const [typed, setTyped] = useState(pool[start].length);
  const [flipping, setFlipping] = useState(false);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  function reroll() {
    if (flipping) return;
    let next = idx;
    while (next === idx && pool.length > 1) next = Math.floor(Math.random() * pool.length);
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setFlipping(true);
    const t = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
    t(() => {
      setIdx(next);
      if (rm) { setTyped(pool[next].length); return; }
      setTyped(0);
      const len = pool[next].length;
      for (let i = 1; i <= len; i++) t(() => setTyped(i), i * 18);
    }, rm ? 75 : 120);
    t(() => setFlipping(false), rm ? 150 : 240);
  }
  const line = pool[idx];
  return { line, shown: line.slice(0, typed), full: typed >= line.length, flipping, reroll };
}
