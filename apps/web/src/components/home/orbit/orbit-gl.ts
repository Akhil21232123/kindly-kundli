/**
 * Raw WebGL renderer for the home "service orbit": a sun with four procedurally shaded planets on a tilted orbit,
 * a dotted orbit path and a parallax star field. No libraries (≈ 9 KB), WebGL 1 for reach. Every planet is one
 * screen-space quad: the fragment shader ray-casts a sphere (and Shani's ring plane), shades 3D noise on the
 * rotating surface and lights it with the sun (rim/backlight) plus a soft camera key light.
 */
export type RGB = [number, number, number];
export type PlanetSpec = {
  kind: 0 | 1 | 2 | 3;           // 0 Chandra (pearl, craters) · 1 Shukra (rose clouds) · 2 Shani (bands + ring) · 3 Mangal (red dust)
  a: RGB; b: RGB; c: RGB; rim: RGB;
  size: number;                  // world radius (orbit radius = 1)
  tilt: number;                  // axial tilt (rad)
  spin: number;                  // rad/s
  ring?: boolean;
};
export type Projected = { x: number; y: number; r: number; depth: number; focus: number; front: number };

const VS = `
attribute vec2 aCorner;
uniform vec2 uCenter; uniform float uHalf; uniform vec2 uRes; uniform float uQuad;
varying vec2 vUv;
void main() {
  vec2 px = uCenter + aCorner * uHalf * uQuad;
  gl_Position = vec4(px / uRes * 2.0 - 1.0, 0.0, 1.0);
  gl_Position.y = -gl_Position.y;
  vUv = vec2(aCorner.x, -aCorner.y) * uQuad;   // y up (pixel y runs down)
}`;

const FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUv;
uniform int uKind; uniform vec3 uA, uB, uC, uRim, uSun, uRingN; uniform float uSpin, uTilt, uTime, uDim, uRing, uSunGlow;
float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; } return s; }
vec3 surface(vec3 s) {
  if (uKind == 0) {                       // Chandra: pearl highlands, soft grey maria, crater speckle
    float h = fbm(s * 4.0);
    vec3 col = mix(uA, uB, smoothstep(0.3, 0.8, h));
    col = mix(col, uC, smoothstep(0.5, 0.38, fbm(s * 1.4 + 4.0)) * 0.5);   // soft maria
    float cr = fbm(s * 14.0);
    return col * (0.94 + 0.1 * (cr - 0.5));
  }
  if (uKind == 1) {                       // Shukra: slow rose-gold cloud swirls
    vec3 q = s * 2.1 + vec3(0.0, uTime * 0.04, uTime * 0.02);
    float w = fbm(q + vec3(fbm(q * 1.6), fbm(q * 1.6 + 3.1), 0.0) * 1.6);
    return mix(mix(uA, uB, smoothstep(0.3, 0.7, w)), uC, smoothstep(0.62, 0.85, w));
  }
  if (uKind == 2) {                       // Shani: latitude bands with turbulence
    float b = s.y * 8.5 + fbm(s * vec3(2.0, 7.0, 2.0)) * 1.6;
    vec3 col = mix(uA, uB, 0.5 + 0.5 * sin(b * 2.6));
    return mix(col, uC, smoothstep(0.6, 0.95, fbm(s * 5.0)) * 0.35);
  }
  float h = fbm(s * 2.6);                 // Mangal: rust plains, dark basins, polar cap
  vec3 col = mix(uA, uB, smoothstep(0.3, 0.72, h));
  col = mix(col, uC, smoothstep(0.52, 0.62, fbm(s * 1.3 + 7.0)) * 0.6);
  return mix(col, vec3(0.96, 0.93, 0.9), smoothstep(0.84, 0.92, abs(s.y) + (h - 0.5) * 0.12));
}
vec3 rotY(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(c * v.x + s * v.z, v.y, -s * v.x + c * v.z); }
vec3 rotZ(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(c * v.x - s * v.y, s * v.x + c * v.y, v.z); }
void main() {
  vec2 p = vUv; float r2 = dot(p, p);
  if (uKind == 9) {                       // Surya: granulated disc + animated corona (corona is additive: alpha 0)
    float r = sqrt(r2), core = smoothstep(1.02, 0.95, r);
    vec3 c = vec3(0.0);
    if (r < 1.02) {                       // granulated disc (noise only where the disc is)
      float gran = fbm(vec3(p * 5.0, uTime * 0.25));
      c += mix(vec3(1.0, 0.62, 0.26), vec3(1.0, 0.96, 0.84), smoothstep(1.0, 0.1, r)) * (0.86 + 0.28 * gran) * core;
    }
    if (r > 0.94) {                       // corona, overlapping the disc's soft edge so no dark band shows between them
      float ang = atan(p.y, p.x);
      float rays = fbm(vec3(cos(ang) * 2.2, sin(ang) * 2.2, uTime * 0.12 + r * 0.6));
      c += (1.0 - core) * exp(-max(r - 1.0, 0.0) * 1.7) * (0.5 + 0.75 * rays) * uSunGlow * vec3(1.0, 0.58, 0.24);
    }
    gl_FragColor = vec4(c * uDim, core * uDim);
    return;
  }
  vec3 key = normalize(vec3(-0.55, 0.5, 0.67));
  vec4 outc = vec4(0.0);
  float zs = -10.0;
  float rr = sqrt(r2);
  vec4 halo = vec4(uRim * exp(-max(rr - 1.0, 0.0) * 13.0) * 0.5, 0.0);   // thin additive atmosphere
  if (r2 < 1.0) {
    vec3 n = vec3(p, sqrt(max(1.0 - r2, 0.0))); zs = n.z;
    vec3 s = rotY(rotZ(n, -uTilt), uSpin);
    vec3 col = surface(s);
    float nd = dot(n, uSun);
    float lit = 0.07 + max(dot(n, key), 0.0) * 0.78 + smoothstep(-0.15, 0.85, nd) * 0.9;
    vec3 c = col * lit;
    float fr = pow(1.0 - n.z, 2.6);
    c += uRim * fr * (0.28 + 0.9 * smoothstep(-0.3, 0.7, nd));
    float edge = smoothstep(1.0, 0.975, r2);   // antialiased limb, blending into the halo
    outc = vec4(c, 1.0) * edge + halo * (1.0 - edge);
  } else {
    outc = halo;
  }
  if (uRing > 0.5) {                      // Shani's ring: ray vs plane, banded, shadowed by the globe
    float zq = -(p.x * uRingN.x + p.y * uRingN.y) / uRingN.z;
    vec3 q = vec3(p, zq); float d = length(q);
    if (d > 1.28 && d < 2.05) {
      float band = 0.55 + 0.45 * sin(d * 34.0) * sin(d * 9.0 + 1.0);
      float gap = smoothstep(0.0, 0.03, abs(d - 1.68) - 0.03);
      float a = band * gap * smoothstep(1.28, 1.36, d) * smoothstep(2.05, 1.94, d) * 0.72;
      vec3 rc = mix(uB, uA, 0.5 + 0.5 * sin(d * 13.0)) * (0.35 + 0.75 * max(dot(uRingN, key) * sign(uRingN.z), 0.25));
      vec3 toSun = normalize(uSun); float tb = dot(q, toSun); vec3 cp = q - toSun * tb;
      rc *= 1.0 - 0.35 * smoothstep(0.0, 0.25, tb) * smoothstep(1.0, 0.8, dot(cp, cp));   // globe's soft shadow on the ring
      if (r2 >= 1.0 || zq > zs) outc = vec4(rc * a, a) + outc * (1.0 - a);
    }
  }
  gl_FragColor = outc * uDim;
}`;

const PVS = `
attribute vec4 aP; uniform vec2 uRes; uniform float uDpr; varying float vA;
void main() { gl_Position = vec4(aP.xy / uRes * 2.0 - 1.0, 0.0, 1.0); gl_Position.y = -gl_Position.y; gl_PointSize = aP.z * uDpr; vA = aP.w; }`;
const PFS = `
precision mediump float; varying float vA; uniform vec3 uCol;
void main() { vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.15, length(d)) * vA; gl_FragColor = vec4(uCol * a, a); }`;

type Cam = { r: number[]; u: number[]; f: number[]; c: number[]; focal: number; cx: number; cy: number };

export class OrbitGL {
  private gl: WebGLRenderingContext;
  private prog: WebGLProgram; private pprog: WebGLProgram;
  private quad: WebGLBuffer; private pts: WebGLBuffer;
  private U: Record<string, WebGLUniformLocation | null> = {};
  private PU: Record<string, WebGLUniformLocation | null> = {};
  private w = 1; private h = 1; private dpr = 1;
  private cam!: Cam;
  private stars: Float32Array;
  readonly projected: Projected[] = [];

  static create(canvas: HTMLCanvasElement, planets: PlanetSpec[]) {
    const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance" });
    if (!gl) return null;
    try { return new OrbitGL(gl, planets); } catch (e) { console.warn("orbit: WebGL setup failed", e); return null; }
  }

  private constructor(gl: WebGLRenderingContext, private planets: PlanetSpec[]) {
    this.gl = gl;
    this.prog = link(gl, VS, FS); this.pprog = link(gl, PVS, PFS);
    for (const n of ["aCorner", "uCenter", "uHalf", "uRes", "uQuad", "uKind", "uA", "uB", "uC", "uRim", "uSun", "uRingN", "uSpin", "uTilt", "uTime", "uDim", "uRing", "uSunGlow"])
      this.U[n] = gl.getUniformLocation(this.prog, n);
    for (const n of ["uRes", "uDpr", "uCol"]) this.PU[n] = gl.getUniformLocation(this.pprog, n);
    this.quad = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    this.pts = gl.createBuffer()!;
    // star field: fixed directions, deterministic
    const N = 260; this.stars = new Float32Array(N * 4);
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < N; i++) {
      const z = rnd() * 2 - 1, t = rnd() * Math.PI * 2, s = Math.sqrt(1 - z * z);
      this.stars.set([s * Math.cos(t), z * 0.6 + 0.25, s * Math.sin(t), 0.4 + rnd() * rnd() * 1.6], i * 4);
    }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.DEPTH_TEST);
  }

  resize(cssW: number, cssH: number, dpr: number) {
    const cv = this.gl.canvas as HTMLCanvasElement;
    this.w = cssW; this.h = cssH; this.dpr = dpr;
    cv.width = Math.round(cssW * dpr); cv.height = Math.round(cssH * dpr);
    // camera above the orbit plane looking slightly down at the sun; focal sized so the orbit fills ~84% of the width
    const c = [0, 1.32, 2.45], t = [0, -0.12, 0];
    const f = norm(sub(t, c)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f);
    const focal = Math.min(cssW * 1.06, cssH * 1.75);
    this.cam = { r, u, f, c, focal, cx: cssW / 2, cy: cssH * 0.46 };
  }

  private toCam(p: number[]) { const v = sub(p, this.cam.c); return [dot(v, this.cam.r), dot(v, this.cam.u), dot(v, this.cam.f)]; }
  private toScreen(v: number[]) { const k = this.cam.focal / v[2]; return [this.cam.cx + v[0] * k, this.cam.cy - v[1] * k, k]; }
  /** world direction → shader view space (x right, y up, z toward the viewer) */
  private dirView(d: number[]) { return norm([dot(d, this.cam.r), dot(d, this.cam.u), -dot(d, this.cam.f)]); }

  /** theta: orbit angle; planet i sits at theta − i·π/2; the one at +z (front) is "selected". */
  render(theta: number, time: number, reduce: boolean) {
    const gl = this.gl, { w, h, dpr } = this;
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);

    // --- points: stars (parallax with the orbit) + dotted orbit path
    const pts: number[] = [];
    const yaw = theta * 0.18, cy = Math.cos(yaw), sy = Math.sin(yaw);
    for (let i = 0; i < this.stars.length; i += 4) {
      const x = this.stars[i], y = this.stars[i + 1], z = this.stars[i + 2];
      const d = [ (cy * x + sy * z) * 30, y * 30, (-sy * x + cy * z) * 30 ];
      const v = this.toCam(d); if (v[2] < 1) continue;
      const s = this.toScreen(v); if (s[0] < -4 || s[0] > w + 4 || s[1] < -4 || s[1] > h + 4) continue;
      const tw = reduce ? 1 : 0.75 + 0.25 * Math.sin(time * (0.8 + (i % 7) * 0.3) + i);
      pts.push(s[0], s[1], this.stars[i + 3] * 1.4, 0.55 * tw);
    }
    const nStars = pts.length / 4;
    for (let i = 0; i < 180; i++) {
      const a = (i / 180) * Math.PI * 2, v = this.toCam([Math.cos(a), 0, Math.sin(a)]), s = this.toScreen(v);
      const front = Math.sin(a);                       // +1 nearest the viewer
      pts.push(s[0], s[1], 1.6 + front * 0.6, 0.16 + 0.22 * (front * 0.5 + 0.5));
    }
    gl.useProgram(this.pprog);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.pts);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.DYNAMIC_DRAW);
    const ap = gl.getAttribLocation(this.pprog, "aP");
    gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 4, gl.FLOAT, false, 0, 0);
    gl.uniform2f(this.PU.uRes, w, h); gl.uniform1f(this.PU.uDpr, dpr);
    gl.uniform3f(this.PU.uCol, 0.93, 0.91, 0.86);
    gl.drawArrays(gl.POINTS, 0, nStars);
    gl.uniform3f(this.PU.uCol, 0.85, 0.71, 0.42);
    gl.drawArrays(gl.POINTS, nStars, 180);
    gl.disableVertexAttribArray(ap);

    // --- bodies, far → near
    gl.useProgram(this.prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    const ac = gl.getAttribLocation(this.prog, "aCorner");
    gl.enableVertexAttribArray(ac); gl.vertexAttribPointer(ac, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(this.U.uRes, w, h);
    gl.uniform1f(this.U.uTime, time);

    type Item = { depth: number; draw: () => void };
    const items: Item[] = [];
    const sunV = this.toCam([0, 0, 0]), sunS = this.toScreen(sunV);
    items.push({ depth: sunV[2], draw: () => {
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform1i(this.U.uKind, 9); gl.uniform1f(this.U.uRing, 0);
      gl.uniform2f(this.U.uCenter, sunS[0], sunS[1]); gl.uniform1f(this.U.uHalf, 0.16 * sunS[2]); gl.uniform1f(this.U.uQuad, 4.6);
      gl.uniform1f(this.U.uDim, 1); gl.uniform1f(this.U.uSunGlow, 0.9);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    } });
    this.projected.length = 0;
    this.planets.forEach((pl, i) => {
      const a = theta - i * (Math.PI / 2);
      const wp = [Math.cos(a), 0, Math.sin(a)];
      const v = this.toCam(wp), s = this.toScreen(v);
      const focus = Math.max(0, Math.sin(a)) ** 6;     // 1 only at the very front
      const rad = pl.size * (1 + 0.5 * focus) * s[2];
      const dim = 0.55 + 0.45 * (Math.sin(a) * 0.5 + 0.5);
      this.projected[i] = { x: s[0], y: s[1], r: rad, depth: v[2], focus, front: Math.sin(a) };
      const sun = this.dirView([-wp[0], -wp[1], -wp[2]]);
      const ringN = this.dirView([Math.sin(pl.tilt) * 0.6, Math.cos(pl.tilt), 0]);
      items.push({ depth: v[2], draw: () => {
        gl.uniform1i(this.U.uKind, pl.kind);
        gl.uniform3fv(this.U.uA, pl.a); gl.uniform3fv(this.U.uB, pl.b); gl.uniform3fv(this.U.uC, pl.c); gl.uniform3fv(this.U.uRim, pl.rim);
        gl.uniform3fv(this.U.uSun, sun); gl.uniform3fv(this.U.uRingN, ringN);
        gl.uniform1f(this.U.uSpin, reduce ? 0.6 : time * pl.spin); gl.uniform1f(this.U.uTilt, pl.tilt);
        gl.uniform1f(this.U.uRing, pl.ring ? 1 : 0);
        gl.uniform2f(this.U.uCenter, s[0], s[1]); gl.uniform1f(this.U.uHalf, rad); gl.uniform1f(this.U.uQuad, pl.ring ? 2.15 : 1.35);
        gl.uniform1f(this.U.uDim, dim);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      } });
    });
    items.sort((x, y) => y.depth - x.depth).forEach((it) => it.draw());
    gl.disableVertexAttribArray(ac);
    return this.projected;
  }

  dispose() {
    const gl = this.gl;
    // Free GPU objects but keep the context: the same canvas can be set up again (React re-mounts in dev, HMR).
    if (gl.isContextLost()) return;
    gl.deleteBuffer(this.quad); gl.deleteBuffer(this.pts); gl.deleteProgram(this.prog); gl.deleteProgram(this.pprog);
  }
}

function link(gl: WebGLRenderingContext, vs: string, fs: string) {
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    return s;
  };
  const p = gl.createProgram()!;
  gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link");
  return p;
}
const sub = (a: number[], b: number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: number[]) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
