import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { Skeleton } from "@/components/ds";
import QuestGame from "@/components/engagement/QuestGame";
import { Disclaimer, Hero, Page, RowLinks, Strip } from "@/components/extras/ui";
import { STEPS, START_SCORE, titleFor } from "@/lib/engagement/quest";
import { getRun, todaysScoredRun } from "@/lib/engagement/questServer";
import { getProfile } from "@/lib/engagement/server";
import { todayIST, prettyDay } from "@/lib/engagement/time";
import { anonId } from "@/lib/server";

type Props = { searchParams: Promise<{ vs?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { vs } = await searchParams;
  return {
    title: "Kalesh Quest | AstroApocalypse",
    description: "A 60-second choose-your-path day under today's real planetary transits. Beat your friend's score.",
    openGraph: vs ? { images: [{ url: `/api/quest/card?run=${encodeURIComponent(vs)}`, width: 1080, height: 1920 }] } : undefined,
  };
}

async function Quest({ searchParams }: Props) {
  await io();
  const { vs } = await searchParams;
  const anon = await anonId(false);
  const [played, profile, vsRun] = await Promise.all([
    anon ? todaysScoredRun(anon) : null,
    anon ? getProfile(anon) : null,
    vs ? getRun(vs) : null,
  ]);
  return (
    <QuestGame
      hasChart={profile?.moon_sign_index != null}
      played={played ? { ...played, practice: false, blurb: titleFor(played.score).blurb } : null}
      vs={vsRun && vsRun.anon_id !== anon ? { id: vsRun.id, score: vsRun.score, title: vsRun.title, who: vsRun.nickname ?? "Your friend" } : null}
    />
  );
}

async function Day() {
  await io();
  return <>{prettyDay(todayIST())}</>;
}

/** TAB. 01: the rules, as numbers. */
function Rules() {
  const rows: [string, string][] = [
    ["Scenes", String(STEPS)],
    ["Start score", String(START_SCORE)],
    ["Score range", "0 – 1000"],
    ["Ranked runs", "1 / day"],
    ["Practice runs", "Unlimited"],
    ["Odds tilt", "Your Moon element"],
    ["Scene set", "Today's transits, 06:00 IST"],
  ];
  return (
    <table className="x-table">
      <caption>TAB. 01 — Rules of play</caption>
      <tbody>{rows.map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td className="num">{v}</td></tr>)}</tbody>
    </table>
  );
}

export default function QuestPage(props: Props) {
  return (
    <Page>
      <Strip n="KQ" name={<>Kalesh Quest · <Suspense fallback="today"><Day /></Suspense></>} right="Daily mini-game" className="mb-8 desk:mb-12" />
      <div className="x-grid">
        <div className="x-c5 min-w-0 space-y-10">
          <Hero kicker={<>Daily mini-game · <b>free</b></>} title="Kalesh Quest" lede="One day, six choices, today's real transits. Survive with your peace intact." />
          <Rules />
          <RowLinks items={[
            { href: "/daily", n: "D-01", t: "Daily Kalesh forecast", d: "Your Moon vs today's sky" },
            { href: "/leaderboard", n: "D-02", t: "Weekly leaderboard", d: "Sum of ranked runs" },
          ]} />
        </div>
        <div className="min-w-0 desk:col-span-6 desk:col-start-7">
          <Suspense fallback={<Skeleton height={480} radius={0} />}>
            <Quest {...props} />
          </Suspense>
        </div>
      </div>
      <Disclaimer extra="Ranks are points, never spend" />
    </Page>
  );
}
