"use client";
/**
 * The 2027 intro: the real solar system fast-forwarding through the year ahead (JPL elements), seen from above at a tilt.
 * Shani, Guru and Mangal carry their live sidereal rashi as seen from Prithvi; the month ticks in mono. After the
 * sweep it keeps drifting very slowly. One still frame on reduced motion / Save-Data.
 */
import { canvasDpr } from "@/components/sky/SkyRenderer";
import { useEffect, useRef } from "react";
import { clamp, easeInOut, win } from "@/components/sky/sky-math";
import { SOLAR_HINDI, SOLAR_ORDER, helio, orbitDays, siderealFromEarth } from "@/components/sky/solar";
import { detectTier } from "@/components/sky/SkyRenderer";

const JD0 = 2461406.5; // 1 Jan of the forecast year, 00:00 UT (lib/year/when.ts)
const MON = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const TONE: Record<string, string> = { Mercury: "201,196,186", Venus: "246,240,224", Earth: "169,184,214", Mars: "214,128,96", Jupiter: "230,214,186", Saturn: "222,204,160" };
const SIZE: Record<string, number> = { Mercury: 1.8, Venus: 2.6, Earth: 3, Mars: 2.4, Jupiter: 5.2, Saturn: 4.6 };
const LABEL = new Set(["Jupiter", "Saturn", "Mars", "Earth"]);
const SWEEP = 6.5;

