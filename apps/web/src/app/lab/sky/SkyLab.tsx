"use client";
/** Dev-only harness for <SkyStage> scenes (not linked anywhere; noindex). ?scene=live|rewind|still|pair */
import { useMemo, useRef, useState } from "react";
import { SkyStage, SolarOpening, type SkyScene, type SkyBody, dateFromJd } from "@/components/sky";

const JAIPUR = { lat: 26.9124, lon: 75.7873 };
const A: SkyBody[] = [
  { key: "Moon", ra: 177.03, dec: 6.426, big: true, label: "Chandra", sub: "KANYA 00° · UTTARA PHALGUNI" },
  { key: "Jupiter", ra: 130.894, dec: 19.037 }, { key: "Saturn", ra: 84.021, dec: 22.376 }, { key: "Mars", ra: 297.755, dec: -21.997 },
];
const B: SkyBody[] = [{ key: "Moon", ra: (typeof location !== "undefined" && location.search.includes("far")) ? 318.5 : 214.4, dec: (typeof location !== "undefined" && location.search.includes("far")) ? -16.2 : -12.1, big: true, tone: "brass", label: "Chandra · Them", sub: "TULA 21° · VISHAKHA" }];

export function SkyLab() {
  const [kind, setKind] = useState<SkyScene["kind"]>(() => (typeof location !== "undefined" ? (new URLSearchParams(location.search).get("scene") as SkyScene["kind"]) : null) ?? "live");
  const yr = useRef<HTMLDivElement>(null);
  const [solar, setSolar] = useState(() => typeof location !== "undefined" && new URLSearchParams(location.search).get("solar") === "1");
  const scene = useMemo<SkyScene>(() => {
    if (kind === "rewind") return { kind, place: JAIPUR, birthJd: 2452744.215277778, bodies: A };
    if (kind === "still") return { kind, lat: 26.9, lst: 175.747, bodies: A };
    if (kind === "pair") return { kind, lat: JAIPUR.lat, a: A, b: B };
    return { kind: "live", place: JAIPUR };
  }, [kind]);
  return (
    <main style={{ position: "fixed", inset: 0, zIndex: 90 }}>
      <SkyStage scene={scene} onFrame={(i) => { if (yr.current) yr.current.textContent = `${i.phase} · ${dateFromJd(i.jd).getUTCFullYear()} · ${i.tier}${i.belowHorizon ? " · below" : ""}`; }} />
      {solar && <SolarOpening onDone={() => setSolar(false)} />}
      <div ref={yr} className="t-data" style={{ position: "absolute", top: 12, left: 12 }} />
      <div style={{ position: "absolute", bottom: 16, left: 12, display: "flex", gap: 8 }}>
        {(["live", "rewind", "still", "pair"] as const).map((k) => <button key={k} className="btn-ghost" onClick={() => setKind(k)}>{k}</button>)}
      </div>
    </main>
  );
}
