"use client";
/**
 * The landing film (owner-approved prototype + solar opening, 14 Dec):
 * opening (solar system → Prithvi) → live sky over your city → form → rewind to your birth night → Rashi Patra card.
 * Per-frame captions are written through refs (no React render per frame).
 */
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { SkyStage, SolarOpening, dateFromJd, type SkyScene, type SkyFrameInfo } from "@/components/sky";
import { Btn, BtnLink, Caption, Letterbox, Panel, Title } from "@/components/film";
import { DateSegments } from "@/components/ds/DateSegments";
import { CityCombobox, loadCities, searchCities, type City } from "@/components/ds/CityCombobox";
import type { IdView } from "@/lib/cosmic";
import { IdCard } from "./IdCard";
import { rewindPlace, viewBodies } from "./sky-view";

type Phase = "opening" | "live" | "form" | "rewind" | "card";
type Geo = { city: string | null; lat: number; lon: number; real: boolean };
const DELHI: Geo = { city: "New Delhi", lat: 28.6139, lon: 77.209, real: false };
const MON = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

export function HomeFilm({ priceLine }: { priceLine: string }) {
  const [phase, setPhase] = useState<Phase>("opening");
  const [geo, setGeo] = useState<Geo>(DELHI);
  const [view, setView] = useState<IdView | null>(null);
  const [arrived, setArrived] = useState(false);
  const [bars, setBars] = useState(0);
  const yr = useRef<HTMLDivElement>(null), sub = useRef<HTMLParagraphElement>(null);
  const flags = useRef({ arrived: false, card: false });
  const [now, setNow] = useState<Date | null>(null);
  const [below, setBelow] = useState(false);

  useEffect(() => {
    setNow(new Date());
    try { if (sessionStorage.getItem("aa:opened")) setPhase("live"); } catch {}
    fetch("/api/geo").then((r) => r.json()).then((g) => { if (g?.lat != null) setGeo({ city: g.city, lat: g.lat, lon: g.lon, real: true }); }).catch(() => {});
  }, []);

  const film = phase === "rewind" || phase === "card";
  const scene = useMemo<SkyScene>(() => {
    if (film && view?.sky) {
      const place = rewindPlace(view);
      const bodies = viewBodies(view.sky);
      if (place && view.birth?.jd) return { kind: "rewind", place, birthJd: view.birth.jd, bodies, ayanamsa: view.sky.ayanamsa ?? undefined };
      return { kind: "still", lat: view.sky.lat, lst: view.sky.lst, bodies, ayanamsa: view.sky.ayanamsa ?? undefined };
    }
    return { kind: "live", place: { lat: geo.lat, lon: geo.lon } };
  }, [film, view, geo]);

  function onFrame(i: SkyFrameInfo) {
    if (phase !== "rewind" && phase !== "card") return;
    // the first frame after setPhase can still come from the previous (live) scene: only rewind phases count
    if (i.phase !== "rewinding" && i.phase !== "arrived" && i.phase !== "focused") return;
    if (i.phase === "rewinding" && yr.current && sub.current) {
      const d = dateFromJd(i.jd);
      yr.current.textContent = String(d.getUTCFullYear());
      sub.current.textContent = `${String(d.getUTCDate()).padStart(2, "0")} ${MON[d.getUTCMonth()]} · REWINDING`;
    }
    if ((i.phase === "arrived" || i.phase === "focused") && !flags.current.arrived) {
      flags.current.arrived = true; setArrived(true); setBelow(i.belowHorizon);
    }
    if (i.phase === "focused" && !flags.current.card) {
      flags.current.card = true;
      setTimeout(() => { setBars(1); setPhase("card"); history.replaceState(null, "", `/id/${view!.id}`); }, i.tier === "static" ? 400 : 1300);
    }
  }

  const opened = () => { try { sessionStorage.setItem("aa:opened", "1"); } catch {} setPhase((p) => (p === "opening" ? "live" : p)); };
  const timeLabel = now ? `${String(now.getDate()).padStart(2, "0")} ${MON[now.getMonth()]} · ${now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false })}` : "";

  return (
    <div className="f-scene">
      <SkyStage scene={scene} onFrame={onFrame} dim={phase === "form" ? 0.35 : phase === "card" ? 0.15 : 0} />
      {phase === "opening" && <SolarOpening onDone={opened} />}
      <Letterbox open={bars} size={56} />

      {phase === "rewind" && !arrived && (
        <div className="hf-center" aria-hidden="true">
          <div ref={yr} className="hf-yr">{now?.getFullYear() ?? ""}</div>
          <p ref={sub} className="f-cap f-cap--bright" />
        </div>
      )}
      {(phase === "rewind" || phase === "card") && arrived && view?.birth && phase === "rewind" && (
        <div className="hf-arrive f-in">
          <Caption tone="bright">{view.birth.label.toUpperCase()}</Caption>
          <Title size="m" as="p">the sky, the night you <em>arrived</em></Title>
          {below && <p className="f-cap">Your Chandra was under your feet that night. We made the ground see-through.</p>}
        </div>
      )}
      <p className="sr-only" aria-live="polite">{phase === "card" && view ? `${view.nick}, your sky is ready. Born under ${view.nakshatra}.` : ""}</p>

      {phase === "card" && <div className="hf-card-bg" />}
      <div className="f-scene__ui">
        {(phase === "live" || phase === "form" || phase === "opening") && (
          <div className="hf-top" style={{ opacity: phase === "opening" ? 0 : 1 }}>
            <Caption tone="bright">Live · {geo.city ?? "your city"}</Caption>
            <Caption>{timeLabel}</Caption>
          </div>
        )}
        {phase === "live" || phase === "opening" ? (
          <div className="hf-mid" style={{ opacity: phase === "opening" ? 0 : 1, transition: "opacity 1.2s var(--ease-film)" }}>
            <Title size="l">This is your sky <em>tonight.</em></Title>
            <Caption>{geo.lat.toFixed(2)}° N · {geo.lon.toFixed(2)}° E · real stars, real planets</Caption>
            <Btn block glyph="↺" onClick={() => setPhase("form")}>Rewind to the night you were born</Btn>
            <Caption className="hf-notice">{priceLine}</Caption>
          </div>
        ) : phase === "form" ? (
          <BirthForm geo={geo} onBack={() => setPhase("live")} onDone={(v) => { flags.current = { arrived: false, card: false }; setArrived(false); setView(v); if (v.birth?.jd && v.sky) setPhase("rewind"); else { setPhase("card"); history.replaceState(null, "", `/id/${v.id}`); } }} />
        ) : phase === "card" && view ? (
          <div className="hf-card f-in">
            <IdCard v={view} actions={<>
              <BtnLink href={`/2027/new?c=${view.id}`} block glyph="→">See your 2027</BtnLink>
              <BtnLink href={`/id/${view.id}/add`} variant="line" block glyph="+">Match with someone</BtnLink>
              <ShareButton id={view.id} nick={view.nick} />
            </>} />
          </div>
        ) : null}
      </div>
    </div>
  );
}

