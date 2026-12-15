"use client";
/**
 * Site-wide depth, one tiny listener for everything:
 * - every full-screen sky (.f-scene) gets parallax: the sky drifts against the pointer (desktop) or the phone's
 *   tilt (Android; iOS needs a permission prompt, so it just stays still), the text floats the other way;
 * - cards and panels (TILT) lean toward the pointer on desktop.
 * Values are eased in one rAF loop that sleeps when nothing moves. Off for reduced motion and coarse-only pointers
 * (except tilt sensors on phones).
 */
import { useEffect } from "react";

const TILT = ".f-panel, .rc, .dk-meter, .hb-pt, .me-acct, .yl-list li, .kd-chart, [data-tilt]";

export function DepthFx() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    let tiltEl: HTMLElement | null = null, rx = 0, ry = 0, trx = 0, try_ = 0;

    const loop = () => {
      raf = 0;
      x += (tx - x) * 0.08; y += (ty - y) * 0.08;
      rx += (trx - rx) * 0.15; ry += (try_ - ry) * 0.15;
      const root = document.documentElement.style;
      root.setProperty("--px", x.toFixed(4)); root.setProperty("--py", y.toFixed(4));
      if (tiltEl) { tiltEl.style.setProperty("--rx", `${rx.toFixed(2)}deg`); tiltEl.style.setProperty("--ry", `${ry.toFixed(2)}deg`); }
      if (Math.abs(tx - x) > 1e-3 || Math.abs(ty - y) > 1e-3 || Math.abs(trx - rx) > 0.01 || Math.abs(try_ - ry) > 0.01) raf = requestAnimationFrame(loop);
      else if (tiltEl && trx === 0 && try_ === 0) { tiltEl.removeAttribute("data-tilting"); tiltEl = null; }
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1;
      const el = (e.target as Element | null)?.closest?.(TILT) as HTMLElement | null;
      if (el !== tiltEl) {
        if (tiltEl) { tiltEl.style.setProperty("--rx", "0deg"); tiltEl.style.setProperty("--ry", "0deg"); tiltEl.removeAttribute("data-tilting"); }
        tiltEl = el; rx = ry = 0; if (el) el.setAttribute("data-tilting", "");
      }
      if (tiltEl) {
        const b = tiltEl.getBoundingClientRect();
        const k = Math.min(1, 420 / Math.max(b.width, b.height));           // big panels lean less
        try_ = ((e.clientX - b.left) / b.width - 0.5) * 7 * k;
        trx = -((e.clientY - b.top) / b.height - 0.5) * 6 * k;
      } else { trx = try_ = 0; }
      kick();
    };
    const leave = () => { tx = ty = 0; trx = try_ = 0; kick(); };
    const orient = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      tx = Math.max(-1, Math.min(1, e.gamma / 25)); ty = Math.max(-1, Math.min(1, (e.beta - 45) / 30)); kick();
    };
    if (fine) { addEventListener("pointermove", move, { passive: true }); document.documentElement.addEventListener("pointerleave", leave); }
    else if (typeof DeviceOrientationEvent !== "undefined" && !("requestPermission" in DeviceOrientationEvent)) addEventListener("deviceorientation", orient, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("pointermove", move); document.documentElement.removeEventListener("pointerleave", leave);
      removeEventListener("deviceorientation", orient);
    };
  }, []);
  return null;
}
