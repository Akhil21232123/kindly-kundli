/**
 * Pure sky maths for drawing the real night sky (display only; astrology is computed by services/astro).
 * Angles in degrees unless named *Rad. Coordinates: RA/Dec J2000-ish (good to well under a pixel at phone scale).
 */
export const RAD = Math.PI / 180;

export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
/** 0..1 progress of t through [a, b]. */
export const win = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);

export const jdFromDate = (d: Date) => d.getTime() / 864e5 + 2440587.5;
export const dateFromJd = (jd: number) => new Date((jd - 2440587.5) * 864e5);

/** Greenwich mean sidereal time (deg). */
export const gmst = (jd: number) => (((280.46061837 + 360.98564736629 * (jd - 2451545)) % 360) + 360) % 360;
/** Local sidereal time (deg) for east longitude `lon`. */
export const lstOf = (jd: number, lon: number) => (gmst(jd) + lon + 720) % 360;

/** Unit vector (x east, y north, z up) plus altitude and azimuth in degrees. */
export type AltAz = [x: number, y: number, z: number, alt: number, az: number];
export function altaz(ra: number, dec: number, lst: number, lat: number): AltAz {
  const H = (lst - ra) * RAD, d = dec * RAD, l = lat * RAD;
  const sa = Math.sin(d) * Math.sin(l) + Math.cos(d) * Math.cos(l) * Math.cos(H);
  const alt = Math.asin(clamp(sa, -1, 1));
  const az = Math.atan2(-Math.sin(H) * Math.cos(d), Math.sin(d) * Math.cos(l) - Math.cos(d) * Math.sin(l) * Math.cos(H));
  return [Math.cos(alt) * Math.sin(az), Math.cos(alt) * Math.cos(az), Math.sin(alt), alt / RAD, ((az / RAD) + 360) % 360];
}

/** Lahiri ayanamsa (deg), linear approximation good to ~0.01° over 1950–2050. Use chart.ayanamsa when you have it. */
export const lahiri = (jd: number) => 23.853 + ((jd - 2451545) / 365.25) * 0.013969;

/** Ecliptic (tropical λ, β=0) → equatorial RA/Dec. */
export function eclToEq(lambda: number, eps = 23.4393): [number, number] {
  const l = lambda * RAD, e = eps * RAD;
  const ra = Math.atan2(Math.sin(l) * Math.cos(e), Math.cos(l)) / RAD;
  const dec = Math.asin(Math.sin(e) * Math.sin(l)) / RAD;
  return [(ra + 360) % 360, dec];
}

/** Ecliptic points every `step`° of SIDEREAL longitude: [ra, dec, siderealLon]. */
export function eclipticPoints(ayanamsa: number, step = 2): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let s = 0; s <= 360; s += step) {
    const [ra, dec] = eclToEq(s + ayanamsa);
    out.push([ra, dec, s % 360]);
  }
  return out;
}

export type Camera = { f: number[]; r: number[]; u: number[]; S: number; cx: number; cy: number; w: number; h: number };
/** Stereographic camera looking at azimuth/altitude `az`,`alt` with horizontal field of view `fov` (deg). */
export function camera(az: number, alt: number, fov: number, w: number, h: number, cyFrac = 0.36): Camera {
  const a = az * RAD, b = alt * RAD;
  const f = [Math.cos(b) * Math.sin(a), Math.cos(b) * Math.cos(a), Math.sin(b)];
  const r = [Math.cos(a), -Math.sin(a), 0];
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  return { f, r, u, S: (w / 2) / Math.tan((fov * RAD) / 4), cx: w / 2, cy: h * cyFrac, w, h };
}
export function project(v: ArrayLike<number>, c: Camera): [number, number] | null {
  const z = v[0] * c.f[0] + v[1] * c.f[1] + v[2] * c.f[2];
  if (z < -0.35) return null;
  const x = v[0] * c.r[0] + v[1] * c.r[1] + v[2] * c.r[2];
  const y = v[0] * c.u[0] + v[1] * c.u[1] + v[2] * c.u[2];
  return [c.cx + (x / (1 + z)) * c.S, c.cy - (y / (1 + z)) * c.S];
}

const BV: [number, [number, number, number]][] = [[-0.3, [170, 195, 255]], [0, [214, 226, 255]], [0.4, [250, 248, 242]], [0.8, [255, 236, 205]], [1.3, [255, 210, 160]], [2, [255, 180, 120]]];
/** Star colour from B−V index. */
export function bvColor(bv: number): [number, number, number] {
  for (let i = 1; i < BV.length; i++) if (bv <= BV[i][0]) {
    const k = clamp((bv - BV[i - 1][0]) / (BV[i][0] - BV[i - 1][0]));
    return BV[i - 1][1].map((c, j) => Math.round(c + (BV[i][1][j] - c) * k)) as [number, number, number];
  }
  return BV[BV.length - 1][1];
}

/** Deterministic Indian-rooftop skyline altitude (deg) at azimuth `az`: water tanks, stairwells, the odd tower. */
export function skyline(az: number): number {
  const k = Math.floor((((az % 360) + 360) % 360) / 2.2);
  const h = ((Math.sin(k * 12.9898) * 43758.5453) % 1 + 1) % 1;
  let a = 0.7 + h * 3.2;
  if (h > 0.78) a += 1.6;
  if ((k * 7) % 11 === 3) a += 2.4;
  return a;
}

export const RASHI = ["Mesha", "Vrishabha", "Mithuna", "Karka", "Simha", "Kanya", "Tula", "Vrishchika", "Dhanu", "Makara", "Kumbha", "Meena"] as const;
export const GRAHA_HINDI: Record<string, string> = { Sun: "Surya", Moon: "Chandra", Mars: "Mangal", Mercury: "Budh", Jupiter: "Guru", Venus: "Shukra", Saturn: "Shani" };
