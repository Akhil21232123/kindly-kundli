/**
 * Canvas renderer for Last Orbit. Reads SimState, never writes it. Uses Math.random freely:
 * everything here is cosmetic and outside the deterministic simulation.
 */
import {
  MASCOT_R, ORBIT_R, PLANET_R, SPAWN_R, VIEW_R, WARN_TICKS, RAGE_TICKS,
  type Debris, type Kind, type SimEvent, type SimState,
} from "@/lib/orbit/sim";

export type Look = {
  hat: string; trail: string; skin: string; signHue: number | null;
  weather: Set<string>; reducedMotion: boolean;
};
type Particle = { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number };
type Popup = { x: number; y: number; text: string; life: number; color: string };

export class Fx {
  particles: Particle[] = [];
  popups: Popup[] = [];
  trail: { x: number; y: number }[] = [];
  shake = 0;
  flash = 0;
  flashColor = "255,255,255";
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
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, max: life, color, size: size * (0.5 + Math.random()) });
    }
    if (this.particles.length > 500) this.particles.splice(0, this.particles.length - 500);
  }
  onEvents(ev: SimEvent[], reduced: boolean) {
    for (const e of ev) {
      switch (e.t) {
        case "near":
          this.popups.push({ x: e.x, y: e.y, text: `+${e.pts} CLOSE ONE`, life: 50, color: "#ffd166" });
          this.burst(e.x, e.y, 8, "#ffd166", 2, 2);
          break;
        case "smash":
          this.popups.push({ x: e.x, y: e.y, text: `+${e.pts} SMASH`, life: 45, color: "#ff5f6d" });
          this.burst(e.x, e.y, 22, "#ff8a3d", 4, 3.5);
          if (!reduced) this.shake = Math.max(this.shake, 6);
          break;
        case "impact":
          this.burst(e.x, e.y, 10, "#ffb36b", 2.2, 2.5);
          this.impactGlow = 1;
          if (this.cracks.length < 9) this.cracks.push({ a: Math.atan2(e.y, e.x), len: 0.35 + Math.random() * 0.45 });
          if (!reduced) this.shake = Math.max(this.shake, 2.5);
          break;
        case "rage":
          this.banner = { text: "COSMIC RAGE", life: 70 }; this.flash = 0.5; this.flashColor = "255,95,109";
          if (!reduced) this.shake = Math.max(this.shake, 8);
          break;
        case "crateSpawn":
          this.popups.push({ x: e.x, y: e.y - 18, text: "MYSTERY CRATE!", life: 60, color: "#7fdbff" });
          break;
        case "crate":
          this.burst(e.x, e.y, 26, "#7fdbff", 3, 3);
          this.flash = 0.35; this.flashColor = "127,219,255";
          break;
        case "death":
          this.burst(e.x, e.y, 60, "#ff8a3d", 5, 4.5);
          this.burst(e.x, e.y, 30, "#ffd166", 3, 3);
          this.flash = 0.7; this.flashColor = "255,120,80";
          if (!reduced) this.shake = 16;
          break;
      }
    }
  }
}

const KIND_COLOR: Record<Kind, string> = { rock: "#a79c95", comet: "#9fe7ff", zigzag: "#c9d1d9", toaster: "#e6e6e6", satellite: "#d8d8f0", chai: "#c8743a" };

export class Renderer {
  ctx: CanvasRenderingContext2D;
  w = 0; h = 0; dpr = 1; cx = 0; cy = 0; scale = 1;
  bg: HTMLCanvasElement | null = null;
  sprite: HTMLImageElement | null = null;
  t = 0;
  cyFrac = 0.4;
  constructor(public canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext("2d", { alpha: false })!;
    const img = new Image();
    img.src = "/orbit/mascot.png";
    img.onload = () => { this.sprite = img; };
  }

  resize(cssW: number, cssH: number) {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = cssW; this.h = cssH;
    this.canvas.width = Math.round(cssW * this.dpr);
    this.canvas.height = Math.round(cssH * this.dpr);
    this.canvas.style.width = cssW + "px";
    this.canvas.style.height = cssH + "px";
    this.recenter();
    this.buildBg();
  }

