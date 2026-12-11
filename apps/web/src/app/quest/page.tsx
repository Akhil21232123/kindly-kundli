import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { Card, Icon, Skeleton } from "@/components/ds";
import QuestGame from "@/components/engagement/QuestGame";
import { Disclaimer, Hero, IconList, Page } from "@/components/extras/ui";
import { titleFor } from "@/lib/engagement/quest";
import { getRun, todaysScoredRun } from "@/lib/engagement/questServer";
import { getProfile } from "@/lib/engagement/server";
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

export default function QuestPage(props: Props) {
  return (
    <Page>
      <div className="grid grid-cols-1 gap-8 desk:grid-cols-12 desk:gap-10">
        <div className="space-y-6 desk:col-span-5">
          <Hero kicker="Daily mini-game" title="Kalesh Quest" lede="One day, six choices, today's real transits. Survive with your peace intact." />
          <Card tone="low" className="hidden desk:block">
            <IconList items={[
              { icon: "moon", text: "Scenes change with today's sky" },
              { icon: "star", text: "Your Moon element tilts the odds" },
              { icon: "score", text: "One ranked run a day, practice unlimited" },
              { icon: "share", text: "Send a beat-my-score link" },
            ]} />
          </Card>
          <nav className="flex gap-3" aria-label="Daily">
            <a href="/daily" className="t-micro inline-flex min-h-12 items-center gap-2 rounded-pill border border-border-default px-4 font-semibold hover:border-lime-400"><Icon name="moon" size={16} />Daily forecast</a>
            <a href="/leaderboard" className="t-micro inline-flex min-h-12 items-center gap-2 rounded-pill border border-border-default px-4 font-semibold hover:border-lime-400"><Icon name="score" size={16} />Leaderboard</a>
          </nav>
        </div>
        <div className="desk:col-span-6 desk:col-start-7">
          <Suspense fallback={<Skeleton height={480} radius={24} />}>
            <Quest {...props} />
          </Suspense>
        </div>
      </div>
      <Disclaimer className="mt-12" />
      <p className="t-legal mt-1 text-center text-muted">One ranked run per day, practice unlimited. Ranks are points, never spend.</p>
    </Page>
  );
}
