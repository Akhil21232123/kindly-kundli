/**
 * Canvas renderer for the real night sky. Framework-free: SkyStage (React) drives it with one SkyFrame per tick.
 * Layers: sky (stars, Milky Way, constellation lines, ecliptic) · trail (long-exposure star trails, persistent) ·
 * fg (horizon silhouette + city glow, planets + labels, grain, vignette, dim). Stars: d3-celestial (BSD-3), Hipparcos.
 */
import {
  RAD, RASHI, altaz, bvColor, camera, clamp, eclipticPoints, lahiri, project, skyline, type Camera,
} from "./sky-math";

export type Tier = "static" | "lite" | "full";
export type SkyData = { stars: [number, number, number, number][]; mw: [number, number][][]; lines: [number, number][][] };

export type SkyBody = {
  key: string;            // "Moon", "Mars", ... (stable id)
  ra: number; dec: number;
  label?: string;         // big serif line, e.g. "Chandra"
  sub?: string;           // mono caption, e.g. "KANYA 03° · UTTARA PHALGUNI"
  big?: boolean;          // draw as the Moon disc
  tone?: "bone" | "brass";
  side?: "left" | "right"; // label side (default: right unless near the right edge)
};
export type SkyFrame = {
  t: number;              // seconds since the scene started (twinkle, grain)
  lat: number; lst: number;
  cam: { az: number; alt: number; fov: number; cy?: number };
  lines?: number; ecl?: number;      // 0..1 opacity of constellation lines / ecliptic
  ayanamsa?: number; jd?: number;    // for ecliptic rashi labels (sidereal)
  bodies?: SkyBody[]; bodyAlpha?: number;
  trails?: boolean;       // add this frame's motion to the trail layer
  trailFade?: number;     // fade the trail layer by this much (0..1) this frame
  horizon?: boolean;      // rooftop silhouette + city glow (default true). false = transparent Earth: below-horizon sky drawn too
  dim?: number;           // 0..1 darkening over everything (for titles on top)
};

const DATA = new Map<string, Promise<SkyData>>();
export function loadSkyData(tier: Tier): Promise<SkyData> {
  const k = tier === "full" ? "full" : "lite";
  if (!DATA.has(k)) DATA.set(k, fetch(`/sky/sky-${k}.json`).then((r) => {
    if (!r.ok) throw new Error(`sky data ${r.status}`);
    return r.json();
  }));
  return DATA.get(k)!;
}

/** static: reduced motion or Save-Data · lite: ≤4 GB / ≤4 cores · full: everything else. */
export function detectTier(): Tier {
  if (typeof window === "undefined") return "static";
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return "static";
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  if (nav.connection?.saveData) return "static";
  if ((nav.deviceMemory ?? 8) <= 4 || (nav.hardwareConcurrency ?? 8) <= 4) return "lite";
  return "full";
}

const BODY_RGB: Record<string, string> = {
  Moon: "245,243,236", Mars: "226,140,108", Jupiter: "244,232,206", Saturn: "236,220,170",
  Venus: "255,252,240", Mercury: "220,214,200", Sun: "255,230,180",
};
const BRASS = "216,181,106";

export class SkyRenderer {
  readonly el: HTMLElement;
  private cv: HTMLCanvasElement[];
  private sky: CanvasRenderingContext2D; private trail: CanvasRenderingContext2D; private fg: CanvasRenderingContext2D;
  private grain: HTMLCanvasElement;
  private prev: ([number, number] | null)[] | null = null;
  private eclCache: { ay: number; pts: [number, number, number][] } | null = null;
  private slow = 0; private frames = 0;
  w = 0; h = 0; dpr = 1;
  cam!: Camera;
  data: SkyData | null = null;
  tier: Tier;
  /** Set when the frame-time governor demoted a full-tier device. */
  degraded = false;
  /** Canvas cannot read CSS variables: resolve the next/font family stacks once. */
  private fonts = { display: "serif", mono: "monospace" };
  private keepOut: [number, number][] = [];

