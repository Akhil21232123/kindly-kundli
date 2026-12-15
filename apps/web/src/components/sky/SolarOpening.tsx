"use client";
/**
 * Opening film: the real solar system tonight (planet positions from JPL elements, Hindi names, each graha's current
 * sidereal rashi as seen from Earth), then the camera flies to Prithvi and fades out so <SkyStage> (your city's sky)
 * can take over. ~6.8 s, skippable, one frame on the static tier. Calls onDone once.
 */
import { useEffect, useRef, useState } from "react";
import { clamp, easeInOut, jdFromDate, win } from "./sky-math";
import { SOLAR_HINDI, SOLAR_ORDER, helio, orbitDays, siderealFromEarth } from "./solar";
import { detectTier } from "./SkyRenderer";

export const SOLAR_TOTAL = 6.8;
const SIZE: Record<string, number> = { Mercury: 0.028, Venus: 0.042, Earth: 0.046, Mars: 0.034, Jupiter: 0.095, Saturn: 0.082 };
const TONE: Record<string, string> = { Mercury: "201,196,186", Venus: "246,240,224", Earth: "169,184,214", Mars: "214,128,96", Jupiter: "230,214,186", Saturn: "222,204,160" };

type V3 = [number, number, number];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => { const n = Math.hypot(...a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
/** Compress distances so Shani's orbit fits a phone screen while angles stay true. */
const disp = (p: V3): V3 => { const r = Math.hypot(p[0], p[1]) || 1e-9, k = Math.pow(r, 0.42) / r; return [p[0] * k, p[1] * k, p[2] * k * 3]; };

export function SolarOpening({ onDone, className }: { onDone: () => void; className?: string }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const cap = useRef<HTMLDivElement>(null);
  const done = useRef(onDone); done.current = onDone;
  const fired = useRef(false);
  const [sr, setSr] = useState("");
  const fire = () => { if (!fired.current) { fired.current = true; done.current(); } };

  useEffect(() => {
    const c = cv.current!, ctx = c.getContext("2d")!;
    const tier = detectTier();
    const jd = jdFromDate(new Date());
    setSr(`The solar system tonight: Shani in ${siderealFromEarth("Saturn", jd).rashi}, Guru in ${siderealFromEarth("Jupiter", jd).rashi}.`);
    const cs = getComputedStyle(document.documentElement);
    const fDisplay = cs.getPropertyValue("--nf-body").trim() || "sans-serif";
    const fMono = cs.getPropertyValue("--nf-mono").trim() || "monospace";

    const bodies = SOLAR_ORDER.map((n) => {
      const pos = disp(helio(n, jd));
      const orbit: V3[] = [];
      const P = orbitDays(n);
      for (let k = 0; k <= 160; k++) orbit.push(disp(helio(n, jd + (k / 160) * P)));
      const s = n === "Earth" ? null : siderealFromEarth(n, jd);
      return { n, pos, orbit, label: SOLAR_HINDI[n], sub: n === "Earth" ? "YOU ARE HERE" : `${s!.rashi.toUpperCase()} ${String(Math.floor(s!.deg)).padStart(2, "0")}°` };
    });
    const earth = bodies.find((b) => b.n === "Earth")!.pos;
    // deterministic far starfield
    const stars: [V3, number][] = [];
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < (tier === "full" ? 900 : 450); i++) {
      const u = rnd() * 2 - 1, th = rnd() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      stars.push([[s * Math.cos(th), s * Math.sin(th), u], Math.pow(rnd(), 3)]);
    }

    let w = 0, h = 0, dpr = 1, raf = 0, dead = false;
    const resize = () => {
      const r = c.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, tier === "full" ? 1.5 : 1);
      w = Math.max(1, r.width); h = Math.max(1, r.height);
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(() => { resize(); if (tier === "static") draw(2); });
    ro.observe(c);

    const finish = fire;

    function draw(t: number) {
      const fly = easeInOut(win(t, 3.6, 6.3));
      const yaw = (-28 + t * 2.2 + fly * 40) * Math.PI / 180;
      const pitch = (56 - fly * 44) * Math.PI / 180;
      const D0 = w > h ? 4.6 : 6.4, D = D0 * Math.pow(0.22 / D0, fly);
      const T: V3 = [earth[0] * fly, earth[1] * fly, earth[2] * fly];
      const C: V3 = [T[0] + D * Math.cos(pitch) * Math.sin(yaw), T[1] - D * Math.cos(pitch) * Math.cos(yaw), T[2] + D * Math.sin(pitch)];
      const f = norm(sub(T, C)), r = norm(cross(f, [0, 0, 1])), u = cross(r, f);
      const F = w > h ? h * 1.05 : w * 1.02, cx = w / 2, cy = h * (w > h ? 0.5 : 0.44);
      const P = (p: V3): [number, number, number] | null => {
        const q = sub(p, C), z = dot(q, f); if (z < 0.02) return null;
        return [cx + (dot(q, r) / z) * F, cy - (dot(q, u) / z) * F, z];
      };

      ctx.fillStyle = "#04050A"; ctx.fillRect(0, 0, w, h);
      for (const [d, b] of stars) {
        const z = dot(d, f); if (z <= 0.05) continue;
        const sx = cx + (dot(d, r) / z) * F, sy = cy - (dot(d, u) / z) * F;
        if (sx < 0 || sx > w || sy < 0 || sy > h) continue;
        ctx.fillStyle = `rgba(230,232,240,${0.15 + b * 0.75})`;
        ctx.fillRect(sx, sy, b > 0.6 ? 1.6 : 1, b > 0.6 ? 1.6 : 1);
      }
      // orbits
      const orbA = 1 - win(t, 4.2, 5.6);
      ctx.lineWidth = 0.7;
      for (const b of bodies) {
        ctx.strokeStyle = `rgba(237,233,225,${(b.n === "Earth" ? 0.32 : 0.16) * orbA})`;
        ctx.beginPath(); let on = false;
        for (const p of b.orbit) { const s = P(p); if (!s) { on = false; continue; } on ? ctx.lineTo(s[0], s[1]) : ctx.moveTo(s[0], s[1]); on = true; }
        ctx.stroke();
      }
      // Surya
      const S = P([0, 0, 0]);
      if (S) {
        const rr = Math.max(3, (0.11 / S[2]) * F);
        const g = ctx.createRadialGradient(S[0], S[1], rr * 0.6, S[0], S[1], rr * 4);
        g.addColorStop(0, "rgba(255,214,150,0.22)"); g.addColorStop(1, "rgba(255,214,150,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(S[0], S[1], rr * 4, 0, 7); ctx.fill();
        ctx.fillStyle = "#FFE9C4"; ctx.beginPath(); ctx.arc(S[0], S[1], rr, 0, 7); ctx.fill();
      }
      // grahas, far to near
      const drawn = bodies.map((b) => ({ b, s: P(b.pos) })).filter((x) => x.s).sort((a, z) => z.s![2] - a.s![2]);
      const labA = win(t, 0.7, 1.6) * (1 - win(t, 3.6, 4.2));
      const boxes: [number, number, number, number][] = [];
      for (const { b, s } of drawn) {
        const [x, y, z] = s!;
        const rad = Math.max(b.n === "Earth" ? 2.6 : 1.9, (SIZE[b.n] / z) * F);
        if (b.n === "Saturn") {
          ctx.strokeStyle = `rgba(${TONE.Saturn},.55)`; ctx.lineWidth = Math.max(0.6, rad * 0.18);
          ctx.beginPath(); ctx.ellipse(x, y, rad * 2.2, rad * 0.7, -0.35, 0, 7); ctx.stroke();
        }
        if (b.n === "Earth" && rad > 8) {
          // lit crescent: the Sun-facing side bone, the night side dark with city lights
          const toSun = S ? Math.atan2(S[1] - y, S[0] - x) : -Math.PI / 2;
          ctx.fillStyle = "#0B0E16"; ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fill();
          ctx.save(); ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.clip();
          ctx.fillStyle = `rgba(${TONE.Earth},.9)`;
          ctx.beginPath(); ctx.arc(x + Math.cos(toSun) * rad * 0.55, y + Math.sin(toSun) * rad * 0.55, rad, 0, 7); ctx.fill();
          ctx.fillStyle = "#0B0E16";
          ctx.beginPath(); ctx.arc(x - Math.cos(toSun) * rad * 0.1, y - Math.sin(toSun) * rad * 0.1, rad * 0.98, 0, 7); ctx.fill();
          ctx.fillStyle = "rgba(255,196,120,.75)";
          for (let i = 0; i < (rad > 24 ? 26 : 0); i++) {
            const a = rnd2(i) * 6.283, d = Math.sqrt(rnd2(i + 99)) * rad * 0.85;
            const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
            if (Math.cos(a - toSun) * d < rad * 0.25) ctx.fillRect(px, py, 1.3, 1.3);
          }
          ctx.restore();
          ctx.strokeStyle = `rgba(${TONE.Earth},.35)`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, rad + 2, 0, 7); ctx.stroke();
        } else {
          ctx.fillStyle = `rgb(${TONE[b.n]})`; ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fill();
        }
        const a = b.n === "Earth" ? win(t, 0.7, 1.6) * (1 - win(t, 5.2, 5.8)) : labA;
        if (a > 0.01) {
          ctx.globalAlpha = a;
          ctx.font = `500 9px ${fMono}`; const bw = Math.max(ctx.measureText(b.sub).width, b.label.length * 8) + 4;
          const right = x > w - 120;
          ctx.textAlign = right ? "right" : "left";
          const lx = x + (right ? -1 : 1) * (rad + 8);
          let ly = y, k = 0;
          const hit = (yy: number) => boxes.some(([x0, y0, x1, y1]) => !(lx + (right ? -bw : 0) > x1 || lx + (right ? 0 : bw) < x0 || yy - 14 > y1 || yy + 14 < y0));
          while (hit(ly) && k < 8) { k++; ly = y + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 29; }
          boxes.push([lx + (right ? -bw : 0), ly - 14, lx + (right ? 0 : bw), ly + 14]);
          if (ly !== y) { ctx.strokeStyle = "rgba(237,233,225,.3)"; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(x + (right ? -rad : rad), y); ctx.lineTo(lx - (right ? -2 : 2), ly - 6); ctx.stroke(); }
          ctx.fillStyle = "#EDE9E1"; ctx.font = `400 15px ${fDisplay}`; ctx.fillText(b.label, lx, ly - 2);
          ctx.fillStyle = "rgba(237,233,225,.72)"; ctx.font = `500 9px ${fMono}`; ctx.fillText(b.sub, lx, ly + 11);
          ctx.globalAlpha = 1;
        }
      }
      // vignette + fades
      const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
      vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.55)");
      ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
      const black = Math.max(1 - win(t, 0, 1.0), win(t, 6.0, SOLAR_TOTAL));
      if (black > 0) { ctx.fillStyle = `rgba(4,5,10,${clamp(black)})`; ctx.fillRect(0, 0, w, h); }
      if (cap.current) {
        const a1 = win(t, 0.9, 1.8) * (1 - win(t, 3.4, 3.9)), a2 = win(t, 4.0, 4.6) * (1 - win(t, 5.6, 6.0));
        const [l1, l2] = cap.current.children as unknown as HTMLElement[];
        l1.style.opacity = String(a1); l2.style.opacity = String(a2);
      }
    }

    let t0 = performance.now();
    const loop = (now: number) => {
      if (dead) return;
      const t = (now - t0) / 1000;
      draw(Math.min(t, SOLAR_TOTAL));
      if (t >= SOLAR_TOTAL) { finish(); return; }
      raf = requestAnimationFrame(loop);
    };
    let timer = 0;
    if (tier === "static") { draw(2); if (cap.current) (cap.current.children[0] as HTMLElement).style.opacity = "1"; timer = window.setTimeout(finish, 1800); }
    else { t0 = performance.now(); raf = requestAnimationFrame(loop); }
    return () => { dead = true; cancelAnimationFrame(raf); clearTimeout(timer); ro.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={className} style={{ position: "absolute", inset: 0, zIndex: 5, background: "#04050A" }}>
      <canvas ref={cv} aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
      <div ref={cap} style={{ position: "absolute", left: 0, right: 0, bottom: "calc(96px + env(safe-area-inset-bottom))", textAlign: "center", padding: "0 24px", pointerEvents: "none" }}>
        <p className="f-title f-title--m" style={{ opacity: 0 }}>The solar system, <em>tonight.</em></p>
        <p className="f-title f-title--m" style={{ opacity: 0 }}>Now, <em>your</em> corner of Prithvi.</p>
      </div>
      <p className="sr-only">{sr}</p>
      <button type="button" onClick={fire} className="f-cap f-cap--bright" style={{ position: "absolute", right: 16, bottom: "calc(24px + env(safe-area-inset-bottom))", minHeight: 44, padding: "0 4px" }}>
        Skip ↦
      </button>
    </div>
  );
}

const rnd2 = (i: number) => (((Math.sin(i * 12.9898) * 43758.5453) % 1) + 1) % 1;
