import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { Accordion, Button, Card, Icon, Mascot, Skeleton, SkeletonText } from "@/components/ds";
import CheckinButton from "@/components/engagement/CheckinButton";
import KaleshMeter from "@/components/engagement/KaleshMeter";
import RashiSetup from "@/components/engagement/RashiSetup";
import ShareCardButton from "@/components/engagement/ShareCardButton";
import { HeroMascot } from "@/components/extras/HeroMascot";
import { CardTitle, Disclaimer, Hero, Kicker, Page, Split } from "@/components/extras/ui";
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

function QuestPromo() {
  return (
    <a href="/quest" className="group flex min-h-16 items-center gap-4 rounded-md border border-subtle bg-surface-1 p-4 transition-colors hover:border-gold-400 desk:rounded-lg desk:p-5">
      <Icon name="star" size={24} className="shrink-0 text-gold-400" />
      <span className="flex-1">
        <span className="t-body-strong block">Play today&apos;s Kalesh Quest</span>
        <span className="t-micro text-muted">6 choices, 60 seconds, today&apos;s real transits</span>
      </span>
      <Icon name="arrow-right" size={20} className="text-secondary transition-transform group-hover:translate-x-1" />
    </a>
  );
}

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
      <div className="grid grid-cols-1 gap-8 desk:grid-cols-12 desk:gap-10">
        <div className="flex flex-col items-center text-center desk:col-span-6 desk:items-start desk:text-left">
          <HeroMascot pose="listening" className="mb-5 desk:mb-8" />
          <Hero kicker={`${prettyDay(day)} · Daily Kalesh Forecast`} title="Your free daily kalesh forecast"
            lede="Real sidereal transits against your Moon rashi. Kalesh meter, lucky chai and who to avoid, every morning." />
        </div>
        <div className="desk:col-span-5 desk:col-start-8"><RashiSetup /></div>
      </div>
    );
  }

  const [t, streak] = await Promise.all([getTransits(day), anon ? getStreak(anon) : null]);
  const f = forecast(moon, day, t);
  const isMine = mine === moon;

  const facts = [
    { icon: "sun" as const, k: "Lucky chai", v: f.chai },
    { icon: "flag" as const, k: "Avoid", v: <>{f.avoid.rashi} moons <span className="text-muted">({f.avoid.sign})</span></> },
    { icon: "bestie" as const, k: "Vibe with", v: <>{f.vibe.rashi} <span className="text-muted">({f.vibe.sign})</span></> },
  ];

  return (
    <Split
      main={<>
        <header className="rise flex items-start justify-between gap-4">
          <div className="min-w-0">
            <Kicker>{prettyDay(day)} · Daily Kalesh Forecast</Kicker>
            <h1 className="t-display-xl mt-2">{f.rashi} Moon</h1>
            <p className="t-body-l mt-2 text-secondary">
              {f.sign} (sidereal) · Moon today in {f.moonTransit.rashi}{f.moonTransit.nakshatra ? `, ${f.moonTransit.nakshatra}` : ""}
            </p>
          </div>
          <span className="shrink-0 desk:hidden"><Mascot pose={f.kalesh >= 50 ? "wait" : "hero"} size={80} /></span>
        </header>
        <Card elevation={3} className="space-y-6">
          <KaleshMeter value={f.kalesh} label={f.meter.label} />
          <blockquote className="border-l-2 border-gold-400 pl-4">
            <p className="font-display text-[22px] font-extrabold leading-snug desk:text-[26px]">&ldquo;{f.oneLiner}&rdquo;</p>
          </blockquote>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {facts.map((x) => (
              <li key={x.k} className="rounded-sm border border-subtle bg-surface-1 p-4">
                <p className="t-micro flex items-center gap-2 text-muted"><Icon name={x.icon} size={16} className="text-gold-400" />{x.k}</p>
                <p className="t-body-strong mt-1">{x.v}</p>
              </li>
            ))}
          </ul>
          <Accordion items={[{
            id: "why", title: "Why? The real transits",
            content: (
              <div className="space-y-3">
                <ul className="space-y-2">
                  {f.factors.length ? f.factors.map((x) => (
                    <li key={x.key} className="t-body flex items-start gap-3">
                      <Icon name={x.weight > 0 ? "flame" : "check"} size={18} className={`mt-1 shrink-0 ${x.weight > 0 ? "text-coral-500" : "text-success-500"}`} />{x.label}
                    </li>
                  )) : <li className="t-body">No major transit pressure on your Moon today.</li>}
                  {f.retro.length > 0 && <li className="t-body flex items-start gap-3"><Icon name="refresh" size={18} className="mt-1 shrink-0 text-nebula-400" />Retrograde today: {f.retro.join(", ")}</li>}
                </ul>
                <p className="t-micro text-muted">Positions at <span className="t-mono-inline">06:00</span> IST, sidereal (Lahiri), houses counted from your Moon.</p>
              </div>
            ),
          }]} />
        </Card>
        {isMine && <Accordion items={[{ id: "wrong", title: "Wrong Moon sign?", content: <RashiSetup compact /> }]} />}
      </>}
      aside={<>
        <div className="hidden justify-center desk:flex"><Mascot pose={f.kalesh >= 50 ? "wait" : "hero"} size={160} /></div>
        <Card className="space-y-4">
          {isMine ? (
            <>
              <CardTitle icon="flame" aside={<span className="t-data text-gold-400">{streak?.current ?? 0} day{(streak?.current ?? 0) === 1 ? "" : "s"}</span>}>Graha Streak</CardTitle>
              <CheckinButton done={!!streak?.activeToday} streak={streak?.current ?? 0} />
            </>
          ) : (
            <>
              <CardTitle icon="moon">Shared forecast</CardTitle>
              <p className="t-body text-secondary">This is the {f.rashi} forecast someone shared. What does your Moon say?</p>
              <Button href="/daily" variant="primary" size="L" block>Get my forecast</Button>
            </>
          )}
          <ShareCardButton kind="daily" src={`/api/daily/card?rashi=${f.rashi}&date=${day}`} link={`/daily?rashi=${f.rashi}`} text={`My ${f.rashi} Moon kalesh meter today: ${f.kalesh}%.`} />
        </Card>
        <QuestPromo />
        <a href="/leaderboard" className="t-micro flex min-h-12 items-center justify-center gap-2 text-nebula-400 underline underline-offset-4">Weekly leaderboard</a>
      </>}
    />
  );
}

export default function DailyPage(props: Props) {
  return (
    <Page>
      <Suspense fallback={<Split main={<Card><SkeletonText lines={8} /></Card>} aside={<Skeleton height={240} radius={24} />} />}>
        <Daily {...props} />
      </Suspense>
      <Disclaimer className="mt-12" />
      <p className="t-legal mt-1 text-center text-muted">Real planetary maths, unserious advice. No health, money or marriage predictions.</p>
    </Page>
  );
}
