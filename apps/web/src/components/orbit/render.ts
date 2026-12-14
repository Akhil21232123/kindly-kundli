/**
 * Canvas renderer for Last Orbit, design v3 "Instrument": ink line art on paper, like a plotted orbital diagram.
 * Orbits are hairlines, the planet and debris are ink outlines, the player is the one --signal body.
 * Reads SimState, never writes it. Uses Math.random freely: everything here is cosmetic and outside the
 * deterministic simulation (gameplay lives in lib/orbit/sim.ts and is unchanged).
 */
import {
  MASCOT_R, ORBIT_R, PLANET_R, SPAWN_R, VIEW_R, WARN_TICKS, RAGE_TICKS,
  type Debris, type SimEvent, type SimState,
} from "@/lib/orbit/sim";
import { P, alpha } from "@/lib/palette";

export type Look = {
  hat: string; trail: string; skin: string; signHue: number | null;
  weather: Set<string>; reducedMotion: boolean;
};
type Particle = { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number; line: boolean };
type Popup = { x: number; y: number; text: string; life: number; color: string };

const RASHI = ["MESHA", "VRISHABHA", "MITHUNA", "KARKA", "SIMHA", "KANYA", "TULA", "VRISHCHIKA", "DHANU", "MAKARA", "KUMBHA", "MEENA"];

/** Resolved font stacks from the page (next/font family names), for canvas text. */
export function canvasFonts() {
  if (typeof document === "undefined") return { mono: "ui-monospace, monospace", display: "Arial Narrow, sans-serif" };
  const cs = getComputedStyle(document.documentElement);
  return {
    mono: cs.getPropertyValue("--font-mono").trim() || "ui-monospace, monospace",
    display: cs.getPropertyValue("--font-display").trim() || "Arial Narrow, sans-serif",
  };
}

export class Fx {
  particles: Particle[] = [];
  popups: Popup[] = [];
  trail: { x: number; y: number }[] = [];
  shake = 0;
  flash = 0;
  flashColor: string = P.ink;
  impactGlow = 0;
  cracks: { a: number; len: number }[] = [];
  banner: { text: string; life: number } | null = null;
  reset() {
    this.particles = []; this.popups = []; this.trail = []; this.shake = 0; this.flash = 0; this.impactGlow = 0; this.cracks = []; this.banner = null;
  }
  burst(x: number, y: number, n: number, color: string, speed = 3, size = 3) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = (0.3 + Math.random()) * speed;
      const life = 25 + Math.random() * 25;
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, max: life, color, size: size * (0.5 + Math.random()), line: Math.random() < 0.5 });
    }
    if (this.particles.length > 500) this.particles.splice(0, this.particles.length - 500);
  }
  onEvents(ev: SimEvent[], reduced: boolean) {
    for (const e of ev) {
      switch (e.t) {
        case "near":
          this.popups.push({ x: e.x, y: e.y, text: `+${e.pts} CLOSE`, life: 50, color: P.ink });
          this.burst(e.x, e.y, 8, P.ink, 2, 2);
          break;
        case "smash":
          this.popups.push({ x: e.x, y: e.y, text: `+${e.pts} SMASH`, life: 45, color: P.signalInk });
          this.burst(e.x, e.y, 22, P.signal, 4, 3.5);
          if (!reduced) this.shake = Math.max(this.shake, 6);
          break;
        case "impact":
          this.burst(e.x, e.y, 10, P.ink, 2.2, 2.5);
          this.impactGlow = 1;
          if (this.cracks.length < 9) this.cracks.push({ a: Math.atan2(e.y, e.x), len: 0.35 + Math.random() * 0.45 });
          if (!reduced) this.shake = Math.max(this.shake, 2.5);
          break;
        case "rage":
          this.banner = { text: "COSMIC RAGE", life: 70 }; this.flash = 0.35; this.flashColor = P.signal;
          if (!reduced) this.shake = Math.max(this.shake, 8);
          break;
        case "crateSpawn":
          this.popups.push({ x: e.x, y: e.y - 18, text: "CRATE", life: 60, color: P.ink });
          break;
        case "crate":
          this.burst(e.x, e.y, 26, P.ink, 3, 3);
          this.flash = 0.25; this.flashColor = P.ink;
          break;
        case "death":
          this.burst(e.x, e.y, 60, P.ink, 5, 4.5);
          this.burst(e.x, e.y, 30, P.signal, 3, 3);
          this.flash = 0.5; this.flashColor = P.ink;
          if (!reduced) this.shake = 16;
          break;
      }
    }
  }
}

