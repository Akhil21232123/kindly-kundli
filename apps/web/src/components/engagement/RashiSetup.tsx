"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, CityCombobox, DateSegments, Segmented, TimeInput, type City } from "@/components/ds";
import { Err, Notice, Panel } from "@/components/extras/ui";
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
        options={[{ value: "pick", label: "I know it" }, { value: "birth", label: "Work it out" }]} />
      {tab === "pick" ? (
        <ul className="grid grid-cols-3 border-l border-t border-ink desk:grid-cols-4">
          {RASHIS.map((r, i) => (
            <li key={r} className="border-b border-r border-ink">
              <button type="button" disabled={busy !== null} onClick={() => save({ pick: i }, i)} aria-busy={busy === i || undefined}
                className="flex min-h-16 w-full flex-col items-start justify-center px-3 py-2 text-left transition-colors duration-150 hover:bg-ink hover:text-paper focus-visible:bg-ink focus-visible:text-paper disabled:opacity-60 [&:hover_.rs-sub]:text-paper">
                <span className="x-mono text-[11px] x-muted rs-sub">{String(i * 30).padStart(3, "0")}°</span>
                <span className="font-semibold leading-tight">{r}</span>
                <span className="x-micro rs-sub">{SIGNS[i]}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="space-y-4">
          <DateSegments id="rs-dob" mode="self" label="Your date of birth" value={dob} onChange={setDob} error={fieldErr.dob} />
          <TimeInput id="rs-time" value={time} onChange={setTime} />
          <CityCombobox id="rs-city" value={city} onChange={(c) => { setCity(c); if (c) setFieldErr((f) => ({ ...f, city: undefined })); }} error={fieldErr.city} />
          <Notice>We keep only the computed signs. Your birth date, time and city are not stored. Time adds your Lagna.</Notice>
          <Button variant={compact ? "secondary" : "primary"} size="L" block loading={busy === "birth"} loadingLabel="Reading the sky" onClick={findMoon}>Find my Moon</Button>
        </div>
      )}
      <div aria-live="polite">{err && <Err>{err}</Err>}</div>
    </div>
  );

  if (compact) return body;
  return (
    <Panel label="One-time setup" id="MOON RASHI" className="x-in" style={{ "--d": "200ms" } as React.CSSProperties}>
      <h2 className="x-h2">First, your Moon rashi</h2>
      <p className="x-body x-2">Vedic forecasts run on your Moon sign, not the sun sign from Instagram.</p>
      {body}
    </Panel>
  );
}
