import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import CheckinButton from "@/components/engagement/CheckinButton";
import KaleshMeter from "@/components/engagement/KaleshMeter";
import RashiSetup from "@/components/engagement/RashiSetup";
import ShareCardButton from "@/components/engagement/ShareCardButton";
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

function Nav() {
  return (
    <header className="flex items-center justify-end">
      <nav className="flex gap-2 text-xs font-semibold">
        <a href="/quest" className="rounded-full bg-white/10 px-3 py-2">🎮 Quest</a>
        <a href="/leaderboard" className="rounded-full bg-white/10 px-3 py-2">🏆</a>
      </nav>
    </header>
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

  if (moon === null) return <RashiSetup />;

  const [t, streak] = await Promise.all([getTransits(day), anon ? getStreak(anon) : null]);
  const f = forecast(moon, day, t);
  const isMine = mine === moon;

  return (
    <div className="space-y-4">
      <div className="rise text-center">
        <div className="text-xs uppercase tracking-widest text-haldi">{prettyDay(day)} · Daily Kalesh Forecast</div>
        <h1 className="mt-1 font-display text-4xl font-extrabold">{f.rashi} Moon</h1>
        <div className="text-sm text-cream/60">{f.sign} (sidereal) · Moon today in {f.moonTransit.rashi}{f.moonTransit.nakshatra ? `, ${f.moonTransit.nakshatra}` : ""}</div>
      </div>

      <div className="card rise space-y-5 p-5">
        <KaleshMeter value={f.kalesh} label={f.meter.label} emoji={f.meter.emoji} />
        <p className="font-display text-xl font-extrabold leading-snug">&ldquo;{f.oneLiner}&rdquo;</p>
        <div className="grid grid-cols-1 gap-2 text-sm">
          <div className="rounded-2xl bg-white/5 p-3">☕ <b>Lucky chai:</b> {f.chai}</div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-2xl bg-white/5 p-3">🙅 <b>Avoid:</b> {f.avoid.rashi} moons <span className="text-cream/55">({f.avoid.sign})</span></div>
            <div className="rounded-2xl bg-white/5 p-3">🤝 <b>Vibe with:</b> {f.vibe.rashi} <span className="text-cream/55">({f.vibe.sign})</span></div>
          </div>
        </div>
        <details className="rounded-2xl bg-white/5 p-3 text-sm">
          <summary className="cursor-pointer font-semibold">Why? The real transits</summary>
          <ul className="mt-2 space-y-1 text-cream/75">
            {f.factors.length ? f.factors.map((x) => <li key={x.key}>{x.weight > 0 ? "🌶️" : "🧊"} {x.label}</li>) : <li>No major transit pressure on your Moon today.</li>}
            {f.retro.length > 0 && <li>↩️ Retrograde today: {f.retro.join(", ")}</li>}
          </ul>
          <p className="mt-2 text-xs text-cream/50">Positions at 06:00 IST, sidereal (Lahiri), houses counted from your Moon.</p>
        </details>
      </div>

      {isMine ? (
        <CheckinButton done={!!streak?.activeToday} streak={streak?.current ?? 0} />
      ) : (
        <div className="card space-y-3 p-4 text-center">
          <p className="text-sm">This is the {f.rashi} forecast someone shared. What does your Moon say?</p>
          <a href="/daily" className="btn-primary">Get my forecast</a>
        </div>
      )}
      <ShareCardButton kind="daily" src={`/api/daily/card?rashi=${f.rashi}&date=${day}`} link={`/daily?rashi=${f.rashi}`} text={`My ${f.rashi} Moon kalesh meter today: ${f.kalesh}%.`} />
      <a href="/quest" className="card block p-4 text-center font-semibold">🎮 Play today&apos;s Kalesh Quest →</a>
      {isMine && <details className="text-center text-xs text-cream/50"><summary className="cursor-pointer">Wrong Moon sign?</summary><div className="mt-3 text-left"><RashiSetup compact /></div></details>}
    </div>
  );
}

export default function DailyPage(props: Props) {
  return (
    <main className="mx-auto w-full max-w-md space-y-5 px-5 pb-16 pt-6">
      <Nav />
      <Suspense fallback={<div className="card h-96 animate-pulse" />}>
        <Daily {...props} />
      </Suspense>
      <p className="text-center text-xs text-cream/50">For entertainment only. Real planetary maths, unserious advice. No health, money or marriage predictions.</p>
    </main>
  );
}
