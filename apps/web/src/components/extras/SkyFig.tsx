"use client";
/**
 * Today's real sky (GET /api/sky: Swiss Ephemeris, sidereal Lahiri) as a figure: the ZodiacWheel, and optionally
 * the SkyTable / a transit table. No data → the dial without planets (never fake positions).
 */
import { useEffect, useState } from "react";
import { GRAHA_NAME, SkyTable, ZodiacWheel, degInSign, nakshatraOf, rashiOf, type Body } from "@/components/instrument";
import { Fig } from "./ui";

type SkyBody = Body & { name?: string; speed?: number };
let cache: Promise<{ at: string; bodies: SkyBody[] } | null> | null = null;
export function loadSky() {
  cache ??= fetch("/api/sky").then((r) => (r.ok ? r.json() : null)).catch(() => null);
  return cache;
}
export function useSky() {
  const [s, setS] = useState<{ at: string; bodies: SkyBody[] } | null>(null);
  useEffect(() => { let live = true; loadSky().then((x) => { if (live) setS(x); }); return () => { live = false; }; }, []);
  return s;
}

const istTime = (iso: string) => new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }).toUpperCase();

export function SkyFig({ n = "01", title = "THE SKY RIGHT NOW · SIDEREAL (LAHIRI)", markSign = null, size = 560, table = false, scrollRotate = 0, className = "" }: {
  n?: string; title?: string; markSign?: number | null; size?: number; table?: boolean; scrollRotate?: number; className?: string;
}) {
  const sky = useSky();
  return (
    <div className={className}>
      <Fig cap={`FIG. ${n} — ${title}`} capRight={sky ? `${istTime(sky.at)} IST` : "IST"}>
        <ZodiacWheel bodies={sky?.bodies ?? null} size={size} markSign={markSign} scrollRotate={scrollRotate} className="mx-auto" />
      </Fig>
      {table && <div className="mt-8"><SkyTable bodies={sky?.bodies ?? null} /></div>}
    </div>
  );
}

/** TAB. of today's transits with nakshatra and motion, for the Kalesh Decoder. */
export function TransitTable({ n = "01", caption = "TODAY'S TRANSITS · SIDEREAL (LAHIRI)" }: { n?: string; caption?: string }) {
  const sky = useSky();
  const rows = sky?.bodies ?? null;
  return (
    <table className="x-table">
      <caption>TAB. {n} — {caption}</caption>
      <thead><tr><th>Graha</th><th>Rashi</th><th className="num">Deg</th><th className="max-[430px]:hidden">Nakshatra</th><th className="num">Motion</th></tr></thead>
      <tbody>
        {(rows ?? ["SU", "MO", "MA", "ME", "JU", "VE", "SA", "RA", "KE"].map((id) => ({ id, lon: NaN } as SkyBody))).map((b) => {
          const ok = !Number.isNaN(b.lon);
          return (
            <tr key={b.id}>
              <td>{b.id} <span className="x-muted">{GRAHA_NAME[b.id]}</span></td>
              <td>{ok ? rashiOf(b.lon) : "—"}</td>
              <td className="num">{ok ? degInSign(b.lon) : "—"}</td>
              <td className="max-[430px]:hidden">{ok ? nakshatraOf(b.lon) : "—"}</td>
              <td className="num">{!ok ? "—" : b.retrograde ? "R" : "D"}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
