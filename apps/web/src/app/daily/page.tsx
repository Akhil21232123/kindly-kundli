import type { Metadata } from "next";
import { CountUp } from "@/components/depth/CountUp";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { io } from "next/cache";
import { Suspense } from "react";
import CheckinButton from "@/components/engagement/CheckinButton";
import RashiSetup from "@/components/engagement/RashiSetup";
import { DailyTomorrow } from "@/components/engagement/DailyTomorrow";
import { ShareKit } from "@/components/share/ShareKit";
import { BtnLink, Title } from "@/components/film";
import "@/components/engagement/daily.css";
import { RASHIS } from "@/lib/engagement/archetype";
import { forecast } from "@/lib/engagement/forecast";
import { getStreak } from "@/lib/engagement/progress";
import { getTransits } from "@/lib/engagement/server";
import { dailyChoice } from "@/lib/engagement/daily-choice";
import { DailyWho } from "@/components/engagement/DailyWho";
import { getServerUser } from "@/lib/auth-server";
import { listMySkies } from "@/lib/cosmic";
import { prettyDay, todayIST } from "@/lib/engagement/time";
import { anonId } from "@/lib/server";
import { dailyCopy } from "@/lib/writer/daily";

type Props = { searchParams: Promise<{ rashi?: string }> };

export const metadata: Metadata = {
  title: "Daily Kalesh Forecast",
  description: "Free daily forecast from real sidereal transits and your Chandra rashi. Kalesh meter, lucky chai, who to avoid.",
};

const tone = (k: number) => (k >= 75 ? "var(--pink-500)" : k >= 50 ? "var(--amber-400)" : "var(--trust-500)");

async function Daily({ searchParams }: Props) {
  await io();
  const sp = await searchParams;
  const anon = await anonId(false);
  const [choice, user] = await Promise.all([dailyChoice(anon), getServerUser()]);
  const skies = (await listMySkies(anon, user?.id ?? null)).map((k) => ({ id: k.id, nick: k.nick, rashi: k.rashi }));
  const day = todayIST();
  const shared = sp.rashi && RASHIS.includes(sp.rashi) ? RASHIS.indexOf(sp.rashi) : null;
  const mine = choice?.moon ?? null;
  const moon = shared ?? mine;

  // Ask first (owner, 15 Dec): no forecast until the person says whose day it is.
  if (moon === null) {
    return (
      <div className="dk-wrap">
        <header className="dk-head">
          <p className="f-deva" lang="hi">रोज़ का कलेश</p>
          <Title size="l">Whose <em>day?</em></Title>
          <p className="dk-lede">Today&apos;s real sky, counted from a Chandra rashi. One meter, one line, who to avoid. Free, every day.</p>
        </header>
        <section className="f-panel dk-setup">
          <h2 className="dk-h2">{skies.length ? "Pick a sky, or a Chandra rashi" : "Pick a Chandra rashi"}</h2>
          <p className="dk-muted">Indian astrology runs on the Chandra rashi, not the sun sign from Instagram. We remember your pick on this phone; change it any time.</p>
          <RashiSetup compact skies={skies} />
        </section>
      </div>
    );
  }

  const [t, streak] = await Promise.all([getTransits(day), anon ? getStreak(anon) : null]);
  const isMine = mine === moon;
  const f = forecast(moon, day, t, isMine ? choice?.nak ?? null : null, isMine ? choice?.bav ?? null : null);
  const c = tone(f.kalesh);
  const p = f.panchang;

  return (
    <div className="dk-wrap">
      <header className="dk-head">
        <p className="dk-date">{prettyDay(day)} · Daily Kalesh</p>
        <Title size="l">{f.rashi} <em>Chandra</em></Title>
        {isMine && <DailyWho label={choice?.who ? `For ${choice.who}` : "Your Chandra rashi"} skies={skies} current={choice?.skyId ?? null} />}
        <p className="dk-muted">Chandra today in {f.moonTransit.rashi}{f.moonTransit.nakshatra ? `, ${f.moonTransit.nakshatra}` : ""}</p>
      </header>

      <section className="f-panel dk-meter" style={{ ["--dk" as string]: c }}>
        <div className="dk-num"><CountUp to={f.kalesh} /><small>%</small></div>
        <p className="dk-band">{f.meter.label}</p>
        <div className="dk-bar" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={f.kalesh} aria-label={`Kalesh meter ${f.kalesh}%: ${f.meter.label}`}><i style={{ width: `${f.kalesh}%` }} /></div>
        {/* the page never waits on the AI: the computed bank line shows first and the AI line streams in over it */}
        <Suspense fallback={<p className="dk-quote">&ldquo;{f.oneLiner}&rdquo;</p>}><DailyLine f={f} /></Suspense>
        <dl className="dk-facts">
          <div><dt>Lucky chai</dt><dd>{f.chai}</dd></div>
          <div><dt>Avoid</dt><dd>{f.avoid.rashi} Chandra<small>their Chandrashtama today</small></dd></div>
          <div><dt>Vibe with</dt><dd>{f.vibe.rashi} Chandra<small>Chandra in their 11th</small></dd></div>
        </dl>
      </section>

      <section className="dk-actions">
        {isMine ? <CheckinButton done={!!streak?.activeToday} streak={streak?.current ?? 0} /> : <BtnLink href="/daily" block glyph="→">Get my own forecast</BtnLink>}
        <ShareKit quiet card={`/api/daily/card?rashi=${f.rashi}&date=${day}`} path={`/daily?rashi=${f.rashi}`} surface="daily"
          text={`${f.rashi} Chandra kalesh meter today: ${f.kalesh}%. Check yours:`} />
      </section>

      <DailyTomorrow moon={moon} day={day} />

      <details className="dk-why">
        <summary>Why today? The real transits</summary>
        <ul>
          {f.factors.length ? f.factors.map((x) => <li key={x.key} data-hot={x.weight > 0 || undefined}>{x.label}</li>) : <li>No major transit pressure on your Chandra today.</li>}
          {f.retro.length > 0 && <li>Vakri (moving backwards) today: {f.retro.join(", ")}</li>}
          {p && <li>Panchang: {p.tithi.paksha} {p.tithi.name}, {p.vara.name}, {p.nakshatra.name} nakshatra, {p.yoga.name} yoga, {p.karana} karana</li>}
          {p?.rahu_kaal && <li>Rahu Kaal ({p.city}): {p.rahu_kaal.start}–{p.rahu_kaal.end}. Don&apos;t start new things in this window.</li>}
        </ul>
        <p className="dk-muted dk-small">Positions at 06:00 IST, sidereal (Lahiri), houses counted from your Chandra. Panchang at sunrise.</p>
      </details>
    </div>
  );
}

async function DailyLine({ f }: { f: Parameters<typeof dailyCopy>[0] }) {
  const ai = await dailyCopy(f, 6000).catch(() => null);
  return (
    <>
      <p className="dk-quote">&ldquo;{ai?.line ?? f.oneLiner}&rdquo;</p>
      {ai?.tip && <p className="dk-muted dk-small">Today&apos;s move: {ai.tip}</p>}
    </>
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
