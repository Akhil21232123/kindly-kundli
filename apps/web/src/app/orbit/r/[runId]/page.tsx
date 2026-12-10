import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Button, Card, Mascot, Skeleton } from "@/components/ds";
import { Disclaimer } from "@/components/extras/ui";
import { signName } from "@/lib/orbit/content";
import { getPublicRun } from "@/lib/orbit/runs";

type Props = { params: Promise<{ runId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { runId } = await params;
  const run = await getPublicRun(runId);
  const title = run ? `${run.name} scored ${run.score} in Last Orbit` : "Last Orbit";
  const description = run?.obit ? `"${run.obit.text}" Tap. Don't die. Can you beat it?` : "Tap. Don't die.";
  return {
    title: `${title} | AstroApocalypse`, description,
    openGraph: { title, description, images: [{ url: `/api/orbit/card/${runId}?fmt=square`, width: 1080, height: 1080 }] },
    twitter: { card: "summary_large_image", title, description, images: [`/api/orbit/card/${runId}?fmt=square`] },
    robots: { index: false },
  };
}

async function RunView({ params }: Props) {
  const { runId } = await params;
  const run = await getPublicRun(runId);
  if (!run) notFound();
  const sign = signName(run.sign);
  return (
    <div className="grid grid-cols-1 gap-6 desk:grid-cols-12 desk:items-start desk:gap-10">
      <div className="space-y-5 desk:col-span-6">
        <div className="text-center desk:text-left">
          <p className="t-kicker" style={{ color: "var(--coral-400)" }}>Last Orbit · {run.mode === "daily" ? "Daily Doomsday" : run.mode}</p>
          <p className="t-body mt-2 text-secondary">{run.name}{sign ? ` · ${sign}` : ""}</p>
          <p className="t-score-xl mt-1 text-gold-400">{run.score}</p>
          <p className="t-micro mt-1 text-muted">survived <span className="t-mono-inline">{run.seconds.toFixed(1)}</span>s · {run.day}</p>
        </div>
        {run.obit && (
          <Card>
            <p className="t-kicker" style={{ color: run.obit.rarity === "legendary" ? "var(--gold-400)" : "var(--text-secondary)" }}>{run.obit.rarity} obituary</p>
            <p className="mt-2 font-display text-[22px] font-extrabold leading-snug">&ldquo;{run.obit.text}&rdquo;</p>
          </Card>
        )}
        <div className="space-y-3">
          {run.fresh && <Button href={`/orbit/duel/${run.id}`} variant="primary" size="L" block>Beat this score on the same seed</Button>}
          <Button href="/orbit" variant={run.fresh ? "secondary" : "primary"} size="L" block>Play today&apos;s Doomsday</Button>
        </div>
      </div>
      <div className="desk:col-span-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/orbit/card/${run.id}?fmt=square`} alt={`Share card: ${run.score} points`} width={1080} height={1080} className="h-auto w-full rounded-lg border border-subtle shadow-elev-3" />
      </div>
    </div>
  );
}

export default function RunPage({ params }: Props) {
  return (
    <main className="mx-auto w-full max-w-[1080px] flex-1 px-4 pb-16 pt-6 min-[390px]:px-5 desk:px-10 desk:pt-12">
      <Suspense fallback={<div className="flex flex-col items-center gap-4 py-16"><Mascot pose="reading" size={120} /><Skeleton width={200} height={20} /></div>}>
        <RunView params={params} />
      </Suspense>
      <Disclaimer />
    </main>
  );
}
