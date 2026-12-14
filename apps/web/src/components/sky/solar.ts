/**
 * Heliocentric planet positions from JPL's "Keplerian Elements for Approximate Positions of the Major Planets"
 * (Standish, valid 1800–2050, ~arc-minute accuracy for the inner planets, well under a degree for the outer ones).
 * Display only: the opening film. Astrology positions come from the engine.
 */
import { RAD, lahiri, RASHI } from "./sky-math";

type El = [a: number, e: number, I: number, L: number, w: number, O: number];
const EL: Record<string, [El, El]> = {
  Mercury: [[0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593], [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081]],
  Venus: [[0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255], [0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418]],
  Earth: [[1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0], [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0]],
  Mars: [[1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891], [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343]],
  Jupiter: [[5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909], [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106]],
  Saturn: [[9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448], [-0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794]],
};
export const SOLAR_ORDER = ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn"] as const;
export const SOLAR_HINDI: Record<string, string> = { Mercury: "Budh", Venus: "Shukra", Earth: "Prithvi", Mars: "Mangal", Jupiter: "Guru", Saturn: "Shani", Sun: "Surya" };

/** Heliocentric ecliptic J2000 coordinates (AU). */
export function helio(name: string, jd: number): [number, number, number] {
  const T = (jd - 2451545) / 36525, [e0, r] = EL[name];
  const [a, e, I, L, w, O] = e0.map((v, i) => v + r[i] * T);
  let M = ((L - w) % 360 + 540) % 360 - 180;
  const ed = e / RAD; let E = M + ed * Math.sin(M * RAD);
  for (let k = 0; k < 6; k++) { const dM = M - (E - ed * Math.sin(E * RAD)); E += dM / (1 - e * Math.cos(E * RAD)); }
  const xp = a * (Math.cos(E * RAD) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(E * RAD);
  const om = (w - O) * RAD, Or = O * RAD, Ir = I * RAD;
  const x = (Math.cos(om) * Math.cos(Or) - Math.sin(om) * Math.sin(Or) * Math.cos(Ir)) * xp + (-Math.sin(om) * Math.cos(Or) - Math.cos(om) * Math.sin(Or) * Math.cos(Ir)) * yp;
  const y = (Math.cos(om) * Math.sin(Or) + Math.sin(om) * Math.cos(Or) * Math.cos(Ir)) * xp + (-Math.sin(om) * Math.sin(Or) + Math.cos(om) * Math.cos(Or) * Math.cos(Ir)) * yp;
  const z = Math.sin(om) * Math.sin(Ir) * xp + Math.cos(om) * Math.sin(Ir) * yp;
  return [x, y, z];
}

/** Geocentric sidereal (Lahiri) rashi + degree of a planet (or the Sun) as seen from Earth. */
export function siderealFromEarth(name: string, jd: number): { rashi: string; deg: number; lon: number } {
  const E = helio("Earth", jd), P = name === "Sun" ? [0, 0, 0] : helio(name, jd);
  // J2000 ecliptic -> of-date: add general precession (~50.29"/yr) before subtracting Lahiri
  const prec = ((jd - 2451545) / 365.25) * (50.29 / 3600);
  const trop = (Math.atan2(P[1] - E[1], P[0] - E[0]) / RAD + prec + 720) % 360;
  const lon = (trop - lahiri(jd) + 360) % 360;
  return { rashi: RASHI[Math.floor(lon / 30)], deg: lon % 30, lon };
}

/** Orbital period (days) for drawing orbits. */
export const orbitDays = (name: string) => 365.25 * Math.pow(EL[name][0][0], 1.5);
