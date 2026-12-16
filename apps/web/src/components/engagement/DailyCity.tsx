"use client";
/**
 * Daily Kalesh "which city" chip: sunrise, Rahu Kaal and the choghadiya are local, so the person can say where they
 * are today. Picking saves a cookie (POST /api/engagement/profile { city }) and re-renders the day; "back to …"
 * clears it (birth city for one of their skies, else New Delhi).
 */
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { BottomSheet } from "@/components/ds/BottomSheet";
import { CityCombobox, type City } from "@/components/ds";
import { Btn } from "@/components/film";
import { postJSON } from "@/lib/net";

export function DailyCity({ name, picked, fallback }: { name: string; picked: boolean; fallback: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [city, setCity] = useState<City | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState<"pick" | "reset" | null>(null);
  const [pending, start] = useTransition();
  const [saved, setSaved] = useState(false);
  // keep the sheet busy until the re-rendered day is on screen, then close it
  useEffect(() => {
    if (!saved || pending) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaved(false); setSaving(null); setOpen(false); setCity(null);
  }, [saved, pending]);

  async function save(id: number | null, which: "pick" | "reset") {
    setSaving(which); setErr(null);
    const r = await postJSON("/api/engagement/profile", { city: id }, "Couldn't change the city. Try again.");
    if (!r.ok) { setSaving(null); setErr(r.error); return; }
    setSaved(true);
    start(() => router.refresh());
  }

  return (
    <>
      <button type="button" className="ps-chip" onClick={() => setOpen(true)} aria-haspopup="dialog"><b>{name}</b><span>city</span></button>
      <BottomSheet open={open} onClose={() => setOpen(false)} title="Where are you today?" maxHeight="85svh" className="ps-sheet">
        <div className="dk-citysheet">
          <p className="dk-muted">Sunrise, Rahu Kaal and the choghadiya windows depend on where you are. Your Chandra rashi doesn&apos;t change.</p>
          <CityCombobox id="dk-city" label="City" name="daily_city" placeholder="Start typing a city" value={city} onChange={setCity} />
          <Btn block glyph="→" busy={saving === "pick"} disabled={!city || saving !== null} onClick={() => city && save(city.id, "pick")}>
            {saving === "pick" ? "Finding sunrise…" : city ? `Use ${city.label.split(",")[0]}` : "Pick a city above"}
          </Btn>
          {picked && <Btn block variant="line" busy={saving === "reset"} disabled={saving !== null} onClick={() => save(null, "reset")}>Back to {fallback}</Btn>}
          <div aria-live="polite">{err && <p className="dk-err" role="alert">{err}</p>}</div>
        </div>
      </BottomSheet>
    </>
  );
}
