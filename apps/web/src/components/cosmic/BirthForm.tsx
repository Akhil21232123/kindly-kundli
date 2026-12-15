"use client";
/** Landing birth form (loaded on demand by HomeFilm). */
import { useEffect, useRef, useState, type FormEvent } from "react";
import { warm } from "@/lib/warm-client";
import { Btn, Caption, Panel } from "@/components/film";
import { DateSegments } from "@/components/ds/DateSegments";
import { CityCombobox, loadCities, searchCities, type City } from "@/components/ds/CityCombobox";
import type { IdView } from "@/lib/cosmic";
import type { Geo } from "./HomeFilm";

export function BirthForm({ geo, onDone, onBack }: { geo: Geo; onDone: (v: IdView) => void; onBack: () => void }) {
  const [nick, setNick] = useState("");
  const [dob, setDob] = useState("");
  const [city, setCity] = useState<City | null>(null);
  const [time, setTime] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<{ field?: string; msg: string } | null>(null);
  const nickRef = useRef<HTMLInputElement>(null);

  useEffect(() => { nickRef.current?.focus(); warm("/api/id"); }, []);
  // Suggest the visitor's current city ONCE (most people are born near where they live). Never again after that:
  // re-filling on every change fought the user's typing (owner bug report, 14 Dec).
  const prefilled = useRef(false);
  useEffect(() => {
    if (prefilled.current || !geo.real || !geo.city) return;
    prefilled.current = true;
    loadCities().then((rows) => { const m = searchCities(rows, geo.city!, 1)[0]; if (m) setCity((c) => c ?? m); }).catch(() => {});
  }, [geo.real, geo.city]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!nick.trim()) return setErr({ field: "nick", msg: "Add a nickname (no full names needed)." });
    if (!dob) return setErr({ field: "dob", msg: "Add your birth date." });
    if (!city) return setErr({ field: "place", msg: "Pick your birth city from the list." });
    setBusy(true); setErr(null);
    try {
      const r = await fetch("/api/id", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ nick: nick.trim(), birth_date: dob, birth_time: time || null, place_id: city.id, place_name: city.label.split(",")[0] }) });
      const d = await r.json();
      if (!r.ok) { setErr({ field: d.field, msg: d.error ?? "Something went wrong. Try again." }); setBusy(false); return; }
      onDone(d.view);
    } catch { setErr({ msg: "No connection. Try again." }); setBusy(false); }
  }

  return (
    <Panel as="form" className="hf-form f-in" onSubmit={submit} noValidate style={{ marginTop: "auto" }}>
      <div className="hf-top"><Caption tone="bright">Your birth sky</Caption><button type="button" className="f-cap" onClick={onBack}>Close ×</button></div>
      <div className="f-field">
        <label className="f-cap" htmlFor="nick">Nickname</label>
        <input ref={nickRef} id="nick" className="f-input" value={nick} maxLength={24} autoComplete="nickname" placeholder="e.g. Riya" onChange={(e) => setNick(e.target.value)} aria-invalid={err?.field === "nick"} />
      </div>
      <DateSegments value={dob} onChange={setDob} mode="self" label="Birth date" error={err?.field === "dob" ? err.msg : undefined} />
      <CityCombobox value={city} onChange={setCity} label="Birth city" error={err?.field === "place" ? err.msg : undefined} />
      <div className="f-field">
        <label className="f-cap" htmlFor="btime">Birth time · optional</label>
        <input id="btime" type="time" className="f-input" value={time} onChange={(e) => setTime(e.target.value)} />
        <p className="f-field__hint">Don&apos;t know it? Skip. Your Chandra is still exact on most days; we&apos;ll tell you if it isn&apos;t.</p>
      </div>
      {err && !["dob", "place"].includes(err.field ?? "") && <p className="hf-error" role="alert">{err.msg}</p>}
      <Btn type="submit" block glyph="↺" busy={busy}>Rewind my sky</Btn>
      <Caption className="hf-notice">Nicknames only · Birth details auto-delete in 30 days</Caption>
    </Panel>
  );
}

