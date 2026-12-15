/** Engine chart → SkyStage bodies. Positions come from the engine (chart.sky); labels from the computed placements. */
import type { ChartV2 } from "@/lib/engine-types";
import type { SkyBody } from "./SkyRenderer";
import { GRAHA_HINDI } from "./sky-math";

/**
 * `labels`: "moon" labels only the Moon (default; uncluttered), "all" labels every visible graha, "none" for share-safe
 * backgrounds. `tone` colours the whole set (pair view: person B in brass). `who` prefixes the label ("Chandra · Riya").
 */
export function skyBodies(chart: Pick<ChartV2, "sky" | "planets">, opts: { labels?: "moon" | "all" | "none"; tone?: "bone" | "brass"; who?: string } = {}): SkyBody[] {
  const sky = chart.sky?.bodies; if (!sky) return [];
  const labels = opts.labels ?? "moon";
  return Object.entries(sky).map(([key, [ra, dec]]) => {
    const p = chart.planets.find((x) => x.planet === key);
    const show = labels === "all" || (labels === "moon" && key === "Moon");
    const name = GRAHA_HINDI[key] ?? key;
    return {
      key, ra, dec, big: key === "Moon", tone: opts.tone,
      label: show ? (opts.who ? `${name} · ${opts.who.length > 12 ? opts.who.slice(0, 11) + "…" : opts.who}` : name) : undefined,  // long nicknames ran under the score disc (QA L4)
      sub: show && p ? `${(p.rashi ?? p.sign).toUpperCase()}${opts.who ? "" : ` ${String(Math.floor(p.degree)).padStart(2, "0")}°`} · ${p.nakshatra.toUpperCase()}` : undefined,  // no degree for people in a match (each sees the other's)
    };
  });
}
