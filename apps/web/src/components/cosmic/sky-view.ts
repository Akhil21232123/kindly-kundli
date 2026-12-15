/** IdView.sky (from the server) → SkyStage bodies + rewind place. Client-safe. */
import type { IdView, SkyView } from "@/lib/cosmic";
import { GRAHA_HINDI, gmst, type SkyBody } from "@/components/sky";

export function viewBodies(sky: SkyView, opts: { labels?: "moon" | "all" | "none"; tone?: "bone" | "brass"; who?: string; deg?: boolean } = {}): SkyBody[] {
  // the degree is only for the person's own sky: visitors and the other person in a match see rashi · nakshatra
  const deg = opts.deg !== false && !opts.who;
  const labels = opts.labels ?? "moon";
  return Object.entries(sky.bodies).map(([key, [ra, dec]]) => {
    const p = sky.planets.find((x) => x.planet === key);
    const show = labels === "all" || (labels === "moon" && key === "Moon");
    const name = GRAHA_HINDI[key] ?? key;
    return {
      key, ra, dec, big: key === "Moon", tone: opts.tone,
      label: show ? (opts.who ? `${name} · ${opts.who}` : name) : undefined,
      sub: show && p ? `${p.rashi.toUpperCase()}${deg ? ` ${String(Math.floor(p.degree)).padStart(2, "0")}°` : ""} · ${p.nakshatra.toUpperCase()}` : undefined,
    };
  });
}

/** Longitude that reproduces the stored birth LST at the birth moment (the stored sky has no city coordinates). */
export function rewindPlace(v: IdView): { lat: number; lon: number } | null {
  if (!v.sky || !v.birth?.jd) return null;
  const lon = ((v.sky.lst - gmst(v.birth.jd)) % 360 + 540) % 360 - 180;
  return { lat: v.sky.lat, lon };
}
