import type { Metadata } from "next";
import { CountUp } from "@/components/depth/CountUp";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { io } from "next/cache";
import { Suspense } from "react";
import CheckinButton from "@/components/engagement/CheckinButton";
import RashiSetup from "@/components/engagement/RashiSetup";
import ShareCardButton from "@/components/engagement/ShareCardButton";
import { BtnLink, Title } from "@/components/film";
import "@/components/engagement/daily.css";
import { RASHIS } from "@/lib/engagement/archetype";
import { forecast } from "@/lib/engagement/forecast";
import { getStreak } from "@/lib/engagement/progress";
import { getProfile, getTransits } from "@/lib/engagement/server";
import { prettyDay, todayIST } from "@/lib/engagement/time";
import { anonId } from "@/lib/server";

type Props = { searchParams: Promise<{ rashi?: string }> };

export const metadata: Metadata = {
  title: "Daily Kalesh Forecast",
  description: "Free daily forecast from real sidereal transits and your Moon rashi. Kalesh meter, lucky chai, who to avoid.",
};

const tone = (k: number) => (k >= 75 ? "var(--pink-500)" : k >= 50 ? "var(--amber-400)" : "var(--trust-500)");

async function Daily({ searchParams }: Props) {
  await io();
  const sp = await searchParams;
  const anon = await anonId(false);
  const profile = anon ? await getProfile(anon) : null;
  const day = todayIST();
  const shared = sp.rashi && RASHIS.includes(sp.rashi) ? RASHIS.indexOf(sp.rashi) : null;
  const mine = profile?.moon_sign_index ?? null;
  const moon = shared ?? mine;

  if (moon === null) {
    return (
      <div className="dk-wrap">
        <header className="dk-head">
          <p className="f-deva" lang="hi">रोज़ का कलेश</p>
          <Title size="l">Today&apos;s drama, from <em>today&apos;s real sky.</em></Title>
          <p className="dk-lede">Where the planets sit this morning, counted from your Moon sign. One meter, one line, who to avoid. Free, every day.</p>
        </header>
        <section className="f-panel dk-setup">
          <h2 className="dk-h2">First, your Moon sign</h2>
          <p className="dk-muted">Indian astrology runs on your Chandra rashi, not the sun sign from Instagram. Made your sky already? We use it automatically.</p>
          <RashiSetup compact />
        </section>
      </div>
    );
  }

  const [t, streak] = await Promise.all([getTransits(day), anon ? getStreak(anon) : null]);
  const f = forecast(moon, day, t, mine === moon ? profile?.nakshatra_index ?? null : null);
  const isMine = mine === moon;
  const c = tone(f.kalesh);

  return (
    <div className="dk-wrap">
      <header className="dk-head">
        <p className="dk-date">{prettyDay(day)} · Daily Kalesh</p>
        <Title size="l">{f.rashi} <em>Moon</em></Title>
        <p className="dk-muted">Chandra today in {f.moonTransit.rashi}{f.moonTransit.nakshatra ? `, ${f.moonTransit.nakshatra}` : ""}</p>
      </header>

      <section className="f-panel dk-meter" style={{ ["--dk" as string]: c }}>
        <div className="dk-num"><CountUp to={f.kalesh} /><small>%</small></div>
        <p className="dk-band">{f.meter.label}</p>
        <div className="dk-bar" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={f.kalesh} aria-label={`Kalesh meter ${f.kalesh}%: ${f.meter.label}`}><i style={{ width: `${f.kalesh}%` }} /></div>
        <p className="dk-quote">&ldquo;{f.oneLiner}&rdquo;</p>
        <dl className="dk-facts">
          <div><dt>Lucky chai</dt><dd>{f.chai}</dd></div>
          <div><dt>Avoid</dt><dd>{f.avoid.rashi} Moons<small>their Chandrashtama today</small></dd></div>
          <div><dt>Vibe with</dt><dd>{f.vibe.rashi} Moons<small>Chandra in their 11th</small></dd></div>
        </dl>
      </section>

      <section className="dk-actions">
        {isMine ? <CheckinButton done={!!streak?.activeToday} streak={streak?.current ?? 0} /> : <BtnLink href="/daily" block glyph="→">Get my own forecast</BtnLink>}
        <ShareCardButton kind="daily" src={`/api/daily/card?rashi=${f.rashi}&date=${day}`} link={`/daily?rashi=${f.rashi}`} text={`My ${f.rashi} Moon kalesh meter today: ${f.kalesh}%.`} />
      </section>

      <details className="dk-why">
        <summary>Why today? The real transits</summary>
        <ul>
          {f.factors.length ? f.factors.map((x) => <li key={x.key} data-hot={x.weight > 0 || undefined}>{x.label}</li>) : <li>No major transit pressure on your Moon today.</li>}
          {f.retro.length > 0 && <li>Vakri (moving backwards) today: {f.retro.join(", ")}</li>}
        </ul>
        <p className="dk-muted dk-small">Positions at 06:00 IST, sidereal (Lahiri), houses counted from your Moon.</p>
      </details>
      {isMine && (
        <details className="dk-why">
          <summary>Wrong Moon sign?</summary>
          <RashiSetup compact />
        </details>
      )}
    </div>
  );
}

export default function DailyPage(props: Props) {
  return (
    <main className="f-grain flex-1">
      <Suspense fallback={<CosmicLoader kind="daily" overlay={false} />}>
        <Daily {...props} />
      </Suspense>
      <p className="f-cap f-note">For entertainment only · real Gochar, unserious advice · no health, money or marriage predictions</p>
    </main>
  );
}