function BirthForm({ geo, onDone, onBack }: { geo: Geo; onDone: (v: IdView) => void; onBack: () => void }) {
  const [nick, setNick] = useState("");
  const [dob, setDob] = useState("");
  const [city, setCity] = useState<City | null>(null);
  const [time, setTime] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<{ field?: string; msg: string } | null>(null);
  const nickRef = useRef<HTMLInputElement>(null);

  useEffect(() => { nickRef.current?.focus(); }, []);
  // prefill the birth city with the visitor's current city (editable; most people are born near where they live)
  useEffect(() => {
    if (!geo.real || !geo.city || city) return;
    loadCities().then((rows) => { const m = searchCities(rows, geo.city!, 1)[0]; if (m) setCity((c) => c ?? m); }).catch(() => {});
  }, [geo.real, geo.city, city]);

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
      <Caption className="hf-notice">Made for 18+ · Nicknames only · Birth details auto-delete in 30 days</Caption>
    </Panel>
  );
}

export function ShareButton({ id, nick }: { id: string; nick: string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    const url = `${location.origin}/id/${id}?ch=share`;
    window.dispatchEvent(new CustomEvent("aa:share-id", { detail: { id } }));
    try {
      if (navigator.share) { await navigator.share({ title: `${nick}'s sky`, text: "Maine apna birth-night sky dekha. Tum bhi dekho:", url }); return; }
      await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800);
    } catch {}
  }
  return <Btn type="button" variant="text" onClick={share}>{copied ? "Link copied" : "Share my sky"}</Btn>;
}

