"use client";
/** Paid score (design v3): the shutter opens and the split-flap lands on the real score. Guna Milan in mono. No confetti. */
import { SealedScore } from "../instrument";

export default function ScoreReveal({ score, total, band }: { id: string; score: number; total: number; band: string }) {
  const label = band === "excellent" ? "Rare match" : band === "good" ? "Solid match" : band === "average" ? "Mixed signals" : "Plot-twist pairing";
  return (
    <section className="border border-[var(--ink)] p-6">
      <p className="t-label" style={{ color: "var(--ink-3)" }}>Your compatibility</p>
      <div className="mt-4"><SealedScore sealed={false} value={score} /></div>
      <p className="t-data mt-4">Guna Milan {total}/36 · {label}</p>
    </section>
  );
}
