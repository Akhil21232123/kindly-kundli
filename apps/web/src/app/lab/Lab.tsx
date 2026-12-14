"use client";
import { useEffect, useState } from "react";
import { ZodiacWheel, SkyTable, KundliChart, SplitFlap, ComputeLog, SealedScore, SaturnMark, type Body } from "@/components/instrument";
import { tierPrice } from "@/lib/pricing";

export default function Lab() {
  const [bodies, setBodies] = useState<Body[] | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => { fetch("/api/sky").then((r) => r.json()).then((j) => setBodies(j.bodies)); const t = setTimeout(() => setOpen(true), 6000); return () => clearTimeout(t); }, []);
  return (
    <div style={{ padding: 24, display: "grid", gap: 32, gridTemplateColumns: "520px 1fr", alignItems: "start" }}>
      <ZodiacWheel bodies={bodies} size={520} caption="FIG. 01 — SKY NOW · SIDEREAL (LAHIRI)" markSign={4} />
      <div style={{ display: "grid", gap: 24 }}>
        <div style={{ display: "flex", gap: 16, alignItems: "center" }}><SaturnMark size={48} /><SaturnMark size={24} /><span className="t-hero">Kindly check your <span style={{ color: "var(--signal-ink)" }}>kundli</span>.</span></div>
        <SkyTable bodies={bodies} />
        <div style={{ fontSize: 40 }}><SplitFlap value={tierPrice("match")} /> <SplitFlap value="2026" /></div>
        <SealedScore sealed={!open} value={open ? 62 : null} />
        <ComputeLog lines={[
          { k: "RESOLVE", v: "Jaipur, RJ → 26.912°N 75.787°E · IST +05:30", status: "ok" },
          { k: "JULIAN DAY", v: "2452744.354", status: "ok" },
          { k: "AYANAMSA", v: "Lahiri 23°51′", status: "ok" },
          { k: "MOON", v: "Simha 14°02′ · Purva Phalguni p1", status: "ok" },
          { k: "ASHTAKOOTA", v: "8/8 kootas", status: "…" },
        ]} />
        <KundliChart lagnaSign={1} planets={[{ id: "SU", signIndex: 0 }, { id: "MO", signIndex: 4 }, { id: "MA", signIndex: 4 }, { id: "ME", signIndex: 11 }, { id: "JU", signIndex: 3 }, { id: "VE", signIndex: 10 }, { id: "SA", signIndex: 1, retrograde: true }, { id: "RA", signIndex: 0 }, { id: "KE", signIndex: 6 }]} size={360} />
      </div>
    </div>
  );
}
