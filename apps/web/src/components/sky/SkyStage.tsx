"use client";
/**
 * <SkyStage>: the real night sky as a full-bleed backdrop, driven by a scene.
 *   live   – tonight's sky over `place`, drifting slowly (landing).
 *   rewind – from whatever is showing, spins the sky back to `birthJd` with long-exposure star trails, then pans to the
 *            focus body (Moon by default) and settles into "still". Per-frame info via onFrame (no React re-render).
 *   still  – the sky at `jd`, camera on the focus body, labels on (Cosmic ID page, share renders).
 *   pair   – two people's bodies on one celestial sphere, framed so both Moons are in shot (pair result).
 * Tiers: static (reduced motion / Save-Data: one frame, no loop), lite (fewer stars, no Milky Way), full.
 * The loop pauses when offscreen or the tab is hidden. Display only: no astrology is computed here.
 * `scrollRewind` (landing, live scene only): scrolling down the first screen turns the real sky back by up to 8 hours
 * (sidereal), with short star trails while it moves: the "rewind" in miniature, driven by the visitor's own thumb.
 */
import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { altaz, clamp, easeInOut, jdFromDate, lstOf, win, RAD } from "./sky-math";
import { SkyRenderer, detectTier, loadSkyData, type SkyBody, type SkyFrame, type Tier } from "./SkyRenderer";

export type Place = { lat: number; lon: number };
export type SkyScene =
  | { kind: "live"; place: Place }
  | { kind: "rewind"; place: Place; birthJd: number; bodies: SkyBody[]; ayanamsa?: number; focus?: string }
  /** `lst`/`lat` come from chart.sky (no birth date needed, so public views never carry one). */
  | { kind: "still"; lat: number; lst: number; bodies: SkyBody[]; ayanamsa?: number; focus?: string; lines?: boolean }
  | { kind: "pair"; lat: number; a: SkyBody[]; b: SkyBody[]; ayanamsa?: number; jd?: number };

export type SkyPhase = "live" | "rewinding" | "arrived" | "focused" | "still" | "pair";
export type SkyFrameInfo = { phase: SkyPhase; jd: number; progress: number; belowHorizon: boolean; tier: Tier };
export type SkyStageHandle = { snapshot: () => HTMLCanvasElement | null; tier: () => Tier };

/** Rewind timings (s). Exported so overlays can sync captions. */
export const REWIND = { spinEnd: 5.2, arrive: 5.5, panStart: 6.1, panEnd: 8.7 } as const;

type Cam = { az: number; alt: number; fov: number };
const baseCam = (w: number, h: number): Cam => (w > h ? { az: 8, alt: 46, fov: 128 } : { az: 8, alt: 70, fov: 92 });

function aim(b: SkyBody | undefined, lst: number, lat: number, w: number, h: number): { cam: Cam; below: boolean } {
  const base = baseCam(w, h);
  if (!b) return { cam: base, below: false };
  const v = altaz(b.ra, b.dec, lst, lat);
  const below = v[3] < 3;
  return { cam: { az: v[4], alt: below ? v[3] : Math.min(v[3], 46) - 6, fov: w > h ? 104 : 70 }, below };
}

/**
 * `lift` (0..1): when a title card covers the middle of the screen, glide the sky up so the focus body sits above it
 * and hide the body labels (QA v4 S5). Changing it does not restart the scene.
 */