export class Renderer {
  ctx: CanvasRenderingContext2D;
  w = 0; h = 0; dpr = 1; cx = 0; cy = 0; scale = 1;
  bg: HTMLCanvasElement | null = null;
  t = 0;
  cyFrac = 0.4;
  fonts = canvasFonts();
  constructor(public canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext("2d", { alpha: false })!;
  }

  resize(cssW: number, cssH: number) {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = cssW; this.h = cssH;
    this.canvas.width = Math.round(cssW * this.dpr);
    this.canvas.height = Math.round(cssH * this.dpr);
    this.canvas.style.width = cssW + "px";
    this.canvas.style.height = cssH + "px";
    this.fonts = canvasFonts();
    this.recenter();
  }

  recenter() {
    this.cx = this.w / 2;
    this.cy = this.h * this.cyFrac + 10;
    this.scale = Math.min(this.w / 2, (this.h - 140) / 2) / VIEW_R;
    this.buildBg();
  }

  /** Static plot: paper, faint column grid, polar grid (30° sectors, labelled), degree ring. Rebuilt on resize/recenter. */
  private buildBg() {
    if (!this.w || !this.h) return;
    const c = this.bg ?? document.createElement("canvas");
    c.width = this.canvas.width; c.height = this.canvas.height;
    const g = c.getContext("2d")!;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.fillStyle = P.paper; g.fillRect(0, 0, this.w, this.h);
    // column grid
    g.strokeStyle = alpha(P.ink, 0.06); g.lineWidth = 1;
    const cols = this.w < 700 ? 4 : 12, step = this.w / cols;
    for (let i = 1; i < cols; i++) { g.beginPath(); g.moveTo(Math.round(i * step) + 0.5, 0); g.lineTo(Math.round(i * step) + 0.5, this.h); g.stroke(); }
    // polar grid
    const s = this.scale, cx = this.cx, cy = this.cy;
    g.strokeStyle = P.rule;
    for (const r of [PLANET_R + 18, 140, VIEW_R - 6]) { g.beginPath(); g.arc(cx, cy, r * s, 0, Math.PI * 2); g.stroke(); }
    const R = (VIEW_R - 6) * s;
    for (let k = 0; k < 12; k++) {
      const a = Math.PI + (k * Math.PI) / 6; // 0° Mesha at 9 o'clock, counter-clockwise (same as the ZodiacWheel)
      g.beginPath(); g.moveTo(cx + Math.cos(a) * (PLANET_R + 18) * s, cy - Math.sin(a) * (PLANET_R + 18) * s); g.lineTo(cx + Math.cos(a) * R, cy - Math.sin(a) * R); g.stroke();
      const m = a + Math.PI / 12;
      g.save();
      g.translate(cx + Math.cos(m) * (R - 9), cy - Math.sin(m) * (R - 9));
      let rot = -m + Math.PI / 2;
      rot = Math.atan2(Math.sin(rot), Math.cos(rot)); if (rot > Math.PI / 2 || rot < -Math.PI / 2) rot += Math.PI;
      g.rotate(rot);
      g.fillStyle = P.ink3; g.font = `500 9px ${this.fonts.mono}`; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(RASHI[k], 0, 0);
      g.restore();
    }
    // degree ticks on the outer ring
    g.strokeStyle = alpha(P.ink, 0.35);
    for (let d = 0; d < 360; d += 5) {
      const a = Math.PI + (d * Math.PI) / 180, len = d % 30 === 0 ? 10 : 4;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * R, cy - Math.sin(a) * R); g.lineTo(cx + Math.cos(a) * (R + len), cy - Math.sin(a) * (R + len)); g.stroke();
    }
    // crosshair through the planet
    g.strokeStyle = P.rule; g.setLineDash([2, 6]);
    g.beginPath(); g.moveTo(cx - R, cy); g.lineTo(cx + R, cy); g.moveTo(cx, cy - R); g.lineTo(cx, cy + R); g.stroke();
    g.setLineDash([]);
    this.bg = c;
  }

  // world -> screen
  sx = (x: number) => this.cx + x * this.scale;
  sy = (y: number) => this.cy + y * this.scale;

  draw(s: SimState | null, fx: Fx, look: Look, opts: { idleTheta?: number; dead?: boolean }) {
    const { ctx } = this;
    this.t++;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.globalAlpha = 1;
    if (this.bg && this.bg.width > 0 && this.bg.height > 0) ctx.drawImage(this.bg, 0, 0, this.w, this.h);
    else { ctx.fillStyle = P.paper; ctx.fillRect(0, 0, this.w, this.h); }

    if (look.weather.has("venus")) { ctx.fillStyle = alpha(P.signal, 0.035); ctx.fillRect(0, 0, this.w, this.h); }
    if (s?.effect === "disco" && Math.floor(this.t / 8) % 2) { ctx.fillStyle = alpha(P.ink, 0.05); ctx.fillRect(0, 0, this.w, this.h); }

    // shake
    let ox = 0, oy = 0;
    if (fx.shake > 0 && !look.reducedMotion) { ox = (Math.random() - 0.5) * fx.shake; oy = (Math.random() - 0.5) * fx.shake; }
    fx.shake *= 0.86; if (fx.shake < 0.2) fx.shake = 0;
    ctx.save();
    ctx.translate(ox, oy);

    this.drawOrbitRing(s, look);
    this.drawPlanet(s, fx, look);
    if (s) {
      if (s.crate) this.drawCrate(s.crate.x, s.crate.y, s.crate.wobble);
      for (const d of s.debris) this.drawDebris(d, look);
    }
    // player
    const theta = s ? s.theta : (opts.idleTheta ?? 0);
    const mx = ORBIT_R * Math.cos(theta), my = ORBIT_R * Math.sin(theta);
    if (!opts.dead) {
      fx.trail.push({ x: mx, y: my });
      if (fx.trail.length > 16) fx.trail.shift();
      this.drawTrail(fx, look, s);
      this.drawPlayer(mx, my, theta, s, look);
    } else if (fx.trail.length) fx.trail.shift();

    // particles (ink specks and short strokes) + popups (mono)
    for (const p of fx.particles) {
      p.x += p.vx; p.y += p.vy; p.vx *= 0.96; p.vy *= 0.96; p.life--;
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      const x = this.sx(p.x), y = this.sy(p.y);
      if (p.line) {
        ctx.strokeStyle = p.color; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - p.vx * 2.5, y - p.vy * 2.5); ctx.stroke();
      } else { ctx.fillStyle = p.color; ctx.fillRect(x - p.size / 2, y - p.size / 2, p.size, p.size); }
    }
    ctx.globalAlpha = 1;
    fx.particles = fx.particles.filter((p) => p.life > 0);
    ctx.textAlign = "center";
    ctx.font = `500 11px ${this.fonts.mono}`;
    for (const p of fx.popups) {
      p.life--; p.y -= 0.6;
      ctx.globalAlpha = Math.min(1, p.life / 20);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, this.sx(p.x), this.sy(p.y) - 30);
    }
    ctx.globalAlpha = 1;
    fx.popups = fx.popups.filter((p) => p.life > 0);
    ctx.restore();

    if (s && s.rage > 0) {
      // flat signal frame while raging
      ctx.strokeStyle = Math.floor(this.t / 10) % 2 ? P.signal : alpha(P.signal, 0.55); ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, this.w - 6, this.h - 6);
    }
    if (s && s.slow > 0) { ctx.fillStyle = alpha(P.ink, 0.04); ctx.fillRect(0, 0, this.w, this.h); }
    if (fx.flash > 0) {
      ctx.fillStyle = alpha(fx.flashColor, fx.flash * (look.reducedMotion ? 0.4 : 1) * 0.45);
      ctx.fillRect(0, 0, this.w, this.h);
      fx.flash *= 0.85; if (fx.flash < 0.02) fx.flash = 0;
    }
    if (s) this.drawWarnings(s);
    if (fx.banner) {
      fx.banner.life--;
      ctx.globalAlpha = Math.min(1, fx.banner.life / 15);
      const y = this.cy - ORBIT_R * this.scale - 56;
      ctx.font = `800 34px ${this.fonts.display}`;
      const w = ctx.measureText(fx.banner.text).width + 28;
      ctx.fillStyle = P.signal; ctx.fillRect(this.cx - w / 2, y - 30, w, 42);
      ctx.textAlign = "center"; ctx.fillStyle = P.ink;
      ctx.fillText(fx.banner.text, this.cx, y + 2);
      ctx.globalAlpha = 1;
      if (fx.banner.life <= 0) fx.banner = null;
    }
  }

  private drawOrbitRing(s: SimState | null, look: Look) {
    const { ctx } = this;
    const r = ORBIT_R * this.scale;
    ctx.save();
    ctx.strokeStyle = s && s.rage > 0 ? P.signal : P.ink;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 5]);
    ctx.lineDashOffset = look.reducedMotion ? 0 : -this.t * 0.4 * (s?.dir ?? 1);
    ctx.beginPath(); ctx.arc(this.cx, this.cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    // 10° ticks inside the orbit
    ctx.strokeStyle = alpha(P.ink, 0.5);
    for (let d = 0; d < 360; d += 10) {
      const a = (d * Math.PI) / 180, len = d % 90 === 0 ? 7 : 3;
      ctx.beginPath(); ctx.moveTo(this.cx + Math.cos(a) * r, this.cy + Math.sin(a) * r); ctx.lineTo(this.cx + Math.cos(a) * (r - len), this.cy + Math.sin(a) * (r - len)); ctx.stroke();
    }
    ctx.restore();
  }

  private drawPlanet(s: SimState | null, fx: Fx, look: Look) {
    const { ctx } = this;
    const r = PLANET_R * this.scale;
    fx.impactGlow *= 0.92;
    const inverted = s?.effect === "disco" || look.skin === "skin:disco";
    const fg = inverted ? P.paper : P.ink, bgc = inverted ? P.ink : P.paper;
    ctx.fillStyle = bgc;
    ctx.beginPath(); ctx.arc(this.cx, this.cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 1.8; ctx.strokeStyle = fx.impactGlow > 0.1 ? P.signal : P.ink;
    ctx.stroke();

    ctx.save();
    ctx.beginPath(); ctx.arc(this.cx, this.cy, r, 0, Math.PI * 2); ctx.clip();
    ctx.strokeStyle = alpha(fg, 0.55); ctx.lineWidth = 1;
    // latitude bands (technical-drawing ellipses) and a meridian
    for (let i = -2; i <= 2; i++) {
      const yy = this.cy + i * r * 0.36;
      const half = Math.sqrt(Math.max(0, r * r - (i * r * 0.36) ** 2));
      ctx.beginPath(); ctx.ellipse(this.cx, yy, half, Math.max(1, half * 0.12), 0, 0, Math.PI); ctx.stroke();
    }
    ctx.beginPath(); ctx.ellipse(this.cx, this.cy, r * 0.42, r, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    if (look.skin === "skin:ice") {
      ctx.strokeStyle = alpha(fg, 0.3);
      for (let x = -r; x < r; x += 7) { ctx.beginPath(); ctx.moveTo(this.cx + x, this.cy - r); ctx.lineTo(this.cx + x + r, this.cy + r); ctx.stroke(); }
    }
    // craters as small circles
    ctx.strokeStyle = alpha(fg, 0.7);
    for (const [a, d, cr] of [[0.6, 0.5, 0.16], [2.4, 0.4, 0.12], [4.1, 0.62, 0.1], [5.3, 0.25, 0.08]]) {
      ctx.beginPath(); ctx.arc(this.cx + Math.cos(a) * r * d, this.cy + Math.sin(a) * r * d, r * cr, 0, Math.PI * 2); ctx.stroke();
    }
    // cracks from impacts: it really is doomed
    ctx.strokeStyle = look.skin === "skin:lava" ? P.signal : fg;
    ctx.lineWidth = 1.6;
    for (const c of fx.cracks) {
      ctx.beginPath();
      let x = this.cx + Math.cos(c.a) * r, y = this.cy + Math.sin(c.a) * r;
      ctx.moveTo(x, y);
      for (let k = 1; k <= 4; k++) {
        const rr = r * (1 - (c.len * k) / 4), aa = c.a + Math.sin(k * 3 + c.a * 5) * 0.18;
        x = this.cx + Math.cos(aa) * rr; y = this.cy + Math.sin(aa) * rr;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    if (look.skin === "skin:lava") {
      ctx.strokeStyle = alpha(P.signal, 0.6 + 0.3 * Math.sin(this.t * 0.08)); ctx.lineWidth = 1.5;
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(this.cx, this.cy, r * (0.3 + i * 0.15), i, i + 1.2); ctx.stroke(); }
    }
    ctx.restore();
    // label
    ctx.fillStyle = P.ink3; ctx.font = `500 9px ${this.fonts.mono}`; ctx.textAlign = "center";
    ctx.fillText(`R ${PLANET_R}`, this.cx, this.cy + r + 13);
  }

  private drawTrail(fx: Fx, look: Look, s: SimState | null) {
    const { ctx } = this;
    const n = fx.trail.length;
    const rage = !!s && s.rage > 0;
    for (let i = 0; i < n - 1; i++) {
      const p = fx.trail[i], k = i / n;
      const x = this.sx(p.x), y = this.sy(p.y);
      const rr = Math.max(1, (look.trail === "trail:steam" ? 7 : 4) * k * this.scale);
      if (look.trail === "trail:steam") { ctx.strokeStyle = alpha(P.ink, k * 0.5); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.stroke(); continue; }
      if (look.trail === "trail:sparkle") {
        ctx.strokeStyle = alpha(i % 2 ? P.ink : P.signal, k * 0.9); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x - rr, y); ctx.lineTo(x + rr, y); ctx.moveTo(x, y - rr); ctx.lineTo(x, y + rr); ctx.stroke(); continue;
      }
      const col = rage || look.trail === "trail:fire" ? alpha(P.signal, k * 0.8)
        : look.trail === "trail:rainbow" ? alpha(i % 2 ? P.ink : P.signal, k * 0.75)
        : look.trail === "trail:sign" ? alpha(P.ink, k * 0.6)
        : alpha(P.signal, k * 0.45);
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill();
    }
  }

  /** The player: the signal body with a line-drawn ring (the brand mark, plotted). */
  private drawPlayer(mx: number, my: number, theta: number, s: SimState | null, look: Look) {
    const { ctx } = this;
    const big = s?.effect === "bighead";
    const R = (big ? 20 : 13) * this.scale;
    const x = this.sx(mx), y = this.sy(my);
    const wobble = look.weather.has("mercury") && !look.reducedMotion ? Math.sin(this.t * 0.25) * 0.18 : 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(theta + Math.PI / 2 + wobble); // "up" points away from the planet
    const rage = !!s && s.rage > 0;
    if (rage) {
      const left = (s!.rage / RAGE_TICKS);
      ctx.strokeStyle = P.signal; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, R * 1.6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left); ctx.stroke();
    }
    const spin = (look.weather.has("saturn") ? -1 : 1) * (look.reducedMotion ? 0 : this.t * 0.03);
    // ring back half, body, ring front half
    ctx.strokeStyle = P.ink; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(0, 0, R * 1.55, R * 0.5, -0.3 + spin * 0.1, Math.PI, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = P.signal;
    ctx.beginPath(); ctx.arc(0, 0, R * 0.85, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 1.6; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 0, R * 1.55, R * 0.5, -0.3 + spin * 0.1, 0, Math.PI); ctx.stroke();
    this.drawHat(look.hat, R);
    ctx.restore();
  }

  /** Cosmetic hats as ink line art (unlocks keep working, just drawn in the instrument style). */
  private drawHat(hat: string, R: number) {
    const { ctx } = this;
    ctx.strokeStyle = P.ink; ctx.fillStyle = P.paper; ctx.lineWidth = 1.4;
    if (hat === "hat:party") {
      ctx.beginPath(); ctx.moveTo(-R * 0.4, -R * 0.8); ctx.lineTo(R * 0.4, -R * 0.8); ctx.lineTo(0, -R * 1.75); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(0, -R * 1.78, R * 0.12, 0, Math.PI * 2); ctx.fill();
    } else if (hat === "hat:crown") {
      ctx.beginPath(); ctx.moveTo(-R * 0.55, -R * 0.8);
      for (const [px, py] of [[-R * 0.55, -R * 1.4], [-R * 0.27, -R * 1.05], [0, -R * 1.5], [R * 0.27, -R * 1.05], [R * 0.55, -R * 1.4], [R * 0.55, -R * 0.8]]) ctx.lineTo(px, py);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (hat === "hat:cap") {
      ctx.beginPath(); ctx.arc(0, -R * 0.75, R * 0.55, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeRect(R * 0.2, -R * 0.82, R * 0.75, R * 0.12);
    } else if (hat === "hat:shades") {
      ctx.fillStyle = P.ink;
      ctx.fillRect(-R * 0.62, -R * 0.32, R * 0.52, R * 0.26); ctx.fillRect(R * 0.1, -R * 0.32, R * 0.52, R * 0.26);
      ctx.fillRect(-R * 0.1, -R * 0.28, R * 0.2, R * 0.07);
    } else if (hat === "hat:headphones") {
      ctx.lineWidth = R * 0.12;
      ctx.beginPath(); ctx.arc(0, -R * 0.1, R * 0.95, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      ctx.fillStyle = P.ink;
      ctx.fillRect(-R * 1.05, -R * 0.3, R * 0.3, R * 0.5); ctx.fillRect(R * 0.75, -R * 0.3, R * 0.3, R * 0.5);
    }
  }

  private drawCrate(x: number, y: number, wobble: number) {
    const { ctx } = this;
    const s = 12 * this.scale;
    ctx.save();
    ctx.translate(this.sx(x), this.sy(y));
    ctx.rotate(wobble > 0 ? Math.sin(wobble * 0.9) * 0.35 : Math.sin(this.t * 0.08) * 0.08);
    ctx.fillStyle = P.paper; ctx.fillRect(-s, -s, s * 2, s * 2);
    ctx.strokeStyle = P.ink; ctx.lineWidth = 1.6; ctx.strokeRect(-s, -s, s * 2, s * 2);
    ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-s, -s); ctx.lineTo(s, s); ctx.moveTo(s, -s); ctx.lineTo(-s, s); ctx.stroke();
    ctx.fillStyle = P.paper; ctx.fillRect(-s * 0.55, -s * 0.55, s * 1.1, s * 1.1);
    ctx.fillStyle = P.ink; ctx.font = `500 ${Math.round(s * 1.1)}px ${this.fonts.mono}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("?", 0, 1);
    ctx.restore();
    ctx.textBaseline = "alphabetic";
  }

  private drawDebris(d: Debris, look: Look) {
    if (d.warn > 0) return; // telegraphed at the edge instead
    const { ctx } = this;
    const x = this.sx(d.x), y = this.sy(d.y), r = d.r * this.scale;
    const angry = look.weather.has("mars");
    const flash = d.age < 10 && Math.floor(d.age) % 4 < 2;
    const fill = flash || angry ? P.ink : P.paper;
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = P.ink; ctx.lineWidth = 1.5; ctx.fillStyle = fill;
    switch (d.kind) {
      case "rock": {
        ctx.rotate(d.spin * 6 + this.t * 0.02);
        ctx.beginPath();
        for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2, rr = r * (0.8 + 0.25 * Math.sin(i * 2.3 + d.spin * 9)); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(r * 0.25, -r * 0.2, r * 0.25, 0, Math.PI * 2); ctx.stroke();
        break;
      }
      case "comet": {
        const vl = Math.hypot(d.vx, d.vy) || 1;
        const ux = -d.vx / vl, uy = -d.vy / vl, px = -uy, py = ux;
        ctx.lineWidth = 1;
        for (const o of [-0.6, 0, 0.6]) {
          ctx.strokeStyle = alpha(P.ink, o === 0 ? 0.8 : 0.4);
          ctx.beginPath(); ctx.moveTo(px * r * o, py * r * o); ctx.lineTo(ux * r * 6 + px * r * o * 1.8, uy * r * 6 + py * r * o * 1.8); ctx.stroke();
        }
        ctx.strokeStyle = P.ink; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        break;
      }
      case "zigzag": {
        ctx.rotate(this.t * 0.15 + d.spin * 5);
        ctx.fillRect(-r, -r * 0.35, r * 2, r * 0.7); ctx.strokeRect(-r, -r * 0.35, r * 2, r * 0.7);
        ctx.fillRect(-r * 0.3, -r, r * 0.6, r * 2); ctx.strokeRect(-r * 0.3, -r, r * 0.6, r * 2);
        break;
      }
      case "toaster": {
        ctx.rotate(Math.sin(this.t * 0.07 + d.spin * 6) * 0.5);
        ctx.fillStyle = P.paper;
        ctx.fillRect(-r * 0.55, -r * 1.25, r * 0.45, r * 0.6); ctx.strokeRect(-r * 0.55, -r * 1.25, r * 0.45, r * 0.6);
        ctx.fillRect(r * 0.1, -r * 1.1, r * 0.45, r * 0.5); ctx.strokeRect(r * 0.1, -r * 1.1, r * 0.45, r * 0.5);
        ctx.fillStyle = fill; ctx.fillRect(-r, -r * 0.75, r * 2, r * 1.5); ctx.strokeRect(-r, -r * 0.75, r * 2, r * 1.5);
        ctx.beginPath(); ctx.moveTo(r, -r * 0.1); ctx.lineTo(r * 1.3, -r * 0.1); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(-r * 1.25, -r * 0.2, r * 0.4, r * 0.16, Math.sin(this.t * 0.5) * 0.5, 0, Math.PI * 2); ctx.stroke();
        break;
      }
      case "satellite": {
        ctx.rotate(this.t * 0.03 + d.spin * 4);
        ctx.lineWidth = 1;
        for (const ox of [-1.6, 0.7]) {
          ctx.strokeRect(r * ox, -r * 0.35, r * 0.9, r * 0.7);
          for (let k = 1; k < 3; k++) { ctx.beginPath(); ctx.moveTo(r * ox + (r * 0.9 * k) / 3, -r * 0.35); ctx.lineTo(r * ox + (r * 0.9 * k) / 3, r * 0.35); ctx.stroke(); }
        }
        ctx.lineWidth = 1.5; ctx.fillRect(-r * 0.6, -r * 0.6, r * 1.2, r * 1.2); ctx.strokeRect(-r * 0.6, -r * 0.6, r * 1.2, r * 1.2);
        ctx.fillStyle = Math.floor(this.t / 15) % 2 ? P.signal : P.ink; ctx.beginPath(); ctx.arc(0, -r * 0.85, r * 0.16, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case "chai": {
        ctx.rotate(Math.sin(this.t * 0.1 + d.spin * 7) * 0.6);
        ctx.beginPath(); ctx.moveTo(-r, -r * 0.7); ctx.lineTo(r, -r * 0.7); ctx.lineTo(r * 0.7, r); ctx.lineTo(-r * 0.7, r); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(0, -r * 0.7, r, r * 0.25, 0, 0, Math.PI * 2); ctx.fillStyle = P.paper; ctx.fill(); ctx.stroke();
        ctx.lineWidth = 1;
        for (const sx of [-0.35, 0.35]) { ctx.beginPath(); ctx.moveTo(sx * r, -r); ctx.quadraticCurveTo(sx * r + 4, -r * 1.5, sx * r, -r * 2); ctx.stroke(); }
        break;
      }
    }
    ctx.restore();
  }

  /** 0.3 s telegraph: a flashing signal chevron where the debris will enter the screen. */
  private drawWarnings(s: SimState) {
    const { ctx } = this;
    for (const d of s.debris) {
      if (d.warn <= 0 && d.age > 14) continue;
      let px = d.bx, py = d.by;
      const vl = Math.hypot(d.vx, d.vy) || 1;
      const ux = d.vx / vl, uy = d.vy / vl;
      const pad = 26;
      let found = false;
      for (let k = 0; k < SPAWN_R * 1.2; k += 6) {
        const X = this.sx(px + ux * k), Y = this.sy(py + uy * k);
        if (X > pad && X < this.w - pad && Y > pad + 60 && Y < this.h - pad) { px = X; py = Y; found = true; break; }
      }
      if (!found) continue;
      const on = d.warn > 0 ? Math.floor((WARN_TICKS - d.warn) / 3) % 2 === 0 : false;
      if (d.warn <= 0) continue;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(Math.atan2(uy, ux));
      ctx.globalAlpha = on ? 1 : 0.45;
      ctx.fillStyle = P.signal; ctx.strokeStyle = P.ink; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-8, -10); ctx.lineTo(-3, 0); ctx.lineTo(-8, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      ctx.globalAlpha = 1;
    }
    void MASCOT_R;
  }
}