  constructor(el: HTMLElement, tier: Tier) {
    this.el = el; this.tier = tier;
    this.cv = [0, 1, 2].map(() => {
      const c = document.createElement("canvas");
      c.setAttribute("aria-hidden", "true");
      c.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
      el.appendChild(c);
      return c;
    });
    [this.sky, this.trail, this.fg] = this.cv.map((c) => c.getContext("2d", { alpha: c !== this.cv[0] })!);
    this.grain = document.createElement("canvas");
    this.grain.width = this.grain.height = 256;
    const g = this.grain.getContext("2d")!, img = g.createImageData(256, 256);
    let seed = 7;
    for (let i = 0; i < img.data.length; i += 4) {
      seed = (seed * 16807) % 2147483647;
      const v = (seed / 2147483647) * 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const cs = getComputedStyle(document.documentElement);
    this.fonts = {
      display: cs.getPropertyValue("--nf-display").trim() || "serif",
      mono: cs.getPropertyValue("--nf-mono").trim() || "monospace",
    };
    this.resize();
  }

  resize() {
    const r = this.el.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, this.tier === "full" ? 2 : 1.5);
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    if (w === this.w && h === this.h && dpr === this.dpr) return;
    this.w = w; this.h = h; this.dpr = dpr;
    for (const c of this.cv) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    for (const x of [this.sky, this.trail, this.fg]) x.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.prev = null;
  }

  clearTrails() { this.trail.clearRect(0, 0, this.w, this.h); this.prev = null; }

  /** Frame-time governor: call with each frame's duration; demotes full → lite after sustained slow frames. */
  governor(ms: number) {
    if (this.tier !== "full") return;
    this.frames++;
    if (ms > 28) this.slow++;
    if (this.frames >= 45) {
      if (this.slow > 25) { this.tier = "lite"; this.degraded = true; this.resize(); }
      this.frames = 0; this.slow = 0;
    }
  }

