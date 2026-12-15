"use client";
/**
 * The landing film (owner-approved prototype + solar opening, 14 Dec):
 * opening (solar system → Prithvi) → live sky over your city → form → rewind to your birth night → Rashi Patra card.
 * Per-frame captions are written through refs (no React render per frame).
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { SkyStage, SolarOpening, dateFromJd, type SkyScene, type SkyFrameInfo } from "@/components/sky";
import { Btn, BtnLink, Caption, Letterbox, Title } from "@/components/film";
import dynamic from "next/dynamic";
import type { IdView } from "@/lib/cosmic";
import { IdCard } from "./IdCard";
import { rewindPlace, viewBodies } from "./sky-view";
import { OPEN_FORM_EVENT } from "@/components/home/events";

// The form (date + city pickers) loads only when someone taps "Rewind": keeps the landing's first load light.
const BirthForm = dynamic(() => import("./BirthForm").then((m) => m.BirthForm), { ssr: false, loading: () => <div style={{ marginTop: "auto", minHeight: 420 }} /> });

type Phase = "opening" | "live" | "form" | "rewind" | "card";
export type Geo = { city: string | null; lat: number; lon: number; real: boolean };
const DELHI: Geo = { city: "New Delhi", lat: 28.6139, lon: 77.209, real: false };
const MON = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

export function HomeFilm({ priceLine }: { priceLine: string }) {
  const [phase, setPhase] = useState<Phase>("opening");
  const [geo, setGeo] = useState<Geo>(DELHI);
  const [view, setView] = useState<IdView | null>(null);
  // the sky scene is keyed to the ID it was created for, so later view updates (the AI reading) don't restart it
  const [skyView, setSkyView] = useState<IdView | null>(null);
  const [arrived, setArrived] = useState(false);
  const [bars, setBars] = useState(0);
  const yr = useRef<HTMLDivElement>(null), sub = useRef<HTMLParagraphElement>(null);
  const flags = useRef({ arrived: false, card: false });
  const [now, setNow] = useState<Date | null>(null);
  const [below, setBelow] = useState(false);

  useEffect(() => {
    setNow(new Date());
    try { if (sessionStorage.getItem("aa:opened")) setPhase("live"); } catch {}
    // deep link from other pages ("Start with my sky"): skip the opening, straight to the form
    if (new URLSearchParams(location.search).get("start") === "1") { setPhase("form"); history.replaceState(null, "", "/"); }
    fetch("/api/geo").then((r) => r.json()).then((g) => { if (g?.lat != null) setGeo({ city: g.city, lat: g.lat, lon: g.lon, real: true }); }).catch(() => {});
  }, []);

  // "Rewind my sky" buttons below the fold: back to the top, straight into the form
  useEffect(() => {
    const open = () => {
      window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      try { sessionStorage.setItem("aa:opened", "1"); } catch {}
      setPhase((p) => (p === "opening" || p === "live" ? "form" : p));
    };
    window.addEventListener(OPEN_FORM_EVENT, open);
    return () => window.removeEventListener(OPEN_FORM_EVENT, open);
  }, []);

  const film = phase === "rewind" || phase === "card";
  const scene = useMemo<SkyScene>(() => {
    if (film && skyView?.sky) {
      const place = rewindPlace(skyView);
      const bodies = viewBodies(skyView.sky);
      if (place && skyView.birth?.jd) return { kind: "rewind", place, birthJd: skyView.birth.jd, bodies, ayanamsa: skyView.sky.ayanamsa ?? undefined };
      return { kind: "still", lat: skyView.sky.lat, lst: skyView.sky.lst, bodies, ayanamsa: skyView.sky.ayanamsa ?? undefined };
    }
    return { kind: "live", place: { lat: geo.lat, lon: geo.lon } };
  }, [film, skyView, geo]);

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
    <div className="f-scene hf-scene">
      <SkyStage scene={scene} onFrame={onFrame} dim={phase === "form" ? 0.35 : phase === "card" ? 0.15 : 0} lift={phase === "card" ? 1 : 0} />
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
            <a href="#services" className="hf-scroll">What else it does <span aria-hidden>↓</span></a>
          </div>
        ) : phase === "form" ? (
          <BirthForm geo={geo} onBack={() => setPhase("live")} onDone={(v) => { flags.current = { arrived: false, card: false }; setArrived(false); setView(v); setSkyView(v);
            // the personal reading is written while the sky rewinds; swap it in when it lands (same layout)
            fetch(`/api/id/${v.id}?wait=1`).then((r) => (r.ok ? r.json() : null)).then((n: IdView | null) => { if (n?.reading) setView((cur) => (cur && cur.id === n.id ? { ...cur, reading: n.reading } : cur)); }).catch(() => {}); if (v.birth?.jd && v.sky) setPhase("rewind"); else { setPhase("card"); history.replaceState(null, "", `/id/${v.id}`); } }} />
        ) : phase === "card" && view ? (
          <div className="hf-card f-in">
            <IdCard v={view} actions={<>
              <BtnLink href={`/2027/new?c=${view.id}`} block glyph="→">See your 2027</BtnLink>
              <BtnLink href={`/id/${view.id}/add`} variant="line" block glyph="+">Match with someone</BtnLink>
              <a className="f-btn f-btn--text" href={`/id/${view.id}#kd-t`}><span>Open my full kundli</span></a>
              <ShareButton id={view.id} nick={view.nick} />
            </>} />
          </div>
        ) : null}
      </div>
    </div>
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

