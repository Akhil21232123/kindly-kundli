"use client";
/** Daily Kalesh "whose day" chip: name/rashi + "change" → the same chooser in a sheet. */
import { useState } from "react";
import { BottomSheet } from "@/components/ds/BottomSheet";
import RashiSetup, { type DailySky } from "./RashiSetup";

export function DailyWho({ label, skies, current }: { label: string; skies: DailySky[]; current: string | null }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="ps-chip" onClick={() => setOpen(true)} aria-haspopup="dialog"><b>{label}</b><span>change</span></button>
      <BottomSheet open={open} onClose={() => setOpen(false)} title="Whose day?" maxHeight="85svh" className="ps-sheet">
        <div className="px-5 pb-5"><RashiSetup compact skies={skies} current={current} onSaved={() => setOpen(false)} /></div>
      </BottomSheet>
    </>
  );
}
