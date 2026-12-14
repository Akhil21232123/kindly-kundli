"use client";
/** Both people's real birth skies on one celestial sphere (A in bone, B in brass). Older checks without chart.sky get a live sky. */
import { useMemo } from "react";
import { SkyStage, skyBodies, type SkyScene } from "@/components/sky";
import type { ChartV2 } from "@/lib/engine-types";
import type { FreeResult, SkyChart } from "@/lib/check-view";

const INDIA = { lat: 23.2, lon: 77.4 };
const asChart = (s: SkyChart) => ({ sky: { jd: 0, ...s.sky }, planets: s.planets as ChartV2["planets"] });

export function PairSky({ r, dim = 0 }: { r: FreeResult; dim?: number }) {
  const scene = useMemo<SkyScene>(() => {
    const s = r.sky;
    if (!s) return { kind: "live", place: INDIA };
    return {
      kind: "pair", lat: s.a.sky.lat,
      a: skyBodies(asChart(s.a), { tone: "bone", who: r.people[0].label }),
      b: skyBodies(asChart(s.b), { tone: "brass", who: r.people[1].label, labels: "moon" }),
      ayanamsa: s.ayanamsa ?? undefined,
    };
  }, [r]);
  return <SkyStage scene={scene} dim={dim} />;
}
