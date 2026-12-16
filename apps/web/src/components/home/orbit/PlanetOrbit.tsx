"use client";
/**
 * The home "service orbit": the four things the site does are four grahas circling Surya. Swipe (or drag, arrow
 * keys, wheel, dots) and the whole system revolves; the planet that reaches the front is the one you're looking at,
 * and the panel below crossfades to it. Tap a planet to bring it round; tap the front one to open it.
 *
 * Motion: while dragging, the orbit follows the finger 1:1; on release a flick carries on with its velocity and a
 * critically damped spring settles on the nearest planet. Autoplay nudges one step every few seconds until touched.
 * Rendering stops off screen / in background tabs. No WebGL → the flat swipe deck. Reduced motion → no spin, no
 * autoplay, instant steps.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { OPEN_FORM_EVENT } from "../events";
import { cardTap, PriceRows, ServiceDeck, type Service } from "../ServiceDeck";
import { OrbitGL, type PlanetSpec } from "./orbit-gl";
import { startNav } from "@/components/ux/NavProgress";

export type OrbitService = Service & { graha: string; grahaDeva: string };

const Q = Math.PI / 2;
const PLANETS: PlanetSpec[] = [
  { kind: 0, a: [0.80, 0.78, 0.74], b: [0.98, 0.95, 0.88], c: [0.46, 0.45, 0.47], rim: [0.75, 0.82, 1.0], size: 0.165, tilt: 0.2, spin: 0.12 },        // Chandra
  { kind: 1, a: [0.78, 0.46, 0.38], b: [0.97, 0.78, 0.6], c: [1.0, 0.93, 0.82], rim: [1.0, 0.62, 0.5], size: 0.17, tilt: -0.15, spin: 0.08 },          // Shukra
  { kind: 2, a: [0.86, 0.72, 0.5], b: [0.62, 0.48, 0.32], c: [0.95, 0.88, 0.7], rim: [0.98, 0.84, 0.55], size: 0.15, tilt: 0.42, spin: 0.18, ring: true }, // Shani
  { kind: 3, a: [0.72, 0.28, 0.14], b: [0.9, 0.5, 0.26], c: [0.36, 0.14, 0.09], rim: [1.0, 0.45, 0.3], size: 0.145, tilt: 0.3, spin: 0.15 },          // Mangal
];
const thetaFor = (i: number) => Q + i * Q;                    // planet i at the front
const indexAt = (t: number) => ((Math.round((t - Q) / Q) % 4) + 4) % 4;

export function PlanetOrbit({ services }: { services: OrbitService[] }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef<(HTMLSpanElement | null)[]>([]);
  const router = useRouter();
  const [gl, setGl] = useState<"pending" | "ok" | "none">("pending");
  const [active, setActive] = useState(0);
  const [gen, setGen] = useState(0);         // bumps after a lost GPU context is restored → set up again
  const st = useRef({ theta: thetaFor(0), vel: 0, target: thetaFor(0), dragging: false, touched: false, visible: false, lastStep: 0, intro: false, slowUntil: 0 });
  const [shown, setShown] = useState(false);
  const activeRef = useRef(0);

  const goTo = useCallback((i: number, user = true) => {
    const s = st.current;
    if (user) s.touched = true;
    // shortest way round to planet i from where we are
    const base = thetaFor(((i % 4) + 4) % 4);
    const k = Math.round((s.theta - base) / (2 * Math.PI));
    s.target = base + k * 2 * Math.PI;
    if (Math.abs(s.target - s.theta) > Math.PI) s.target += s.target > s.theta ? -2 * Math.PI : 2 * Math.PI;
    s.lastStep = performance.now();
  }, []);
  const step = useCallback((d: number, user = true) => goTo(activeRef.current + d, user), [goTo]);

  const open = useCallback((i: number) => {
    const svc = services[i];
    if (svc.href) { startNav(svc.href); router.push(svc.href); } else window.dispatchEvent(new Event(OPEN_FORM_EVENT));
  }, [router, services]);
  // a tapped planet opens its page at once: have every page ready before the tap
  useEffect(() => { services.forEach((s) => { if (s.href) router.prefetch(s.href); }); }, [router, services]);

  useEffect(() => {
    const cv = canvas.current, box = wrap.current;
    if (!cv || !box) return;
    const r = OrbitGL.create(cv, PLANETS);
    if (!r) { setGl("none"); return; }
    setGl("ok");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Sharp on phones too (QA L7); slow frames step it down below.
    let dpr = Math.min(window.devicePixelRatio || 1, 2.5), raf = 0, last = performance.now(), slow = 0, frames = 0;
    const s = st.current;
    const size = () => { const b = box.getBoundingClientRect(); r.resize(b.width, b.height, dpr); };
    size();
    const ro = new ResizeObserver(size); ro.observe(box);

    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      // adaptive quality: if frames run long on this phone, drop to 1x pixels once
      if (++frames > 20 && frames < 160 && dt > 0.026) { if (++slow > 25 && dpr > 1) { dpr = dpr > 1.75 ? 1.5 : 1; slow = 0; size(); } }
      if (!s.dragging) {
        if (reduce) { s.theta = s.target; s.vel = 0; }
        else { // critically damped spring toward the target
          const w = now < s.slowUntil ? 3.6 : 10, acc = -w * w * (s.theta - s.target) - 2 * w * s.vel;
          s.vel += acc * dt; s.theta += s.vel * dt;
          if (Math.abs(s.theta - s.target) < 1e-4 && Math.abs(s.vel) < 1e-3) { s.theta = s.target; s.vel = 0; }
        }
        // autoplay: one planet every 7 s (time to read a panel) while on screen and untouched
        if (!reduce && !s.touched && now - s.lastStep > 7000) step(1, false);
      }
      const t = now / 1000;
      const proj = r.render(s.theta, t, reduce);
      const idx = indexAt(s.theta);
      if (idx !== activeRef.current) { activeRef.current = idx; setActive(idx); }
      proj.forEach((p, i) => {
        const el = labels.current[i]; if (!el) return;
        el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${(p.y + p.r * (PLANETS[i].ring ? 1.25 : 1) + 10).toFixed(1)}px, 0) translateX(-50%)`;
        el.style.opacity = String(p.front < -0.45 ? 0 : (0.6 + 0.4 * p.focus) * Math.min(1, (p.front + 0.45) * 3)); // hidden behind Surya
        el.style.zIndex = String(Math.round(100 - p.depth * 10));
      });
      if (s.visible && document.visibilityState === "visible") raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf && s.visible) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const io = new IntersectionObserver(([e]) => { s.visible = e.isIntersecting; if (s.visible) { s.lastStep = performance.now(); kick(); } }, { rootMargin: "80px" });
    // entrance: the first time the orbit is well into view the system swings in from half a turn away
    const intro = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || s.intro) return;
      s.intro = true; intro.disconnect(); setShown(true);
      if (!reduce && !s.touched) { s.theta = s.target - Math.PI * 1.25; s.vel = 0; s.slowUntil = performance.now() + 2200; }
      kick();
    }, { rootMargin: "0px 0px -22% 0px" });
    intro.observe(box);
    io.observe(box);
    const vis = () => kick();
    document.addEventListener("visibilitychange", vis);
    // phones can drop the GPU context when the app is backgrounded: rebuild once it comes back
    const lost = (e: Event) => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; };
    const restored = () => setGen((g) => g + 1);
    cv.addEventListener("webglcontextlost", lost);
    cv.addEventListener("webglcontextrestored", restored);

    // --- gestures (horizontal drags rotate; vertical drags scroll the page: touch-action pan-y)
    let x0 = 0, y0 = 0, th0 = 0, id = -1, moved = false, samples: [number, number][] = [];
    const k = () => (Math.PI * 1.15) / Math.max(320, box.clientWidth);   // a full-width drag ≈ 1.15π
    const down = (e: PointerEvent) => { if (e.button > 0) return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; th0 = s.theta; moved = false; samples = [[performance.now(), s.theta]]; };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      if (!s.dragging) {
        if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) return;
        s.dragging = true; s.touched = true; moved = true; s.vel = 0;
        try { box.setPointerCapture(id); } catch {}
        box.dataset.drag = "1";
      }
      s.theta = th0 - dx * k();
      const now = performance.now(); samples.push([now, s.theta]); while (samples.length > 2 && now - samples[0][0] > 90) samples.shift();
      kick();
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = -1; delete box.dataset.drag;
      if (s.dragging) {
        s.dragging = false;
        const [t0, a0] = samples[0], [t1, a1] = samples[samples.length - 1];
        const v = t1 > t0 ? ((a1 - a0) / (t1 - t0)) * 1000 : 0;
        s.vel = Math.max(-12, Math.min(12, v));
        const proj = s.theta + s.vel * 0.18;                       // where the flick would carry it
        s.target = Q + Math.round((proj - Q) / Q) * Q;
        s.lastStep = performance.now();
        kick();
        return;
      }
      if (moved) return;
      // tap: front planet opens; any other planet comes to the front
      const b = box.getBoundingClientRect(), px = e.clientX - b.left, py = e.clientY - b.top;
      const hit = r.projected
        .map((p, i) => ({ i, d: Math.hypot(px - p.x, py - p.y) / Math.max(p.r, 22), depth: p.depth }))
        .filter((h) => h.d < 1.25).sort((a, c) => a.depth - c.depth)[0];
      if (!hit) return;
      if (hit.i === activeRef.current) open(hit.i); else goTo(hit.i);
      kick();
    };
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) < 12 || Math.abs(e.deltaX) < Math.abs(e.deltaY)) return;   // only horizontal wheels/trackpads
      e.preventDefault();
      if (performance.now() - s.lastStep < 380) return;
      step(e.deltaX > 0 ? 1 : -1); kick();
    };
    box.addEventListener("pointerdown", down);
    box.addEventListener("pointermove", move);
    box.addEventListener("pointerup", up);
    box.addEventListener("pointercancel", up);
    box.addEventListener("wheel", wheel, { passive: false });
    kick();
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); intro.disconnect();
      document.removeEventListener("visibilitychange", vis);
      cv.removeEventListener("webglcontextlost", lost); cv.removeEventListener("webglcontextrestored", restored);
      box.removeEventListener("pointerdown", down); box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerup", up); box.removeEventListener("pointercancel", up); box.removeEventListener("wheel", wheel);
      r.dispose();
    };
  }, [goTo, open, step, gen]);

  if (gl === "none") return <ServiceDeck services={services} />;

  return (
    <div className="po" onKeyDown={(e) => {
      if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
    }}>
      <div className="po-stage" data-in={shown || undefined} ref={wrap} tabIndex={0} onFocus={() => { st.current.touched = true; }} role="group" aria-roledescription="carousel" aria-label="What AstroApocalypse does: use the arrow keys to turn the orbit">
        <canvas ref={canvas} className="po-canvas" aria-hidden />
        {services.map((s, i) => (
          <span key={s.key} ref={(el) => { labels.current[i] = el; }} className="po-label" data-on={i === active || undefined} aria-hidden>
            <span lang="hi">{s.grahaDeva}</span> {s.graha}
          </span>
        ))}
        <p className="po-hint" aria-hidden>Swipe to turn the sky · tap a planet</p>
      </div>

      <div className="po-panels" onFocus={() => { st.current.touched = true; }}>
        {services.map((s, i) => (
          <article key={s.key} onClick={cardTap} className={`po-panel po-panel--${s.key}`} data-on={i === active || undefined} data-side={i === active ? undefined : ((i - active + 4) % 4) <= 2 ? "next" : "prev"} aria-hidden={i !== active} inert={i !== active}>
            <p className="po-deva" lang="hi">{s.deva}</p>
            <h3 className="po-name">{s.name}</h3>
            <p className="po-line">{s.line}</p>
            <ul className="po-points">{s.points.map((p) => <li key={p}>{p}</li>)}</ul>
            <PriceRows s={s} className="po-price" />
            <div className="po-foot">
              {s.href
                ? <Link href={s.href} className="po-cta">{s.cta} <span aria-hidden>→</span></Link>
                : <button type="button" className="po-cta" onClick={() => window.dispatchEvent(new Event(OPEN_FORM_EVENT))}>{s.cta} <span aria-hidden>→</span></button>}
            </div>
          </article>
        ))}
      </div>

      <div className="po-nav">
        <button type="button" className="po-arrow" aria-label="Previous planet" onClick={() => step(-1)}>←</button>
        <div className="po-dots" role="tablist" aria-label="Choose">
          {services.map((s, i) => (
            <button key={s.key} type="button" role="tab" aria-selected={i === active} aria-label={`${s.name} (${s.graha})`} className="po-dot" onClick={() => goTo(i)}>
              <i className={`po-dot__g po-dot__g--${i}`} /><span aria-hidden="true">{s.short}</span>
            </button>
          ))}
        </div>
        <button type="button" className="po-arrow" aria-label="Next planet" onClick={() => step(1)}>→</button>
      </div>
    </div>
  );
}
