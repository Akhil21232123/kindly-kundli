import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import QuestGame from "@/components/engagement/QuestGame";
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
    <main className="mx-auto w-full max-w-md space-y-5 px-5 pb-16 pt-6">
      <header className="flex items-center justify-end">
        <nav className="flex gap-2 text-xs font-semibold">
          <a href="/daily" className="rounded-full bg-white/10 px-3 py-2">🌙 Daily</a>
          <a href="/leaderboard" className="rounded-full bg-white/10 px-3 py-2">🏆</a>
        </nav>
      </header>
      <div className="text-center">
        <div className="text-xs uppercase tracking-widest text-haldi">Daily mini-game</div>
        <h1 className="font-display text-4xl font-extrabold">Kalesh Quest</h1>
      </div>
      <Suspense fallback={<div className="card h-96 animate-pulse" />}>
        <Quest {...props} />
      </Suspense>
      <p className="text-center text-xs text-cream/50">For entertainment only. One ranked run per day, practice unlimited. Ranks are points, never spend.</p>
    </main>
  );
}