  recenter() {
    this.cx = this.w / 2;
    this.cy = this.h * this.cyFrac + 10;
    this.scale = Math.min(this.w / 2, (this.h - 140) / 2) / VIEW_R;
  }

  private buildBg() {
    const c = document.createElement("canvas");
    c.width = this.canvas.width; c.height = this.canvas.height;
    const g = c.getContext("2d")!;
    g.scale(this.dpr, this.dpr);
    const grad = g.createRadialGradient(this.cx, this.cy, 10, this.cx, this.cy, Math.max(this.w, this.h) * 0.8);
    grad.addColorStop(0, "#2d2163"); grad.addColorStop(0.5, "#18143d"); grad.addColorStop(1, "#0b0920");
    g.fillStyle = grad; g.fillRect(0, 0, this.w, this.h);
    // nebula smudges
    for (const [x, y, r, col] of [[0.15, 0.2, 0.5, "rgba(232,116,59,0.10)"], [0.9, 0.8, 0.55, "rgba(120,80,255,0.10)"], [0.8, 0.1, 0.35, "rgba(255,209,102,0.06)"]] as const) {
      const ng = g.createRadialGradient(x * this.w, y * this.h, 0, x * this.w, y * this.h, r * this.w * 1.4);
      ng.addColorStop(0, col); ng.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = ng; g.fillRect(0, 0, this.w, this.h);
    }
    for (let i = 0; i < 140; i++) {
      g.fillStyle = `rgba(255,247,236,${0.15 + Math.random() * 0.6})`;
      const s = Math.random() < 0.1 ? 1.6 : 0.9;
      g.fillRect(Math.random() * this.w, Math.random() * this.h, s, s);
    }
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
    else { ctx.fillStyle = "#18143d"; ctx.fillRect(0, 0, this.w, this.h); }

    const disco = s?.effect === "disco" || look.skin === "skin:disco";
    if (look.weather.has("venus")) { ctx.fillStyle = "rgba(255,120,180,0.07)"; ctx.fillRect(0, 0, this.w, this.h); }
    if (s?.effect === "disco") { ctx.fillStyle = `hsla(${(this.t * 6) % 360},90%,60%,0.08)`; ctx.fillRect(0, 0, this.w, this.h); }
    if (look.weather.has("jupiter")) this.twinkle(16);
    else this.twinkle(6);

    // shake
    let ox = 0, oy = 0;
    if (fx.shake > 0 && !look.reducedMotion) { ox = (Math.random() - 0.5) * fx.shake; oy = (Math.random() - 0.5) * fx.shake; }
    fx.shake *= 0.86; if (fx.shake < 0.2) fx.shake = 0;
    ctx.save();
    ctx.translate(ox, oy);

    this.drawOrbitRing(s, look);
    this.drawPlanet(s, fx, look, disco);
    if (s) {
      if (s.crate) this.drawCrate(s.crate.x, s.crate.y, s.crate.wobble);
      for (const d of s.debris) this.drawDebris(d, look);
    }
    // mascot
    const theta = s ? s.theta : (opts.idleTheta ?? 0);
    const mx = ORBIT_R * Math.cos(theta), my = ORBIT_R * Math.sin(theta);
    if (!opts.dead) {
      fx.trail.push({ x: mx, y: my });
      if (fx.trail.length > 16) fx.trail.shift();
      this.drawTrail(fx, look, s);
      this.drawMascot(mx, my, theta, s, look);
    } else if (fx.trail.length) fx.trail.shift();

    // particles + popups
    for (const p of fx.particles) {
      p.x += p.vx; p.y += p.vy; p.vx *= 0.96; p.vy *= 0.96; p.life--;
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(this.sx(p.x), this.sy(p.y), p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    fx.particles = fx.particles.filter((p) => p.life > 0);
    ctx.textAlign = "center";
    ctx.font = "800 13px system-ui, sans-serif";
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
      // red vignette while raging
      const a = 0.18 + 0.08 * Math.sin(this.t * 0.3);
      const vg = ctx.createRadialGradient(this.cx, this.cy, this.w * 0.3, this.cx, this.cy, Math.max(this.w, this.h) * 0.75);
      vg.addColorStop(0, "rgba(255,60,60,0)"); vg.addColorStop(1, `rgba(255,60,60,${a})`);
      ctx.fillStyle = vg; ctx.fillRect(0, 0, this.w, this.h);
    }
    if (s && s.slow > 0) { ctx.fillStyle = "rgba(127,219,255,0.06)"; ctx.fillRect(0, 0, this.w, this.h); }
    if (fx.flash > 0) {
      ctx.fillStyle = `rgba(${fx.flashColor},${fx.flash * (look.reducedMotion ? 0.4 : 1)})`;
      ctx.fillRect(0, 0, this.w, this.h);
      fx.flash *= 0.85; if (fx.flash < 0.02) fx.flash = 0;
    }
    if (s) this.drawWarnings(s);
    if (fx.banner) {
      fx.banner.life--;
      ctx.globalAlpha = Math.min(1, fx.banner.life / 15);
      ctx.textAlign = "center";
      ctx.font = "900 34px system-ui, sans-serif";
      ctx.fillStyle = "#ff5f6d";
      ctx.fillText(fx.banner.text, this.cx, this.cy - ORBIT_R * this.scale - 52);
      ctx.globalAlpha = 1;
      if (fx.banner.life <= 0) fx.banner = null;
    }
  }

  private twinkle(n: number) {
    const { ctx } = this;
    for (let i = 0; i < n; i++) {
      const k = (i * 7919 + Math.floor(this.t / 40) * 104729) % 10007;
      const x = (k * 37) % this.w, y = (k * 61) % this.h;
      ctx.fillStyle = `rgba(255,240,200,${0.3 + 0.6 * Math.abs(Math.sin(this.t * 0.05 + i))})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }

  private drawOrbitRing(s: SimState | null, look: Look) {
    const { ctx } = this;
    ctx.save();
    ctx.strokeStyle = s && s.rage > 0 ? "rgba(255,95,109,0.55)" : "rgba(255,247,236,0.16)";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 9]);
    ctx.lineDashOffset = look.reducedMotion ? 0 : -this.t * 0.4 * (s?.dir ?? 1);
    ctx.beginPath(); ctx.arc(this.cx, this.cy, ORBIT_R * this.scale, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  private drawPlanet(s: SimState | null, fx: Fx, look: Look, disco: boolean) {
    const { ctx } = this;
    const r = PLANET_R * this.scale;
    const glow = ctx.createRadialGradient(this.cx, this.cy, r * 0.8, this.cx, this.cy, r * 1.7);
    const glowCol = look.skin === "skin:ice" ? "120,200,255" : "255,120,60";
    glow.addColorStop(0, `rgba(${glowCol},${0.35 + fx.impactGlow * 0.4})`); glow.addColorStop(1, `rgba(${glowCol},0)`);
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(this.cx, this.cy, r * 1.7, 0, Math.PI * 2); ctx.fill();
    fx.impactGlow *= 0.92;

    const g = ctx.createRadialGradient(this.cx - r * 0.35, this.cy - r * 0.35, r * 0.1, this.cx, this.cy, r);
    if (disco) { const h = (this.t * 5) % 360; g.addColorStop(0, `hsl(${h},90%,70%)`); g.addColorStop(1, `hsl(${(h + 140) % 360},80%,35%)`); }
    else if (look.skin === "skin:ice") { g.addColorStop(0, "#e9fbff"); g.addColorStop(0.6, "#7cc6ea"); g.addColorStop(1, "#2a5d8a"); }
    else if (look.skin === "skin:lava") { g.addColorStop(0, "#5a2a1a"); g.addColorStop(0.7, "#2b0f0a"); g.addColorStop(1, "#120505"); }
    else { g.addColorStop(0, "#ff9a5a"); g.addColorStop(0.55, "#d9502e"); g.addColorStop(1, "#6e1f22"); }
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(this.cx, this.cy, r, 0, Math.PI * 2); ctx.fill();

    // bands + craters
    ctx.save();
    ctx.beginPath(); ctx.arc(this.cx, this.cy, r, 0, Math.PI * 2); ctx.clip();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = look.skin === "skin:ice" ? "#ffffff" : "#ffd166";
    for (let i = -2; i <= 2; i++) ctx.fillRect(this.cx - r, this.cy + i * r * 0.36 - 3, r * 2, 5);
    ctx.globalAlpha = 0.25; ctx.fillStyle = "#2a0f12";
    for (const [a, d, cr] of [[0.6, 0.5, 0.16], [2.4, 0.4, 0.12], [4.1, 0.62, 0.1], [5.3, 0.25, 0.08]]) {
      ctx.beginPath(); ctx.arc(this.cx + Math.cos(a) * r * d, this.cy + Math.sin(a) * r * d, r * cr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // cracks from impacts: it really is doomed
    ctx.strokeStyle = look.skin === "skin:lava" ? "#ffb347" : "rgba(255,220,150,0.85)";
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
      ctx.strokeStyle = `rgba(255,140,40,${0.6 + 0.3 * Math.sin(this.t * 0.08)})`; ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(this.cx, this.cy, r * (0.3 + i * 0.15), i, i + 1.2); ctx.stroke(); }
    }
    ctx.restore();
    void s;
  }

  private drawTrail(fx: Fx, look: Look, s: SimState | null) {
    const { ctx } = this;
    const n = fx.trail.length;
    const rage = !!s && s.rage > 0;
    for (let i = 0; i < n - 1; i++) {
      const p = fx.trail[i], k = i / n;
      let col: string;
      if (rage || look.trail === "trail:fire") col = `hsla(${15 + k * 30},100%,60%,${k * 0.7})`;
      else if (look.trail === "trail:rainbow") col = `hsla(${(i * 24 + this.t * 4) % 360},90%,65%,${k * 0.75})`;
      else if (look.trail === "trail:sign" && look.signHue != null) col = `hsla(${look.signHue},85%,65%,${k * 0.7})`;
      else if (look.trail === "trail:steam") col = `rgba(255,255,255,${k * 0.35})`;
      else if (look.trail === "trail:sparkle") col = `rgba(255,${200 + Math.floor(Math.random() * 55)},120,${k * (0.4 + Math.random() * 0.6)})`;
      else col = `rgba(255,209,102,${k * 0.45})`;
      ctx.fillStyle = col;
      const rr = (look.trail === "trail:steam" ? 9 : 6) * k * this.scale;
      ctx.beginPath(); ctx.arc(this.sx(p.x), this.sy(p.y), Math.max(1, rr), 0, Math.PI * 2); ctx.fill();
    }
  }

  private drawMascot(mx: number, my: number, theta: number, s: SimState | null, look: Look) {
    const { ctx } = this;
    const big = s?.effect === "bighead";
    const R = (big ? 27 : 18) * this.scale;
    const x = this.sx(mx), y = this.sy(my);
    const wobble = look.weather.has("mercury") && !look.reducedMotion ? Math.sin(this.t * 0.25) * 0.18 : 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(theta + Math.PI / 2 + wobble); // head points away from the planet
    // aura
    const rage = !!s && s.rage > 0;
    const aura = ctx.createRadialGradient(0, 0, R * 0.6, 0, 0, R * 1.7);
    aura.addColorStop(0, rage ? "rgba(255,80,60,0.65)" : "rgba(255,180,90,0.35)"); aura.addColorStop(1, "rgba(255,120,60,0)");
    ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(0, 0, R * 1.7, 0, Math.PI * 2); ctx.fill();
    if (rage) {
      const left = (s!.rage / RAGE_TICKS);
      ctx.strokeStyle = "#ff5f6d"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, R * 1.3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left); ctx.stroke();
    }
    if (this.sprite && this.sprite.naturalWidth > 0) ctx.drawImage(this.sprite, -R, -R, R * 2, R * 2);
    else { ctx.fillStyle = "#e8743b"; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill(); }
    // spinning halo accent (Saturn retrograde spins it backwards: cosmetic)
    const spin = (look.weather.has("saturn") ? -1 : 1) * this.t * 0.05;
    ctx.strokeStyle = "rgba(255,209,102,0.85)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, -R * 0.78, R * 0.85, R * 0.22, 0, spin, spin + Math.PI * 1.2); ctx.stroke();
    this.drawHat(look.hat, R);
    ctx.restore();
  }

  private drawHat(hat: string, R: number) {
    const { ctx } = this;
    if (hat === "hat:party") {
      ctx.fillStyle = "#ff5f6d";
      ctx.beginPath(); ctx.moveTo(-R * 0.4, -R * 0.82); ctx.lineTo(R * 0.4, -R * 0.82); ctx.lineTo(0, -R * 1.75); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(0, -R * 1.78, R * 0.14, 0, Math.PI * 2); ctx.fill();
    } else if (hat === "hat:crown") {
      ctx.fillStyle = "#ffd166";
      ctx.beginPath(); ctx.moveTo(-R * 0.55, -R * 0.8);
      for (const [px, py] of [[-R * 0.55, -R * 1.4], [-R * 0.27, -R * 1.05], [0, -R * 1.5], [R * 0.27, -R * 1.05], [R * 0.55, -R * 1.4], [R * 0.55, -R * 0.8]]) ctx.lineTo(px, py);
      ctx.closePath(); ctx.fill();
    } else if (hat === "hat:cap") {
      ctx.fillStyle = "#3a7bd5";
      ctx.beginPath(); ctx.arc(0, -R * 0.75, R * 0.55, Math.PI, 0); ctx.fill();
      ctx.fillRect(R * 0.2, -R * 0.8, R * 0.75, R * 0.14);
    } else if (hat === "hat:shades") {
      ctx.fillStyle = "#111";
      ctx.fillRect(-R * 0.62, -R * 0.32, R * 0.52, R * 0.26); ctx.fillRect(R * 0.1, -R * 0.32, R * 0.52, R * 0.26);
      ctx.fillRect(-R * 0.1, -R * 0.28, R * 0.2, R * 0.07);
    } else if (hat === "hat:headphones") {
      ctx.strokeStyle = "#222"; ctx.lineWidth = R * 0.14;
      ctx.beginPath(); ctx.arc(0, -R * 0.1, R * 0.95, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      ctx.fillStyle = "#ff5f6d";
      ctx.fillRect(-R * 1.05, -R * 0.3, R * 0.3, R * 0.5); ctx.fillRect(R * 0.75, -R * 0.3, R * 0.3, R * 0.5);
    }
  }

  private drawCrate(x: number, y: number, wobble: number) {
    const { ctx } = this;
    const s = 13 * this.scale;
    ctx.save();
    ctx.translate(this.sx(x), this.sy(y));
    ctx.rotate(wobble > 0 ? Math.sin(wobble * 0.9) * 0.35 : Math.sin(this.t * 0.08) * 0.08);
    const glow = ctx.createRadialGradient(0, 0, s * 0.5, 0, 0, s * 2.2);
    glow.addColorStop(0, "rgba(127,219,255,0.5)"); glow.addColorStop(1, "rgba(127,219,255,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, s * 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#b8742f"; ctx.fillRect(-s, -s, s * 2, s * 2);
    ctx.strokeStyle = "#6b3e14"; ctx.lineWidth = 2; ctx.strokeRect(-s, -s, s * 2, s * 2);
    ctx.fillStyle = "#fff7ec"; ctx.font = `900 ${Math.round(s * 1.4)}px system-ui`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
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
    ctx.save();
    ctx.translate(x, y);
    switch (d.kind) {
      case "rock": {
        ctx.rotate(d.spin * 6 + this.t * 0.02);
        ctx.fillStyle = flash ? "#fff" : angry ? "#b06a5a" : "#8d827c";
        ctx.beginPath();
        for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2, rr = r * (0.8 + 0.25 * Math.sin(i * 2.3 + d.spin * 9)); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.beginPath(); ctx.arc(r * 0.25, -r * 0.2, r * 0.25, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case "comet": {
        const vl = Math.hypot(d.vx, d.vy) || 1;
        const tx = (-d.vx / vl) * r * 6, ty = (-d.vy / vl) * r * 6;
        const tg = ctx.createLinearGradient(0, 0, tx, ty);
        tg.addColorStop(0, "rgba(160,235,255,0.9)"); tg.addColorStop(1, "rgba(160,235,255,0)");
        ctx.strokeStyle = tg; ctx.lineWidth = r * 1.6; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(tx, ty); ctx.stroke();
        ctx.fillStyle = flash ? "#fff" : angry ? "#ffb0a0" : "#e9fbff";
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case "zigzag": {
        ctx.rotate(this.t * 0.15 + d.spin * 5);
        ctx.fillStyle = flash ? "#fff" : angry ? "#d59a8a" : "#b9c2cc";
        ctx.fillRect(-r, -r * 0.35, r * 2, r * 0.7);
        ctx.fillStyle = "#7b8794"; ctx.fillRect(-r * 0.3, -r, r * 0.6, r * 2);
        ctx.fillStyle = "#ffd166"; ctx.fillRect(r * 0.55, -r * 0.2, r * 0.3, r * 0.4);
        break;
      }
      case "toaster": {
        ctx.rotate(Math.sin(this.t * 0.07 + d.spin * 6) * 0.5);
        ctx.fillStyle = "#d9a066"; ctx.fillRect(-r * 0.55, -r * 1.25, r * 0.45, r * 0.6); ctx.fillRect(r * 0.1, -r * 1.1, r * 0.45, r * 0.5);
        ctx.fillStyle = flash ? "#fff" : "#dfe3e8"; roundRect(ctx, -r, -r * 0.75, r * 2, r * 1.5, r * 0.3); ctx.fill();
        ctx.fillStyle = "#555"; ctx.fillRect(-r * 0.6, -r * 0.75, r * 0.5, r * 0.15); ctx.fillRect(r * 0.1, -r * 0.75, r * 0.5, r * 0.15);
        ctx.fillStyle = "#ff5f6d"; ctx.fillRect(r * 0.75, -r * 0.1, r * 0.35, r * 0.2);
        // tiny wings
        ctx.fillStyle = "rgba(255,255,255,0.8)";
        ctx.beginPath(); ctx.ellipse(-r * 1.2, -r * 0.2, r * 0.45, r * 0.2, Math.sin(this.t * 0.5) * 0.5, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case "satellite": {
        ctx.rotate(this.t * 0.03 + d.spin * 4);
        ctx.fillStyle = "#3d5a99"; ctx.fillRect(-r * 1.6, -r * 0.35, r * 0.9, r * 0.7); ctx.fillRect(r * 0.7, -r * 0.35, r * 0.9, r * 0.7);
        ctx.strokeStyle = "#a9c1ff"; ctx.lineWidth = 1; ctx.strokeRect(-r * 1.6, -r * 0.35, r * 0.9, r * 0.7); ctx.strokeRect(r * 0.7, -r * 0.35, r * 0.9, r * 0.7);
        ctx.fillStyle = flash ? "#fff" : "#d6d6e6"; ctx.fillRect(-r * 0.6, -r * 0.6, r * 1.2, r * 1.2);
        ctx.fillStyle = Math.floor(this.t / 15) % 2 ? "#ff5f6d" : "#550000"; ctx.beginPath(); ctx.arc(0, -r * 0.85, r * 0.18, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case "chai": {
        ctx.rotate(Math.sin(this.t * 0.1 + d.spin * 7) * 0.6);
        ctx.fillStyle = flash ? "#fff" : "#b5562b";
        ctx.beginPath(); ctx.moveTo(-r, -r * 0.7); ctx.lineTo(r, -r * 0.7); ctx.lineTo(r * 0.7, r); ctx.lineTo(-r * 0.7, r); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#e8c39e"; ctx.beginPath(); ctx.ellipse(0, -r * 0.7, r, r * 0.25, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = 1.5;
        for (const sx of [-0.35, 0.35]) { ctx.beginPath(); ctx.moveTo(sx * r, -r); ctx.quadraticCurveTo(sx * r + 4, -r * 1.5, sx * r, -r * 2); ctx.stroke(); }
        break;
      }
    }
    ctx.restore();
    void KIND_COLOR;
  }

  /** 0.3 s telegraph: a flashing chevron where the debris will enter the screen. */
  private drawWarnings(s: SimState) {
    const { ctx } = this;
    for (const d of s.debris) {
      if (d.warn <= 0 && d.age > 14) continue;
      // Where does the debris enter the screen? March along its path from the spawn point.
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
      ctx.fillStyle = d.kind === "comet" ? "#7fdbff" : "#ff5f6d";
      ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-8, -10); ctx.lineTo(-3, 0); ctx.lineTo(-8, 10); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.globalAlpha = 1;
    }
    void MASCOT_R;
  }
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
