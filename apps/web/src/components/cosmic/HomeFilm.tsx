"use client";
/**
 * The landing hero + film: tonight's sky (a fixed Indian default; no location lookup, owner 15 Dec) behind the hero
 * (owner redesign spec 17 Dec: copy + CTAs, and a revolving deck of sample readings, HeroDeck). "My Chart" opens → form → rewind to your birth night → Rashi Patra card. The rewind starts
 * on the tap; the sky is fetched behind it. The solar-system opening no longer plays on load (owner 16 Dec: a first-time
 * visitor must understand the page within seconds); the rewind is the film, and it plays after they ask for it.
 * Per-frame captions are written through refs (no React render per frame).
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { SkyStage, dateFromJd, type SkyScene, type SkyFrameInfo } from "@/components/sky";
import { Btn, BtnLink, Caption, Letterbox, Title } from "@/components/film";
import type { IdView } from "@/lib/cosmic";
import { IdCard } from "./IdCard";
import { EditSky } from "./EditSky";
import type { BirthDraft } from "./BirthForm";
import { rewindPlace, viewBodies } from "./sky-view";
import { OPEN_FORM_EVENT } from "@/components/home/events";
import { HomeTiles, type HomeTile } from "@/components/home/HomeTiles";
import { PRICE_DEEP_TEXT, PRICE_TEXT } from "@/lib/pricing";
import { FORECAST_YEAR } from "@/lib/year/when";

/** The home page's first screen: what this is, and six plain choices (owner, 19 Dec: "people don't know what this is about"). */
// badges (post-launch spec v2.0 §1): "Try now" = a free preview from your own chart, then a small one-time unlock;
// "Free to use" = completely free. Prices from lib/pricing.ts.
const TILES: HomeTile[] = [
  { k: "kundli", title: "Make my kundli", line: "Your birth chart, rashi and nakshatra", badge: "Try now", price: `Detailed ${PRICE_TEXT.kundli}`, href: null },
  { k: "match", title: "Match two kundlis", line: "Guna Milan out of 36 for two people", badge: "Try now", price: `Detailed ${PRICE_TEXT.match}`, href: "/check" },
  { k: "day", title: "My day today", line: "Good and bad hours, Rahu Kaal", badge: "Free to use", price: "Completely free", href: "/daily" },
  { k: "year", title: "My year ahead", line: "Your months, good and slow", badge: "Try now", price: `Full year ${PRICE_TEXT.year}`, href: "/forecast" },
  { k: "ask", title: "Ask one question", line: "Job, marriage, study or money", badge: "Try now", price: `Detailed ${PRICE_DEEP_TEXT.ask}`, href: "/ask" },
  { k: "num", title: "Numerology", line: "Your numbers from name and date", badge: "Free to use", price: `Detailed ${PRICE_TEXT.numerology}`, href: "/numerology" },
];
import { prefetchCard, shareImage, withRef } from "@/lib/share";
import { useAccount } from "@/lib/use-signup-gate";

// The form (date + city pickers) is not in the landing's first load: it is fetched a moment after the page settles
// (or on the tap) and kept here, so "Rewind" renders it in the same frame (a lazy() boundary would wait ~300 ms).
let Form: typeof import("./BirthForm").BirthForm | null = null;
let formLoad: Promise<unknown> | null = null;
const loadForm = () => (formLoad ??= import("./BirthForm").then((m) => { Form = m.BirthForm; }).catch(() => { formLoad = null; }));

type Phase = "live" | "form" | "rewind" | "card";
export type Geo = { city: string | null; lat: number; lon: number; real: boolean };
/** The opening sky is drawn over central India by default; we never look up or show the visitor's location. */
const SKY: Geo = { city: null, lat: 23.2599, lon: 77.4126, real: false };
const MON = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

