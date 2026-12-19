"use client";
/**
 * Birth time, always visible (owner, 19 Dec): hour, minute and AM/PM selectors, plus an explicit "I don't know the
 * exact time" box. Ticking it keeps the selectors on screen (disabled) and tells the engine to use the time-free mode
 * (Chandra-based: no lagna, houses or navamsa); nothing is silently assumed. Value out: "HH:MM" (24 h) or "".
 */
import { useEffect, useState } from "react";

const H = Array.from({ length: 12 }, (_, i) => String(i + 1));
const M = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));

function split(v: string): [string, string, string] {
  const m = /^(\d{2}):(\d{2})$/.exec(v);
  if (!m) return ["", "", ""];
  const h = Number(m[1]);
  return [String(h % 12 || 12), m[2], h < 12 ? "AM" : "PM"];
}
const join = (h: string, m: string, ap: string) => (h && m && ap ? `${String((Number(h) % 12) + (ap === "PM" ? 12 : 0)).padStart(2, "0")}:${m}` : "");

export function BirthTime({ value, unknown, onChange, idPrefix, label = "Birth time", error }:
  { value: string; unknown: boolean; onChange: (time: string, unknown: boolean) => void; idPrefix: string; label?: string; error?: string }) {
  const [[h, m, ap], set] = useState(() => split(value));
  useEffect(() => { if (value) set(split(value)); }, [value]);
  const upd = (nh: string, nm: string, nap: string) => { set([nh, nm, nap]); onChange(join(nh, nm, nap), false); };
  const errId = `${idPrefix}-time-err`;
  return (
    <fieldset className="f-field bt" aria-describedby={error ? errId : undefined}>
      <legend className="f-cap">{label}</legend>
      <div className="bt-row">
        <select aria-label="Hour" className="f-input" value={h} disabled={unknown} aria-invalid={!!error && !h} onChange={(e) => upd(e.target.value, m || "00", ap || "AM")}>
          <option value="">Hour</option>{H.map((x) => <option key={x} value={x}>{x}</option>)}
        </select>
        <span className="bt-colon" aria-hidden="true">:</span>
        <select aria-label="Minute" className="f-input" value={m} disabled={unknown} aria-invalid={!!error && !m} onChange={(e) => upd(h, e.target.value, ap || "AM")}>
          <option value="">Min</option>{M.map((x) => <option key={x} value={x}>{x}</option>)}
        </select>
        <div className="bt-ap" role="radiogroup" aria-label="AM or PM">
          {["AM", "PM"].map((x) => (
            <button key={x} type="button" role="radio" aria-checked={ap === x} disabled={unknown} className="bt-apo" onClick={() => upd(h || "12", m || "00", x)}>{x}</button>
          ))}
        </div>
      </div>
      <label className="bt-unknown">
        <input type="checkbox" checked={unknown} onChange={(e) => { const u = e.target.checked; onChange(u ? "" : join(h, m, ap), u); }} />
        <span>I don&apos;t know the exact time</span>
      </label>
      <p className="f-field__hint">{unknown
        ? "We'll read your chart from Chandra (the Moon sign) only: lagna, houses and navamsa need the time, so they're skipped. Your Chandra is still exact on most days."
        : "From a birth certificate or family records is best. Even a rough time helps."}</p>
      {error && <p id={errId} className="f-field__msg" role="alert">{error}</p>}
    </fieldset>
  );
}

/** Which time zone the chart uses for the picked city, and its offset on the birth date (historic rules included). */
export function CityTz({ cityId, dob }: { cityId: number | null | undefined; dob: string }) {
  const [tz, setTz] = useState<string | null>(null);
  useEffect(() => {
    setTz(null);
    if (!cityId) return;
    let live = true;
    fetch(`/api/places/${cityId}`).then((r) => (r.ok ? r.json() : null)).then((j) => { if (live && j?.tz) setTz(j.tz); }).catch(() => {});
    return () => { live = false; };
  }, [cityId]);
  if (!cityId || !tz) return null;
  let off = "";
  try {
    const at = /^\d{4}-\d{2}-\d{2}$/.test(dob) ? new Date(`${dob}T12:00:00Z`) : new Date();
    off = new Intl.DateTimeFormat("en-GB", { timeZone: tz, timeZoneName: "shortOffset" }).formatToParts(at).find((p) => p.type === "timeZoneName")?.value ?? "";
  } catch {}
  return <p className="f-field__hint bt-tz">Time zone: {tz.replace(/_/g, " ")}{off ? ` (${off}${dob ? " on that date" : ""})` : ""}</p>;
}
