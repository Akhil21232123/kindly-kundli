"use client";
/** The still birth sky behind a Cosmic ID / 2027 page. */
import { useMemo } from "react";
import { SkyStage, type SkyScene } from "@/components/sky";
import type { SkyView } from "@/lib/cosmic";
import { viewBodies } from "./sky-view";

export function StillSky({ sky, labels = "moon", dim = 0.15, lift = 0, deg = true }: { sky: SkyView | null; labels?: "moon" | "all" | "none"; dim?: number; lift?: number; deg?: boolean }) {
  const scene = useMemo<SkyScene>(() => sky
    ? { kind: "still", lat: sky.lat, lst: sky.lst, bodies: viewBodies(sky, { labels, deg }), ayanamsa: sky.ayanamsa ?? undefined }
    : { kind: "live", place: { lat: 28.61, lon: 77.21 } }, [sky, labels, deg]);
  return <SkyStage scene={scene} dim={dim} lift={lift} />;
}