  draw(f: SkyFrame) {
    const D = this.data; if (!D) return;
    const { w, h, sky, fg, trail } = this;
    this.cam = camera(f.cam.az, f.cam.alt, f.cam.fov, w, h, f.cam.cy ?? 0.36);
    const cam = this.cam, lite = this.tier !== "full";
    const P = (ra: number, dec: number) => project(altaz(ra, dec, f.lst, f.lat), cam);

    sky.fillStyle = "#04050A"; sky.fillRect(0, 0, w, h);
    fg.clearRect(0, 0, w, h);

    if (!lite) {
      sky.fillStyle = "rgba(205,210,230,0.028)";
      for (const poly of D.mw) {
        sky.beginPath(); let n = 0, ok = true;
        for (const q of poly) { const s = P(q[0], q[1]); if (!s) { ok = false; break; } n++ ? sky.lineTo(s[0], s[1]) : sky.moveTo(s[0], s[1]); }
        if (ok && n > 2) { sky.closePath(); sky.fill(); }
      }
    }
    if ((f.lines ?? 0) > 0) {
      sky.strokeStyle = `rgba(237,233,225,${0.16 * f.lines!})`; sky.lineWidth = 0.6;
      for (const l of D.lines) {
        sky.beginPath(); let on = false;
        for (const q of l) { const s = P(q[0], q[1]); if (!s) { on = false; continue; } on ? sky.lineTo(s[0], s[1]) : sky.moveTo(s[0], s[1]); on = true; }
        sky.stroke();
      }
    }
    this.keepOut = [];
    for (const b of f.bodies ?? []) if (b.label) { const p = P(b.ra, b.dec); if (p) this.keepOut.push(p); }
    if ((f.ecl ?? 0) > 0) this.drawEcliptic(f, P);

    const minAlt = f.horizon === false ? -90 : -1;
    for (const s of D.stars) {
      const v = altaz(s[0], s[1], f.lst, f.lat); if (v[3] < minAlt) continue;
      const p = project(v, cam); if (!p || p[0] < -5 || p[0] > w + 5 || p[1] < -5 || p[1] > h) continue;
      const ext = clamp(1 - (2.6 / Math.max(0.3, Math.sin(Math.max(v[3], 1) * RAD))) * 0.04);
      const m = s[2], r = Math.max(0.35, (6.1 - m) * 0.42);
      const tw = 0.85 + 0.15 * Math.sin(f.t * 3 + s[0] * 7);
      const a = clamp((6.2 - m) / 4.2) * ext * tw, c = bvColor(s[3]);
      sky.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${a})`;
      sky.beginPath(); sky.arc(p[0], p[1], r, 0, 7); sky.fill();
    }

    // long-exposure trails
    if (f.trailFade) {
      trail.globalCompositeOperation = "destination-out";
      trail.fillStyle = `rgba(0,0,0,${f.trailFade})`; trail.fillRect(0, 0, w, h);
      trail.globalCompositeOperation = "source-over";
    }
    if (f.trails) {
      const lim = lite ? 3.6 : 4.6, curr: ([number, number] | null)[] = [];
      for (const s of D.stars) if (s[2] <= lim) curr.push(P(s[0], s[1]));
      if (this.prev && this.prev.length === curr.length) {
        let i = 0;
        for (const s of D.stars) {
          if (s[2] > lim) continue;
          const a = this.prev[i], b = curr[i]; i++;
          if (!a || !b || Math.hypot(a[0] - b[0], a[1] - b[1]) > 90) continue;
          const c = bvColor(s[3]);
          trail.strokeStyle = `rgba(${c},${clamp((5 - s[2]) / 4) * 0.9})`;
          trail.lineWidth = Math.max(0.5, (5 - s[2]) * 0.35);
          trail.beginPath(); trail.moveTo(a[0], a[1]); trail.lineTo(b[0], b[1]); trail.stroke();
        }
      }
      this.prev = curr;
    } else this.prev = null;

    if (f.horizon !== false) this.drawGround();
    if (f.bodies?.length && (f.bodyAlpha ?? 1) > 0) this.drawBodies(f);

    // grain + vignette + dim
    if (this.tier !== "static") {
      fg.globalAlpha = 0.07; fg.globalCompositeOperation = "overlay";
      const k = Math.floor(f.t * 30), ox = (k * 97) % 256, oy = (k * 61) % 256;
      for (let x = -ox; x < w; x += 256) for (let y = -oy; y < h; y += 256) fg.drawImage(this.grain, x, y);
      fg.globalCompositeOperation = "source-over"; fg.globalAlpha = 1;
    }
    const vg = fg.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.3, w / 2, h * 0.5, Math.max(w, h) * 0.75);
    vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,0.6)");
    fg.fillStyle = vg; fg.fillRect(0, 0, w, h);
    if (f.dim) { fg.fillStyle = `rgba(2,3,6,${clamp(f.dim)})`; fg.fillRect(0, 0, w, h); }
  }

  private drawEcliptic(f: SkyFrame, P: (ra: number, dec: number) => [number, number] | null) {
    const { sky } = this, a = f.ecl!;
    const ay = f.ayanamsa ?? lahiri(f.jd ?? 2461389.5);
    if (!this.eclCache || Math.abs(this.eclCache.ay - ay) > 0.01) this.eclCache = { ay, pts: eclipticPoints(ay, 2) };
    const pts = this.eclCache.pts;
    sky.strokeStyle = `rgba(237,233,225,${0.35 * a})`; sky.setLineDash([2, 4]); sky.lineWidth = 0.8;
    sky.beginPath(); let on = false;
    for (const e of pts) { const s = P(e[0], e[1]); if (!s) { on = false; continue; } on ? sky.lineTo(s[0], s[1]) : sky.moveTo(s[0], s[1]); on = true; }
    sky.stroke(); sky.setLineDash([]);
    sky.font = `500 8.5px ${this.fonts.mono}`; sky.textAlign = "center";
    for (const e of pts) {
      const deg = e[2] % 30, v = altaz(e[0], e[1], f.lst, f.lat);
      if (v[3] < 0 && f.horizon !== false) continue;
      const s = project(v, this.cam); if (!s) continue;
      if (deg === 16 && this.keepOut.every((k) => Math.hypot(k[0] - s[0], k[1] - s[1]) > 140)) { sky.fillStyle = `rgba(237,233,225,${0.6 * a})`; sky.fillText(RASHI[Math.floor(e[2] / 30)].toUpperCase(), s[0], s[1] - 8); }
      else if (deg === 0) {
        sky.strokeStyle = `rgba(237,233,225,${0.5 * a})`;
        sky.beginPath(); sky.moveTo(s[0], s[1] - 5); sky.lineTo(s[0], s[1] + 5); sky.stroke();
      }
    }
  }

  private drawGround() {
    const { fg, cam, h } = this, pts: [number, number][] = [];
    const a0 = Math.atan2(cam.f[0], cam.f[1]) / RAD;
    for (let k = -110; k <= 110; k++) {
      const az = a0 + k, alt = skyline(az);
      const p = project([Math.cos(alt * RAD) * Math.sin(az * RAD), Math.cos(alt * RAD) * Math.cos(az * RAD), Math.sin(alt * RAD)], cam);
      if (p) pts.push(p);
    }
    if (pts.length < 2) return;
    const shape = (dy: number) => {
      fg.beginPath(); fg.moveTo(pts[0][0], h);
      for (const p of pts) fg.lineTo(p[0], p[1] - dy);
      fg.lineTo(pts[pts.length - 1][0], h); fg.closePath();
    };
    fg.fillStyle = "rgba(120,74,38,0.022)";
    for (let k = 10; k >= 1; k--) { shape(k * 7); fg.fill(); }
    shape(0); fg.fillStyle = "#020203"; fg.fill();
    fg.fillStyle = "rgba(255,196,120,0.55)";
    for (let i = 0; i < pts.length; i += 7) if ((i * 13) % 5 === 1) fg.fillRect(pts[i][0], pts[i][1] + 6 + ((i * 3) % 9), 1.6, 1.6);
  }

  private drawBodies(f: SkyFrame) {
    const { fg, w, h, cam } = this, A = f.bodyAlpha ?? 1;
    for (const b of f.bodies!) {
      const v = altaz(b.ra, b.dec, f.lst, f.lat); if (v[3] < 1 && f.horizon !== false) continue;
      const s = project(v, cam); if (!s || s[0] < 10 || s[0] > w - 10 || s[1] < (b.label ? 50 : 20) || s[1] > h - 50) continue;
      const rgb = b.tone === "brass" ? BRASS : BODY_RGB[b.key] ?? "237,233,225";
      const r = b.big ? 7.5 : 2.6;
      fg.globalAlpha = A;
      fg.fillStyle = `rgb(${rgb})`; fg.beginPath(); fg.arc(s[0], s[1], r, 0, 7); fg.fill();
      if (b.big) { fg.strokeStyle = `rgba(${rgb},.35)`; fg.lineWidth = 0.7; fg.beginPath(); fg.arc(s[0], s[1], 13, 0, 7); fg.stroke(); }
      if (b.label || b.sub) {
        fg.font = `400 15px ${this.fonts.display}`; const lw = b.label ? fg.measureText(b.label).width : 0;
        fg.font = `500 9.5px ${this.fonts.mono}`; const sw = b.sub ? fg.measureText(b.sub).width : 0;
        const tw = Math.max(lw, sw);
        let left = b.side ? b.side === "left" : s[0] + 34 + tw > w - 10;
        if (left && s[0] - 34 - tw < 10) left = false;
        if (!left && s[0] + 34 + tw > w - 10 && s[0] - 34 - tw >= 10) left = true;
        const dir = left ? -1 : 1;
        fg.strokeStyle = "rgba(237,233,225,.55)"; fg.lineWidth = 0.7;
        fg.beginPath(); fg.moveTo(s[0] + dir * (r + 3), s[1] - r - 3); fg.lineTo(s[0] + dir * 22, s[1] - 22); fg.lineTo(s[0] + dir * 30, s[1] - 22); fg.stroke();
        fg.textAlign = left ? "right" : "left";
        const x = left ? Math.max(10 + tw, s[0] - 34) : Math.min(w - 10 - tw, s[0] + 34);
        if (b.label) { fg.fillStyle = "#EDE9E1"; fg.font = `400 15px ${this.fonts.display}`; fg.fillText(b.label, x, s[1] - 26); }
        if (b.sub) { fg.fillStyle = "rgba(237,233,225,.8)"; fg.font = `500 9.5px ${this.fonts.mono}`; fg.fillText(b.sub, x, s[1] - 12); }
      }
      fg.globalAlpha = 1;
    }
  }

  /** Flattened copy of the current frame (for share images). */
  snapshot(): HTMLCanvasElement {
    const c = document.createElement("canvas");
    c.width = this.cv[0].width; c.height = this.cv[0].height;
    const x = c.getContext("2d")!;
    for (const l of this.cv) x.drawImage(l, 0, 0);
    return c;
  }

  destroy() { for (const c of this.cv) c.remove(); }
}
