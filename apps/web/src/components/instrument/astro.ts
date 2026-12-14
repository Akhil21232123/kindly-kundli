/** Shared astronomy helpers for the instrument components (pure, no React). */

export const RASHI = ["MESHA", "VRISHABHA", "MITHUNA", "KARKA", "SIMHA", "KANYA", "TULA", "VRISHCHIKA", "DHANU", "MAKARA", "KUMBHA", "MEENA"] as const;
export const RASHI_SHORT = ["MES", "VRS", "MIT", "KAR", "SIM", "KAN", "TUL", "VRC", "DHA", "MAK", "KUM", "MEE"] as const;
export const NAKSHATRA = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha", "Magha",
  "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula",
  "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati",
] as const;
/** 2-letter graha ids in classical order. */
export const GRAHA = ["SU", "MO", "MA", "ME", "JU", "VE", "SA", "RA", "KE"] as const;
export const GRAHA_NAME: Record<string, string> = { SU: "Sun", MO: "Moon", MA: "Mars", ME: "Mercury", JU: "Jupiter", VE: "Venus", SA: "Saturn", RA: "Rahu", KE: "Ketu" };
export const NAME_TO_ID: Record<string, string> = Object.fromEntries(Object.entries(GRAHA_NAME).map(([k, v]) => [v, k]));
export const SIGN_INDEX: Record<string, number> = {
  Aries: 0, Taurus: 1, Gemini: 2, Cancer: 3, Leo: 4, Virgo: 5, Libra: 6, Scorpio: 7, Sagittarius: 8, Capricorn: 9, Aquarius: 10, Pisces: 11,
  Mesha: 0, Vrishabha: 1, Mithuna: 2, Karka: 3, Simha: 4, Kanya: 5, Tula: 6, Vrishchika: 7, Dhanu: 8, Makara: 9, Kumbha: 10, Meena: 11,
};

export type Body = { id: string; lon: number; retrograde?: boolean };

const norm = (d: number) => ((d % 360) + 360) % 360;

/** "22°14′" within the sign. */
export function degInSign(lon: number): string {
  const x = norm(lon) % 30;
  let d = Math.floor(x), m = Math.round((x - d) * 60);
  if (m === 60) { d += 1; m = 0; }
  return `${String(d).padStart(2, "0")}°${String(m).padStart(2, "0")}′`;
}
export const rashiOf = (lon: number) => RASHI[Math.floor(norm(lon) / 30)];
export const nakshatraOf = (lon: number) => NAKSHATRA[Math.floor(norm(lon) / (360 / 27))];
export const padaOf = (lon: number) => 1 + Math.floor((norm(lon) % (360 / 27)) / (360 / 108));

/**
 * Screen position on a dial: 0° Mesha at 9 o'clock, longitude increasing counter-clockwise (through 6 o'clock),
 * like a printed chart wheel. Returns [x, y] in a coordinate system centred on 0,0.
 */
export function polar(lon: number, r: number): [number, number] {
  const a = ((180 + lon) * Math.PI) / 180;
  return [r * Math.cos(a), -r * Math.sin(a)];
}

/** Spread bodies that sit within `minSep` degrees of each other onto inner lanes. */
export function lanes(bodies: Body[], minSep = 9): Map<string, number> {
  const sorted = [...bodies].sort((a, b) => norm(a.lon) - norm(b.lon));
  const lane = new Map<string, number>();
  const placed: { lon: number; lane: number }[] = [];
  for (const b of sorted) {
    let l = 0;
    while (placed.some((p) => p.lane === l && Math.min(Math.abs(p.lon - norm(b.lon)), 360 - Math.abs(p.lon - norm(b.lon))) < minSep)) l++;
    placed.push({ lon: norm(b.lon), lane: l });
    lane.set(b.id, l);
  }
  return lane;
}

export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