export function HomeFilm({ deck }: { deck?: ReactNode } = {}) {
  const [phase, setPhase] = useState<Phase>("live");
  const geo = SKY;
  const [pending, setPending] = useState(false);
  const [, setFormReady] = useState(0);
  // the header wordmark reads this to know it's already on the landing (see goHome in FilmHeader)
  useEffect(() => { document.documentElement.dataset.homePhase = phase; }, [phase]);
  useEffect(() => () => { delete document.documentElement.dataset.homePhase; }, []);
  useEffect(() => { if (phase === "form" && !Form) void loadForm().then(() => setFormReady((n) => n + 1)); }, [phase]);
  const [view, setView] = useState<IdView | null>(null);
  // the sky scene is keyed to the ID it was created for, so later view updates (the AI reading) don't restart it
  const [skyView, setSkyView] = useState<IdView | null>(null);
  const [arrived, setArrived] = useState(false);
  const [bars, setBars] = useState(0);
  const yr = useRef<HTMLDivElement>(null), sub = useRef<HTMLParagraphElement>(null);
  const flags = useRef({ arrived: false, card: false });
  const typed = useRef<BirthDraft | null>(null); // the details behind the card, for "Edit"

  const [now, setNow] = useState<Date | null>(null);
  // Traffic-based CTA order (owner spec 17 Dec): relationship campaigns land with "Check my match" as the primary button
  const [matchFirst, setMatchFirst] = useState(false);
  const [below, setBelow] = useState(false);

  useEffect(() => {
    setNow(new Date());
    const q = new URLSearchParams(location.search);
    if (q.get("cta") === "match" || /match|relationship|love/i.test(`${q.get("utm_campaign") ?? ""} ${q.get("utm_content") ?? ""}`)) setMatchFirst(true);
    // deep link from other pages ("Start with my sky"): skip the opening, straight to the form
    if (new URLSearchParams(location.search).get("start") === "1") { setPhase("form"); history.replaceState(null, "", "/"); }
    // the form's code is fetched while the visitor watches the sky, so "Rewind" opens it instantly
    const t = window.setTimeout(() => { void loadForm(); }, 1200);
    return () => clearTimeout(t);
  }, []);

  // "Rewind my sky" buttons below the fold: back to the top, straight into the form
  useEffect(() => {
    const open = () => {
      window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      setPhase((p) => (p === "live" ? "form" : p));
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

  return (
    <div className="f-scene hf-scene" data-phase={phase}>
      <SkyStage scene={scene} onFrame={onFrame} dim={phase === "form" ? 0.35 : phase === "card" ? 0.15 : 0} lift={phase === "card" ? 1 : 0} scrollRewind={phase === "live"} />
      <Letterbox open={bars} size={56} />

      {((phase === "rewind" && !arrived) || (phase === "form" && pending)) && (
        <div className="hf-center" aria-hidden="true">
          <div ref={yr} className="hf-yr">{now?.getFullYear() ?? ""}</div>
          <p ref={sub} className="f-cap f-cap--bright">{phase === "form" ? "FINDING YOUR SKY" : ""}</p>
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
        {phase === "live" ? (
          <div className="hx" data-match-first={matchFirst || undefined}>
            <div className="hx-head">
              <h1 className="hx-h1"><span>Decode the apocalypse</span> <span>in your life,</span> <em>before it hits.</em></h1>
              {/* owner's sub copy, 23 Dec; the year comes from lib/year/when.ts (no literal year in copy) */}
              <p className="hx-what">Stop guessing through life&apos;s worst storms. From brutal compatibility checks and daily cosmic decoding to exploring potential {FORECAST_YEAR} transit themes, AstroApocalypse is your one-stop Vedic radar for what&apos;s coming next.</p>
            </div>
            <div className="hx-tiles">
              <p className="hx-ask">What would you like to do?</p>
              <HomeTiles tiles={matchFirst ? [TILES[1], TILES[0], ...TILES.slice(2)] : TILES} />
              <p className="ai-note">No sign-up to try. One-time unlocks, no subscription. AstroApocalypse is AI and can make mistakes.</p>
            </div>
            {deck && (
              <section className="hx-deck" aria-labelledby="hx-deck-t">
                <header className="hx-deck-h">
                  <h2 id="hx-deck-t" className="hx-deck-t">What a reading looks like</h2>
                  <p className="hx-deck-s">Four samples. Yours is worked out from your own birth details.</p>
                </header>
                {deck}
              </section>
            )}
          </div>
        ) : phase === "form" ? (
          <div className={pending ? "hf-form-box is-pending" : "hf-form-box"}>
          {Form ? <Form geo={geo} onPending={setPending} onBack={() => setPhase("live")} onDone={(v, entered) => { setPending(false); typed.current = entered; flags.current = { arrived: false, card: false }; setArrived(false); setView(v); setSkyView(v);
            // the personal reading is written while the sky rewinds; swap it in when it lands (same layout)
            const settle = (n: IdView | null) => setView((cur) => (cur && cur.id === v.id ? { ...cur, reading: n?.reading ?? cur.reading, readingComing: false } : cur));
            if (v.readingComing) fetch(`/api/id/${v.id}?wait=1`).then((r) => (r.ok ? r.json() : null)).then(settle).catch(() => settle(null)); if (v.birth?.jd && v.sky) setPhase("rewind"); else { setPhase("card"); history.replaceState(null, "", `/id/${v.id}`); } }} /> : <div className="hf-form-wait" aria-hidden="true" />}
          </div>
        ) : phase === "card" && view ? (
          <div className="hf-card f-in">
            <IdCard v={view} actions={<>
              <BtnLink href={`/forecast/new?c=${view.id}`} block glyph="→">See your year ahead</BtnLink>
              <BtnLink href={`/id/${view.id}/add`} variant="line" block glyph="+">Match with someone</BtnLink>
              {/* a real page load: the address is already /id/<id> (replaceState), so a plain #kd-t link only tried to
                  scroll this card, which has no kundli in it, and nothing happened (25 Dec: "the kundli isn't showing") */}
              <a className="f-btn f-btn--text" href={`/id/${view.id}?open=kundli#kd-t`}><span>Open my full kundli</span></a>
              <ShareButton id={view.id} nick={view.nick} />
              <EditSky nick={typed.current?.nick ?? view.nick} dob={typed.current?.dob ?? null} time={typed.current?.time ?? null} city={typed.current?.city ?? null}
                onOpen={() => { window.scrollTo({ top: 0 }); history.replaceState(null, "", "/"); setBars(0); setPhase("form"); }} />
            </>} />
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function ShareButton({ id, nick }: { id: string; nick: string }) {
  const [copied, setCopied] = useState(false);
  const acct = useAccount();
  const ref = acct?.user ? acct.ref ?? null : null;
  const card = `/api/id/${id}/card${ref ? `?ref=${ref}` : ""}`;
  useEffect(() => { prefetchCard(card); }, [card]);
  // Phones: the Rashi Patra story card + link (Instagram / WhatsApp status). Elsewhere: the link (share sheet or copy).
  // Public data only: nickname, rashi, nakshatra, yoni, gana. The link carries the sharer's invite when signed in.
  async function share() {
    const url = withRef(`/id/${id}?ch=share`, ref);
    const text = "I just saw the sky from the night I was born. See yours:";
    window.dispatchEvent(new CustomEvent("aa:share-id", { detail: { id } }));
    let canFiles = false;
    try { canFiles = !!navigator.canShare?.({ files: [new File([""], "x.png", { type: "image/png" })] }); } catch {}
    if (canFiles) {
      const r = await shareImage(card, url, text, "astroapocalypse-sky");
      if (r !== "failed") return;
    }
    try {
      if (navigator.share) { await navigator.share({ title: `${nick}'s sky`, text, url }); return; }
      await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800);
    } catch {}
  }
  return <Btn type="button" variant="text" onClick={share}>{copied ? "Link copied" : "Share my sky"}</Btn>;
}

