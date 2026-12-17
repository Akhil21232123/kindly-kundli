"use client";
/** Daily Kalesh profile switcher pill (owner spec, 17 Dec): "Name (Rashi) ▾" → saved profiles, or "+ Check someone else". */
import { useState } from "react";
import { BottomSheet } from "@/components/ds/BottomSheet";
import RashiSetup, { type DailySky } from "./RashiSetup";

export function DailyWho({ label, skies, current }: { label: string; skies: DailySky[]; current: string | null }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="dk-who" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={`${label}. Switch profile`}>
        <b>{label}</b><svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      <BottomSheet open={open} onClose={() => setOpen(false)} title="Whose day?" maxHeight="85svh" className="ps-sheet">
        <div className="px-5 pb-5"><RashiSetup skies={skies} current={current} who={skies.length ? "them" : "you"} onSaved={() => setOpen(false)} /></div>
      </BottomSheet>
    </>
  );
}