export function YearOrrery({ highlight }: { highlight?: number }) {
  const cv = useRef<HTMLCanvasElement>(null), mon = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const c = cv.current!, ctx = c.getContext("2d")!, tier = detectTier();
    const cs = getComputedStyle(document.documentElement);
    const fD = cs.getPropertyValue("--nf-body").trim() || "sans-serif", fM = cs.getPropertyValue("--nf-mono").trim() || "monospace";
    const disp = (p: number[]) => { const r = Math.hypot(p[0], p[1]) || 1e-9, k = Math.pow(r, 0.42) / r; return [p[0] * k, p[1] * k]; };
    const orbits = SOLAR_ORDER.map((n) => { const P = orbitDays(n), o: number[][] = []; for (let k = 0; k <= 160; k++) o.push(disp(helio(n, JD0 + (k / 160) * P))); return o; });
    let w = 0, h = 0, raf = 0, dead = false;
    const resize = () => { const r = c.getBoundingClientRect(), d = canvasDpr(r.width, r.height, "full"); w = r.width; h = r.height; c.width = w * d; c.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
    resize();
    const ro = new ResizeObserver(() => { resize(); if (tier === "static") draw(SWEEP); }); ro.observe(c);
    const trails: Record<string, number[][]> = {};

    function draw(t: number) {
      const k = easeInOut(win(t, 0.3, SWEEP)), jd = JD0 + k * 364.99 + Math.max(0, t - SWEEP) * 0.6;
      const S = Math.min(w, h * 1.3) * 0.135, cx = w / 2, cy = h * 0.46, tilt = 0.62;
      const P = (p: number[]) => [cx + p[0] * S, cy - p[1] * S * tilt];
      ctx.fillStyle = "#04050A"; ctx.fillRect(0, 0, w, h);
      ctx.lineWidth = 0.7;
      orbits.forEach((o, i) => {
        ctx.strokeStyle = SOLAR_ORDER[i] === "Earth" ? "rgba(237,233,225,.3)" : "rgba(237,233,225,.13)";
        ctx.beginPath(); o.forEach((q, j) => { const s = P(q); j ? ctx.lineTo(s[0], s[1]) : ctx.moveTo(s[0], s[1]); }); ctx.stroke();
      });
      const sun = P([0, 0]);
      const g = ctx.createRadialGradient(sun[0], sun[1], 3, sun[0], sun[1], 26);
      g.addColorStop(0, "rgba(255,214,150,.35)"); g.addColorStop(1, "rgba(255,214,150,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sun[0], sun[1], 26, 0, 7); ctx.fill();
      ctx.fillStyle = "#FFE9C4"; ctx.beginPath(); ctx.arc(sun[0], sun[1], 5, 0, 7); ctx.fill();
      const boxes: [number, number, number, number][] = []; // label rects this frame: Mangal sits next to Prithvi often
      const hit = (r: [number, number, number, number]) => boxes.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]);
      for (const n of SOLAR_ORDER) {
        const s = P(disp(helio(n, jd)));
        const tr = (trails[n] ??= []);
        if (t <= SWEEP + 0.1) tr.push(s); if (tr.length > 400) tr.shift();
        ctx.strokeStyle = `rgba(${TONE[n]},.35)`; ctx.lineWidth = 1;
        ctx.beginPath(); tr.forEach((q, j) => (j ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke();
        ctx.fillStyle = `rgb(${TONE[n]})`; ctx.beginPath(); ctx.arc(s[0], s[1], SIZE[n], 0, 7); ctx.fill();
        if (n === "Saturn") { ctx.strokeStyle = `rgba(${TONE.Saturn},.6)`; ctx.beginPath(); ctx.ellipse(s[0], s[1], 9, 3, -0.3, 0, 7); ctx.stroke(); }
        if (LABEL.has(n)) {
          const sub = n === "Earth" ? "YOU" : siderealFromEarth(n, jd).rashi.toUpperCase();
          const W = 72, rect = (rt: boolean, dy: number): [number, number, number, number] =>
            rt ? [s[0] + 9, s[1] - 16 + dy, s[0] + 9 + W, s[1] + 13 + dy] : [s[0] - 9 - W, s[1] - 16 + dy, s[0] - 9, s[1] + 13 + dy];
          let right = s[0] < w - 110, dy = 0;
          if (hit(rect(right, 0))) {
            if (!hit(rect(!right, 0))) right = !right;
            else dy = hit(rect(right, 30)) ? -30 : 30;
          }
          boxes.push(rect(right, dy));
          ctx.textAlign = right ? "left" : "right";
          const x = s[0] + (right ? 9 : -9);
          ctx.fillStyle = "#EDE9E1"; ctx.font = `400 14px ${fD}`; ctx.fillText(SOLAR_HINDI[n], x, s[1] - 2 + dy);
          ctx.fillStyle = "rgba(237,233,225,.7)"; ctx.font = `500 8.5px ${fM}`; ctx.fillText(sub, x, s[1] + 10 + dy);
        }
      }
      if (mon.current) {
        const m = Math.min(11, Math.floor(k * 12 - 1e-6));
        mon.current.textContent = t < 0.3 ? "1 JAN" : t >= SWEEP ? "ALL TWELVE MONTHS" : `${MON[Math.max(0, m)]}${highlight === m + 1 ? " · YOUR BEST MONTH" : ""}`;
      }
      const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .3, w / 2, h / 2, Math.max(w, h) * .75);
      vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.5)"); ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
      const fade = clamp(1 - t / 0.6); if (fade > 0) { ctx.fillStyle = `rgba(4,5,10,${fade})`; ctx.fillRect(0, 0, w, h); }
    }
    const t0 = performance.now();
    let visible = true;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf && tier !== "static") raf = requestAnimationFrame(loop); }); io.observe(c);
    function loop(now: number) {
      raf = 0; if (dead) return;
      draw((now - t0) / 1000);
      if (visible) raf = requestAnimationFrame(loop);
    }
    if (tier === "static") draw(SWEEP); else raf = requestAnimationFrame(loop);
    return () => { dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, [highlight]);
  return (
    <div style={{ position: "absolute", inset: 0 }} aria-hidden="true">
      <canvas ref={cv} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
      <p ref={mon} className="f-cap f-cap--bright" style={{ position: "absolute", top: "calc(64px + env(safe-area-inset-top))", left: 0, right: 0, textAlign: "center" }} />
    </div>
  );
}
