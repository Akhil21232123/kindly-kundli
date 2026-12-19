"use client";
/** Landing birth form (loaded on demand by HomeFilm). */
import { useEffect, useRef, useState, type FormEvent } from "react";
import { warm } from "@/lib/warm-client";
import { postJSON } from "@/lib/net";
import { Btn, Caption, Panel } from "@/components/film";
import { DateSegments } from "@/components/ds/DateSegments";
import { CityCombobox, loadCities, searchCities, type City } from "@/components/ds/CityCombobox";
import type { IdView } from "@/lib/cosmic";
import type { Geo } from "./HomeFilm";
import { BirthTime, CityTz } from "./BirthTime";

/** What was typed, so "Edit" on the card can reopen the form filled in (sessionStorage `aa:birth-draft`). */
export type BirthDraft = { nick: string; dob: string; time: string; city: City | null; noTime?: boolean };

export function BirthForm({ geo, onDone, onBack, onPending, title = "Your birth sky", cta = "Make my kundli" }: { geo: Geo; onDone: (v: IdView, entered: BirthDraft) => void; onBack: () => void; onPending?: (busy: boolean) => void; title?: string; cta?: string }) {
  const [nick, setNick] = useState("");
  const [dob, setDob] = useState("");
  const [city, setCity] = useState<City | null>(null);
  const [time, setTime] = useState("");
  const [noTime, setNoTime] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<{ field?: string; msg: string } | null>(null);
  const nickRef = useRef<HTMLInputElement>(null);

  useEffect(() => { nickRef.current?.focus(); warm("/api/id"); }, []);
  // Keep a half-filled form through a refresh or an accidental close (this tab only; cleared once the sky is made).
  const DRAFT = "aa:birth-draft";
  const restored = useRef(false);
  useEffect(() => {
    try {
      const d = JSON.parse(sessionStorage.getItem(DRAFT) ?? "null") as { nick?: string; dob?: string; time?: string; city?: City | null; noTime?: boolean } | null;
      if (d) { if (d.nick) setNick(d.nick); if (d.dob) setDob(d.dob); if (d.time) setTime(d.time); if (d.noTime) setNoTime(true); if (d.city) { setCity(d.city); prefilled.current = true; } }
    } catch {}
    restored.current = true;
  }, []);
  useEffect(() => {
    if (!restored.current) return;
    try { sessionStorage.setItem(DRAFT, JSON.stringify({ nick, dob, time, city, noTime })); } catch {}
  }, [nick, dob, time, city, noTime]);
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
    if (!nick.trim()) return setErr({ field: "nick", msg: "Add your full name." });
    if (!dob) return setErr({ field: "dob", msg: "Add your birth date." });
    if (!city) return setErr({ field: "place", msg: "Pick your birth city from the list. Can't find it? Pick the nearest bigger town." });
    if (!time && !noTime) return setErr({ field: "time", msg: "Add your birth time, or tick \"I don't know the exact time\"." });
    setBusy(true); setErr(null); onPending?.(true);
    const r = await postJSON<{ view: Parameters<typeof onDone>[0] }>("/api/id", { nick: nick.trim(), birth_date: dob, birth_time: time || null, place_id: city.id, place_name: city.label.split(",")[0] }, undefined, true);
    if (!r.ok) { setErr({ field: typeof r.data.field === "string" ? (r.data.field as "nick") : undefined, msg: r.error }); setBusy(false); onPending?.(false); return; }
    try { sessionStorage.removeItem("aa:birth-draft"); } catch {}
    onDone(r.data.view, { nick: nick.trim(), dob, time, city, noTime });
  }

  return (
    <Panel as="form" className="hf-form f-in" onSubmit={submit} noValidate style={{ marginTop: "auto" }}>
      <div className="hf-top"><Caption tone="bright">{title}</Caption><button type="button" className="f-cap" onClick={onBack}>Close ×</button></div>
      <div className="f-field">
        <label className="f-cap" htmlFor="nick">Full name</label>
        <input ref={nickRef} id="nick" className="f-input" value={nick} maxLength={60} autoComplete="name" autoCapitalize="words" placeholder="e.g. Riya Sharma" onChange={(e) => setNick(e.target.value)} aria-invalid={err?.field === "nick"} />
      </div>
      <DateSegments value={dob} onChange={setDob} mode="self" label="Birth date" error={err?.field === "dob" ? err.msg : undefined} />
      <CityCombobox value={city} onChange={setCity} label="Birth city" error={err?.field === "place" ? err.msg : undefined} />
      <CityTz cityId={city?.id} dob={dob} />
      <BirthTime idPrefix="me" value={time} unknown={noTime} error={err?.field === "time" ? err.msg : undefined} onChange={(t, u) => { setTime(t); setNoTime(u); }} />
      {err && !["dob", "place", "time"].includes(err.field ?? "") && <p className="hf-error" role="alert">{err.msg}</p>}
      <Btn type="submit" block glyph="→" busy={busy}>{cta}</Btn>
      <button type="button" className="f-reset" onClick={() => { setNick(""); setDob(""); setTime(""); setNoTime(false); setCity(null); setErr(null); try { sessionStorage.removeItem(DRAFT); } catch {} nickRef.current?.focus(); }}>Clear the form</button>
      <Caption className="hf-notice">Birth details auto-delete in 30 days</Caption>
      <p className="ai-note">AstroApocalypse is AI and can make mistakes. Please double-check important things.</p>
    </Panel>
  );
}

