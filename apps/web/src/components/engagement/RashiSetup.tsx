"use client";
/**
 * "Whose day?" for Daily Kalesh (owner spec, 17 Dec). Default: birth details (date, time, city) → "Decode my day",
 * which makes their sky (/api/id: nickname only, birth inputs auto-purge in 30 days) and points the Daily at it.
 * The 12-rashi grid sits behind "Already know your Chandra Rashi? Pick manually." In the switcher sheet the saved
 * skies come first (one tap), then "+ Check someone else" opens the same form. The server remembers the choice in a
 * cookie; `onSaved` closes a surrounding sheet once the new reading is on screen.
 */
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Btn, Caption } from "@/components/film";
import { DateSegments } from "@/components/ds/DateSegments";
import { CityCombobox, type City } from "@/components/ds/CityCombobox";
import { BirthTime, CityTz } from "@/components/cosmic/BirthTime";
import { RASHIS } from "@/lib/engagement/archetype";
import { RASHI_DEVA } from "@/lib/copy/id-lines";
import { postJSON } from "@/lib/net";

export type DailySky = { id: string; nick: string; rashi: string };

export default function RashiSetup({ skies = [], current, onSaved, who = "you" }: { skies?: DailySky[]; current?: string | null; onSaved?: () => void; who?: "you" | "them" }) {
  const router = useRouter();
  // in the switcher (who="them") with saved skies, the form opens on "+ Check someone else"
  const [mode, setMode] = useState<"list" | "birth" | "pick">(skies.length && who === "them" ? "list" : "birth");
  const [nick, setNick] = useState("");
  const [dob, setDob] = useState("");
  const [time, setTime] = useState("");
  const [noTime, setNoTime] = useState(false);
  const [city, setCity] = useState<City | null>(null);
  const [busy, setBusy] = useState<number | string | null>(null);
  const [err, setErr] = useState<{ field?: string; msg: string } | null>(null);

  // the tapped choice stays busy until the new forecast is on screen (the refresh is a server render)
  const [refreshing, startRefresh] = useTransition();
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (!saved || refreshing) return;
    setSaved(false); setBusy(null); onSaved?.();
  }, [saved, refreshing, onSaved]);

  // first visit: this form is replaced by the day itself, which should start at the top, not where the button was
  const done = useRef(false);
  useEffect(() => () => { if (done.current && !onSaved) window.scrollTo({ top: 0 }); }, [onSaved]);

  async function choose(body: object, which: number | string) {
    setBusy(which); setErr(null);
    const r = await postJSON("/api/engagement/profile", body, "Something broke. Try again.");
    if (!r.ok) { setBusy(null); setErr({ msg: r.error }); return; }
    setSaved(true); done.current = true;
    startRefresh(() => router.refresh());
  }

  async function decode(e: React.FormEvent) {
    e.preventDefault();
    if (!nick.trim()) return setErr({ field: "nick", msg: who === "you" ? "Add your full name." : "Add their full name." });
    if (!dob) return setErr({ field: "dob", msg: "Add the birth date." });
    if (!city) return setErr({ field: "place", msg: "Pick the birth city from the list. Can't find it? Pick the nearest bigger town." });
    if (!time && !noTime) return setErr({ field: "time", msg: "Add the birth time, or tick \"I don't know the exact time\"." });
    setBusy("birth"); setErr(null);
    const r = await postJSON<{ id: string }>("/api/id", { nick: nick.trim(), birth_date: dob, birth_time: time || null, place_id: city.id, place_name: city.label.split(",")[0] }, undefined, true);
    if (!r.ok) { setBusy(null); setErr({ field: typeof r.data.field === "string" ? r.data.field : undefined, msg: r.error }); return; }
    await choose({ sky: r.data.id }, "birth");
  }

  const p = who === "you" ? "Your" : "Their";
  return (
    <div className="rs">
      {mode === "list" && (
        <div className="ps-list rs-skies" role="group" aria-label="Saved skies">
          {skies.map((k) => (
            <button key={k.id} type="button" className="ps-row" disabled={busy !== null} aria-busy={busy === k.id || undefined}
              aria-current={current === k.id || undefined} onClick={() => choose({ sky: k.id }, k.id)}>
              <b>{k.nick}</b><span>{busy === k.id ? "Reading…" : current === k.id ? "Showing now" : `${k.rashi} Chandra`}</span>
            </button>
          ))}
          <button type="button" className="ps-row" disabled={busy !== null} onClick={() => setMode("birth")}><b>+ Check someone else</b><span>Enter birth details</span></button>
        </div>
      )}
      {mode === "birth" && (
        <form className="rs-form" onSubmit={decode} noValidate>
          <div className="f-field">
            <label className="f-cap" htmlFor={`rs-nick-${who}`}>{p} full name</label>
            <input id={`rs-nick-${who}`} className="f-input" value={nick} maxLength={60} autoComplete={who === "you" ? "name" : "off"} autoCapitalize="words" placeholder={who === "you" ? "e.g. Rohan Mehta" : "e.g. Riya Sharma"}
              onChange={(e) => setNick(e.target.value)} aria-invalid={err?.field === "nick" || undefined} />
            {err?.field === "nick" && <p className="f-field__msg" role="alert">{err.msg}</p>}
          </div>
          <DateSegments value={dob} onChange={setDob} mode={who === "you" ? "self" : "other"} name={`rs-${who}`} label={`${p} birth date`} error={err?.field === "dob" ? err.msg : undefined} />
          <CityCombobox value={city} onChange={setCity} id={`rs-city-${who}`} label={`${p} birth city`} error={err?.field === "place" ? err.msg : undefined} />
          <CityTz cityId={city?.id} dob={dob} />
          <BirthTime idPrefix={`rs-${who}`} value={time} unknown={noTime} label={`${p} birth time`} error={err?.field === "time" ? err.msg : undefined}
            onChange={(t, u) => { setTime(t); setNoTime(u); }} />
          {err && !["nick", "dob", "place", "time"].includes(err.field ?? "") && <p className="hf-error" role="alert">{err.msg}</p>}
          <Btn type="submit" block glyph="→" busy={busy === "birth"} disabled={busy !== null && busy !== "birth"}>{busy === "birth" ? "Decoding the day" : "Decode my day"}</Btn>
          <button type="button" className="f-reset" onClick={() => { setNick(""); setDob(""); setTime(""); setNoTime(false); setCity(null); setErr(null); }}>Clear the form</button>
          <Caption className="hf-notice">Birth details auto-delete in 30 days</Caption>
        </form>
      )}
      {mode === "pick" && (
        <div className="rs-pickwrap">
          <p className="dk-muted">Your Chandra (Moon) rashi, not the sun sign from Instagram.</p>
          <ul className="rs-grid">
            {RASHIS.map((r, i) => (
              <li key={r}>
                <button type="button" disabled={busy !== null} onClick={() => choose({ pick: i }, i)} aria-busy={busy === i || undefined} className="rs-pick">
                  <span className="rs-pick__deva" lang="hi">{RASHI_DEVA[i]}</span>
                  <span className="rs-pick__name">{busy === i ? "Reading…" : r}</span>
                </button>
              </li>
            ))}
          </ul>
          {err && <p className="hf-error" role="alert">{err.msg}</p>}
        </div>
      )}
      {mode !== "list" && (
        <button type="button" className="rs-alt" onClick={() => { setErr(null); setMode(mode === "pick" ? "birth" : "pick"); }}>
          {mode === "pick" ? "Use birth details instead" : "Already know your Chandra Rashi? Pick manually."}
        </button>
      )}
      {mode !== "list" && who === "them" && skies.length > 0 && <button type="button" className="rs-alt" onClick={() => { setErr(null); setMode("list"); }}>← Back to saved profiles</button>}
    </div>
  );
}
