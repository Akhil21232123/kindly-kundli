/**
 * Public sky data (QA v4 B1): full planet positions + exact LST/lat/ayanamsa let anyone solve back to the birth
 * date, time and city. Anyone who isn't the owner gets only the Moon (rounded to 1°), the LST rounded to 15° and the
 * latitude to a whole degree. With no Sun, no slow planets and no precise ayanamsa the birth moment can't be
 * recovered, yet the picture is the same: the Moon among the same stars.
 */
export type RawSky = { lat: number; lst: number; bodies: Record<string, [number, number]> };
export const PUBLIC_AYANAMSA = 24;

export function publicSky<T extends RawSky>(s: T): RawSky {
  const m = s.bodies.Moon;
  return {
    lat: Math.round(s.lat),
    lst: (Math.round(s.lst / 15) * 15) % 360,
    bodies: m ? { Moon: [Math.round(m[0]), Math.round(m[1])] } : {},
  };
}
