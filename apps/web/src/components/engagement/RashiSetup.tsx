"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Card, CityCombobox, DateSegments, Icon, Mascot, Segmented, TimeInput, type City } from "@/components/ds";
import { RASHIS, SIGNS } from "@/lib/engagement/archetype";

/** One-time setup: pick your moon rashi, or compute it from birth details (details are NOT stored). */
export default function RashiSetup({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [tab, setTab] = useState<"pick" | "birth">("pick");
  const [dob, setDob] = useState("");
  const [time, setTime] = useState<string | null>(null);
  const [city, setCity] = useState<City | null>(null);
  const [busy, setBusy] = useState<number | "birth" | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [fieldErr, setFieldErr] = useState<{ dob?: string; city?: string }>({});

  async function save(body: object, which: number | "birth") {
    setBusy(which); setErr(null);
    const r = await fetch("/api/engagement/profile", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    setBusy(null);
    if (!r.ok) { setErr(j.error ?? "Something broke."); return; }
    router.refresh();
  }

  function findMoon() {
    const e = { dob: dob ? undefined : "Enter the full date: DD / MM / YYYY.", city: city ? undefined : "Pick a city from the list so we get the coordinates right." };
    setFieldErr(e);
    if (e.dob || e.city) return;
    save({ birth: { birth_date: dob, birth_time: time, place_id: city!.id } }, "birth");
  }

  const body = (
    <div className="space-y-5">
      <Segmented<"pick" | "birth"> label="How do you want to set your Moon rashi?" value={tab} onChange={setTab}
        options={[{ value: "pick", label: "I know it", icon: "moon" }, { value: "birth", label: "Work it out", icon: "star" }]} />
      {tab === "pick" ? (
        <ul className="grid grid-cols-3 gap-2 desk:grid-cols-4">
          {RASHIS.map((r, i) => (
            <li key={r}>
              <button type="button" disabled={busy !== null} onClick={() => save({ pick: i }, i)} aria-busy={busy === i || undefined}
                className="flex min-h-16 w-full flex-col items-center justify-center rounded-sm border border-subtle bg-surface-3 px-2 py-2 text-center transition-[border-color,transform] duration-150 hover:border-gold-400 active:scale-[.97] disabled:opacity-60">
                <span className="t-body-strong leading-tight">{r}</span>
                <span className="t-micro text-muted">{SIGNS[i]}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="space-y-4">
          <DateSegments id="rs-dob" mode="self" label="Your date of birth" value={dob} onChange={setDob} error={fieldErr.dob} />
          <TimeInput id="rs-time" value={time} onChange={setTime} />
          <CityCombobox id="rs-city" value={city} onChange={(c) => { setCity(c); if (c) setFieldErr((f) => ({ ...f, city: undefined })); }} error={fieldErr.city} />
          <p className="t-micro flex items-start gap-2 text-muted"><Icon name="shield" size={16} className="mt-0.5 shrink-0" />We keep only the computed signs. Your birth date, time and city are not stored. Time adds your Lagna.</p>
          <Button variant={compact ? "secondary" : "primary"} size="L" block loading={busy === "birth"} loadingLabel="Reading the sky" onClick={findMoon}>Find my Moon</Button>
        </div>
      )}
      <div aria-live="polite">{err && <p role="alert" className="t-micro flex items-center gap-2 text-error-400"><Icon name="alert" size={16} />{err}</p>}</div>
    </div>
  );

  if (compact) return body;
  return (
    <Card elevation={3} className="space-y-5">
      <div className="flex items-center gap-4">
        <Mascot pose="listening" size={64} animated={false} decorative />
        <div>
          <p className="t-kicker">One-time setup</p>
          <h2 className="t-h3 mt-1">First, your Moon rashi</h2>
        </div>
      </div>
      <p className="t-body text-secondary">Vedic forecasts run on your Moon sign, not the sun sign from Instagram.</p>
      {body}
    </Card>
  );
}