export function SkyStage({ scene, onFrame, className, ref, dim = 0, lift = 0, scrollRewind = false }: {
  scene: SkyScene; onFrame?: (i: SkyFrameInfo) => void; className?: string; ref?: Ref<SkyStageHandle>; dim?: number; lift?: number; scrollRewind?: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  const R = useRef<SkyRenderer | null>(null);
  const sceneRef = useRef(scene); const frameCb = useRef(onFrame); const dimRef = useRef(dim);
  const liftRef = useRef(lift); const liftNow = useRef(lift);
  const rewRef = useRef(scrollRewind); const rew = useRef({ want: 0, now: 0 });
  rewRef.current = scrollRewind;
  const st = useRef({ t0: 0, lst: 0, cam: null as Cam | null, kick: () => {} });
  frameCb.current = onFrame; dimRef.current = dim; liftRef.current = lift;
  useEffect(() => { st.current.kick(); }, [lift]);

  useImperativeHandle(ref, () => ({ snapshot: () => R.current?.snapshot() ?? null, tier: () => R.current?.tier ?? "static" }), []);

  // renderer + loop (once)
  useEffect(() => {
    const el = host.current!; const tier = detectTier();
    const r = new SkyRenderer(el, tier); R.current = r;
    let raf = 0, visible = true, dead = false, last = performance.now();
    const ro = new ResizeObserver(() => { r.resize(); if (r.tier === "static") frame(performance.now()); });
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; schedule(); }, { threshold: 0 });
    io.observe(el);
    const onVis = () => schedule();
    document.addEventListener("visibilitychange", onVis);
    const onScroll = () => {
      if (!rewRef.current || r.tier === "static") return;
      const f = clamp(window.scrollY / Math.max(1, window.innerHeight), 0, 1);
      rew.current.want = f * f * (3 - 2 * f);
      schedule();
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    let lastDraw = 0;
    // phones: calm scenes at ~15 fps (the drift is slow; this keeps scrolling smooth on mid-range Android, 25 Dec)
    const calmMs = window.matchMedia?.("(pointer: coarse)").matches ? 66 : 41;
    function frame(now: number) {
      raf = 0;
      if (dead || !r.data) return;
      // Calm scenes (live drift, still, pair) don't need 60 fps: ~24 fps halves the CPU. Rewinds and lifts run full.
      const sc = sceneRef.current, tt = (now - st.current.t0) / 1000;
      const rw = rew.current, turning = Math.abs(rw.want - rw.now) > 0.0008;
      const busy = (sc.kind === "rewind" && tt < REWIND.panEnd + 1.5) || Math.abs(liftRef.current - liftNow.current) > 0.002 || turning;
      if (!busy && now - lastDraw < calmMs) { schedule(); return; }
      lastDraw = now;
      r.governor(now - last); last = now;
      const t = (now - st.current.t0) / 1000;
      const out = compute(sceneRef.current, t, r, st.current);
      out.frame.dim = Math.max(out.frame.dim ?? 0, dimRef.current);
      if (sc.kind === "live" && rewRef.current && (rw.now > 0.0005 || turning)) {
        const before = rw.now;
        rw.now += (rw.want - rw.now) * 0.12;
        out.frame.lst = (out.frame.lst - rw.now * 120 + 720) % 360;
        const moving = Math.abs(rw.now - before) > 0.0004;
        out.frame.trails = moving; out.frame.trailFade = moving ? 0.12 : 0.2;
      }
      liftNow.current = r.tier === "static" ? liftRef.current : liftNow.current + (liftRef.current - liftNow.current) * 0.06;
      if (liftNow.current > 0.001) {
        const k = liftNow.current;
        out.frame.cam = { ...out.frame.cam, cy: (out.frame.cam.cy ?? 0.36) - 0.12 * k };
        if (k > 0.3 && out.frame.bodies) out.frame.bodies = out.frame.bodies.map((b) => ({ ...b, label: undefined, sub: undefined }));
        if (k > 0.3) out.frame.rashiLabels = false; // zodiac names would show through the title card
      }
      r.draw(out.frame);
      frameCb.current?.({ ...out.info, tier: r.tier });
      if (out.done && r.tier === "static") return;
      if (Math.abs(liftRef.current - liftNow.current) > 0.002) { schedule(); return; }
      schedule();
    }
    function schedule() {
      if (raf || dead || !visible || document.hidden || r.tier === "static") return;
      raf = requestAnimationFrame(frame);
    }
    st.current.kick = () => { if (r.tier === "static") frame(performance.now()); else schedule(); };
    loadSkyData(tier).then((d) => { if (dead) return; r.data = d; st.current.t0 = performance.now(); st.current.kick(); }).catch(() => {});
    return () => { dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener("visibilitychange", onVis); window.removeEventListener("scroll", onScroll); r.destroy(); R.current = null; };
  }, []);

  // scene change: restart the clock from the current view (so rewind continues from live)
  useEffect(() => {
    sceneRef.current = scene;
    st.current.t0 = performance.now();
    R.current?.clearTrails();
    st.current.kick();
  }, [scene]);

  // one screen tall and sticky (film.css .sky-host), never the whole scene: on phones the home scene and the long
  // reading pages are several screens tall, and three canvases that size made every frame slow (25 Dec)
  return <div ref={host} className={`sky-host${className ? ` ${className}` : ""}`} aria-hidden="true" />;
}

