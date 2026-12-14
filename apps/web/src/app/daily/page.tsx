import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { Accordion, Button, Skeleton, SkeletonText } from "@/components/ds";
import CheckinButton from "@/components/engagement/CheckinButton";
import KaleshMeter from "@/components/engagement/KaleshMeter";
import RashiSetup from "@/components/engagement/RashiSetup";
import ShareCardButton from "@/components/engagement/ShareCardButton";
import { SkyFig } from "@/components/extras/SkyFig";
import { Disclaimer, Eyebrow, Hero, Page, Panel, RowLinks, Strip } from "@/components/extras/ui";
import { RASHIS } from "@/lib/engagement/archetype";
import { forecast } from "@/lib/engagement/forecast";
import { getStreak } from "@/lib/engagement/progress";
import { getProfile, getTransits } from "@/lib/engagement/server";
import { prettyDay, todayIST } from "@/lib/engagement/time";
import { anonId } from "@/lib/server";

type Props = { searchParams: Promise<{ rashi?: string }> };

export const metadata: Metadata = {
  title: "Daily Kalesh Forecast | AstroApocalypse",
  description: "Free daily forecast from real sidereal transits and your Moon rashi. Kalesh meter, lucky chai, who to avoid.",
};

const NODES = ["Rahu", "Ketu"];

async function Daily({ searchParams }: Props) {
  await io();
  const sp = await searchParams;
  const anon = await anonId(false);
  const profile = anon ? await getProfile(anon) : null;
  const day = todayIST();
  const shared = sp.rashi && RASHIS.includes(sp.rashi) ? RASHIS.indexOf(sp.rashi) : null;
  const mine = profile?.moon_sign_index ?? null;
  const moon = shared ?? mine;
  const strip = <Strip n="DK" name={`Daily Kalesh · ${prettyDay(day)}`} right="Transits at 06:00 IST" className="mb-8 desk:mb-12" />;

  if (moon === null) {
    return (
      <>
        {strip}
        <div className="x-grid">
          <div className="x-c7 space-y-10">
            <Hero kicker={<>Daily Kalesh forecast · <b>free</b> · every morning</>} title="Your free daily kalesh forecast"
              lede="Real sidereal transits against your Moon rashi. Kalesh meter, lucky chai and who to avoid, every morning." />
            <SkyFig n="01" title="Today's sky · sidereal (Lahiri)" size={520} />
          </div>
          <div className="x-s8"><div className="x-sticky"><RashiSetup /></div></div>
        </div>
      </>
    );
  }

  const [t, streak] = await Promise.all([getTransits(day), anon ? getStreak(anon) : null]);
  const f = forecast(moon, day, t);
  const isMine = mine === moon;
  const retro = f.retro.filter((r) => !NODES.includes(r));

  return (
    <>
      {strip}
      <div className="x-grid">
        <header className="x-c7 min-w-0">
          <Eyebrow className="x-in">{isMine ? "Your" : "Shared"} forecast · {f.sign} (sidereal)</Eyebrow>
          <h1 className="x-h1 x-in mt-3" style={{ "--d": "180ms" } as React.CSSProperties}>{f.rashi} <span className="x-sig">Moon</span></h1>
          <p className="x-lede x-in mt-4" style={{ "--d": "260ms" } as React.CSSProperties}>&ldquo;{f.oneLiner}&rdquo;</p>
        </header>

        <div className="x-s8 min-w-0 desk:row-span-3">
          <div className="x-sticky x-stack">
            <SkyFig n="01" title="Today's sky · your Moon sign marked" markSign={moon} size={460} />
            <Panel label="Graha streak" id={isMine ? `${streak?.current ?? 0} DAY${(streak?.current ?? 0) === 1 ? "" : "S"}` : "SHARED"}>
              {isMine ? (
                <CheckinButton done={!!streak?.activeToday} streak={streak?.current ?? 0} />
              ) : (
                <>
                  <p className="x-body x-2">This is the {f.rashi} forecast someone shared. What does your Moon say?</p>
                  <Button href="/daily" variant="primary" size="L" block>Get my forecast</Button>
                </>
              )}
              <ShareCardButton kind="daily" src={`/api/daily/card?rashi=${f.rashi}&date=${day}`} link={`/daily?rashi=${f.rashi}`} text={`My ${f.rashi} Moon kalesh meter today: ${f.kalesh}%.`} />
            </Panel>
            <RowLinks items={[
              { href: "/quest", n: "Q-01", t: "Play today's Kalesh Quest", d: "6 choices · 60 seconds · today's transits" },
              { href: "/leaderboard", n: "Q-02", t: "Weekly leaderboard", d: "Points from ranked quest runs" },
            ]} />
          </div>
        </div>

        <section className="x-c7 min-w-0 space-y-8">
          <KaleshMeter value={f.kalesh} label={f.meter.label} />
          <table className="x-table">
            <caption>TAB. 02 — Forecast · {prettyDay(day)}</caption>
            <tbody>
              <tr><th scope="row">Moon today</th><td className="txt">{f.moonTransit.rashi}{f.moonTransit.nakshatra ? ` · ${f.moonTransit.nakshatra}` : ""}</td></tr>
              <tr><th scope="row">Lucky chai</th><td className="txt">{f.chai}</td></tr>
              <tr><th scope="row">Avoid</th><td className="txt">{f.avoid.rashi} moons <span className="x-muted">({f.avoid.sign})</span></td></tr>
              <tr><th scope="row">Vibe with</th><td className="txt">{f.vibe.rashi} <span className="x-muted">({f.vibe.sign})</span></td></tr>
              <tr><th scope="row">Retrograde</th><td className="txt">{retro.length ? retro.join(", ") : <span className="x-muted">None today</span>}</td></tr>
            </tbody>
          </table>
          <table className="x-table">
            <caption>TAB. 03 — Why: the real transits, houses from your Moon</caption>
            <thead><tr><th>Factor</th><th className="num">Weight</th></tr></thead>
            <tbody>
              {f.factors.length ? f.factors.map((x) => (
                <tr key={x.key}><td className="txt">{x.label}</td><td className={`num ${x.weight > 0 ? "x-sig" : ""}`}>{x.weight > 0 ? `+${x.weight}` : `−${Math.abs(x.weight)}`}</td></tr>
              )) : <tr><td className="txt">No major transit pressure on your Moon today.</td><td className="num">0</td></tr>}
              <tr><td className="txt x-muted">Base</td><td className="num x-muted">30</td></tr>
            </tbody>
          </table>
          <p className="x-notice">Positions at 06:00 IST, sidereal (Lahiri), houses counted from your Moon. Meter = 30 + weights, with a small daily wobble, clamped to 3–97.</p>
          {isMine && <Accordion items={[{ id: "wrong", title: "Wrong Moon sign?", content: <RashiSetup compact /> }]} />}
        </section>
      </div>
    </>
  );
}

export default function DailyPage(props: Props) {
  return (
    <Page>
      <Suspense fallback={<div className="x-grid"><div className="x-c7"><SkeletonText lines={10} /></div><div className="x-s8"><Skeleton height={460} radius={0} /></div></div>}>
        <Daily {...props} />
      </Suspense>
      <Disclaimer extra="Real planetary maths, unserious advice" />
    </Page>
  );
}