function compute(s: SkyScene, t: number, r: SkyRenderer, mem: { lst: number; cam: Cam | null }): { frame: SkyFrame; info: Omit<SkyFrameInfo, "tier">; done: boolean } {
  const { w, h } = r, still = r.tier === "static";
  const nowJd = jdFromDate(new Date());
  if (s.kind === "live") {
    const lst = lstOf(nowJd, s.place.lon) + (still ? 0 : t * 0.35);
    const cam = baseCam(w, h);
    mem.lst = lst; mem.cam = cam;
    return { frame: { t, lat: s.place.lat, lst, cam }, info: { phase: "live", jd: nowJd, progress: 1, belowHorizon: false }, done: true };
  }
  if (s.kind === "rewind" || s.kind === "still") {
    const jd = s.kind === "rewind" ? s.birthJd : nowJd;
    const lat = s.kind === "rewind" ? s.place.lat : s.lat;
    const lb = s.kind === "rewind" ? lstOf(jd, s.place.lon) : s.lst;
    const focus = s.bodies.find((b) => b.key === (s.focus ?? "Moon")) ?? s.bodies.find((b) => b.big);
    const target = aim(focus, lb, lat, w, h);
    const settled = (tt: number) => {
      const k = win(tt, 0, 40), cam = { ...target.cam, az: target.cam.az + Math.sin(k * Math.PI) * 4, fov: target.cam.fov - k * 3 };
      return cam;
    };
    const common = { lat, ayanamsa: s.ayanamsa, jd: s.kind === "rewind" ? jd : undefined, horizon: !target.below, bodies: s.bodies };
    if (s.kind === "still" || still) {
      const cam = still ? target.cam : settled(t);
      return {
        frame: { ...common, t, lst: lb, cam, lines: s.kind === "still" && s.lines === false ? 0 : 1, ecl: 1, bodyAlpha: 1 },
        info: { phase: s.kind === "still" ? "still" : "focused", jd, progress: 1, belowHorizon: target.below }, done: true,
      };
    }
    // rewind
    const place = (s as Extract<SkyScene, { kind: "rewind" }>).place;
    const from = mem.cam ?? baseCam(w, h), lst0 = mem.lst || lstOf(nowJd, place.lon);
    const rew = easeInOut(win(t, 0, REWIND.spinEnd));
    const delta = ((((lst0 - lb) % 360) + 360) % 360);
    const lst = lb + (1 - rew) * (3 * 360 + delta);
    const pan = easeInOut(win(t, REWIND.panStart, REWIND.panEnd));
    const dAz = ((target.cam.az - from.az + 540) % 360) - 180;
    let cam: Cam = { az: from.az + dAz * pan, alt: from.alt + (target.cam.alt - from.alt) * pan, fov: from.fov + (target.cam.fov - from.fov) * pan };
    if (t > REWIND.panEnd) { const c = settled(t - REWIND.panEnd); cam = c; }
    const phase: SkyPhase = t < REWIND.spinEnd ? "rewinding" : t < REWIND.panEnd ? "arrived" : "focused";
    const jdNow = nowJd + (jd - nowJd) * easeInOut(win(t, 0.2, REWIND.spinEnd));
    const trails = t < REWIND.spinEnd + 0.2;
    return {
      frame: {
        ...common, t, lst, cam, trails, trailFade: trails ? 0.045 : 0.09,
        horizon: pan > 0.5 ? !target.below : true,
        lines: win(t, REWIND.panStart + 0.8, REWIND.panEnd), ecl: win(t, REWIND.panStart + 1.2, REWIND.panEnd + 0.2),
        bodyAlpha: win(t, REWIND.panStart + 1.4, REWIND.panEnd + 0.2),
      },
      info: { phase, jd: jdNow, progress: clamp(t / REWIND.panEnd), belowHorizon: target.below }, done: false,
    };
  }
  // pair: put both Moons in shot on one celestial sphere
  const mA = s.a.find((b) => b.big) ?? s.a[0], mB = s.b.find((b) => b.big) ?? s.b[0];
  const x = Math.cos(mA.ra * RAD) + Math.cos(mB.ra * RAD), y = Math.sin(mA.ra * RAD) + Math.sin(mB.ra * RAD);
  const lst = (Math.atan2(y, x) / RAD + 360) % 360 + (still ? 0 : Math.sin(t * 0.04) * 2);
  const va = altaz(mA.ra, mA.dec, lst, s.lat), vb = altaz(mB.ra, mB.dec, lst, s.lat);
  const mid = altaz(...midRaDec(mA, mB), lst, s.lat);
  const sep = Math.acos(clamp(va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2], -1, 1)) / RAD;
  // Far-apart Moons (e.g. Kanya × Kumbha, ~150°) can't both sit above one horizon: open the ground and widen the lens.
  const below = Math.min(va[3], vb[3]) < 3 || sep > 100;
  const portrait = h > w;
  const cam = { az: mid[4], alt: below ? mid[3] : Math.max(mid[3] - 4, 12), fov: clamp(sep * (portrait ? 1.9 : 1.4) + 36, w > h ? 100 : 70, 178) };
  // label each Moon on its outer side so the two captions never collide
  const rel = (v: number[]) => ((v[4] - mid[4] + 540) % 360) - 180;
  const aLeft = rel(va) < rel(vb);
  const side = (list: SkyBody[], left: boolean) => list.map((b) => (b.label ? { ...b, side: left ? ("left" as const) : ("right" as const) } : b));
  return {
    frame: { t, lat: s.lat, lst, cam, horizon: !below, lines: 0.8, ecl: 1, ayanamsa: s.ayanamsa, jd: s.jd, bodies: [...side(s.a, aLeft), ...side(s.b, !aLeft)], bodyAlpha: 1 },
    info: { phase: "pair", jd: s.jd ?? nowJd, progress: 1, belowHorizon: below }, done: true,
  };
}

function midRaDec(a: SkyBody, b: SkyBody): [number, number] {
  const v = (x: SkyBody) => [Math.cos(x.dec * RAD) * Math.cos(x.ra * RAD), Math.cos(x.dec * RAD) * Math.sin(x.ra * RAD), Math.sin(x.dec * RAD)];
  const p = v(a), q = v(b), m = [p[0] + q[0], p[1] + q[1], p[2] + q[2]];
  const n = Math.hypot(m[0], m[1], m[2]) || 1;
  return [(Math.atan2(m[1], m[0]) / RAD + 360) % 360, Math.asin(m[2] / n) / RAD];
}
