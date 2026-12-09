import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { signEmoji, signName } from "@/lib/orbit/content";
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
  return (
    <div className="space-y-4">
      <div className="text-center">
        <div className="text-xs font-extrabold tracking-[0.3em] text-coral">LAST ORBIT · {run.mode === "daily" ? "DAILY DOOMSDAY" : run.mode.toUpperCase()}</div>
        <div className="mt-2 text-cream/80">{signEmoji(run.sign)} {run.name}{signName(run.sign) ? ` · ${signName(run.sign)}` : ""}</div>
        <div className="font-display text-8xl font-extrabold leading-none text-haldi">{run.score}</div>
        <div className="text-sm text-cream/60">survived {run.seconds.toFixed(1)}s · {run.day}</div>
      </div>
      {run.obit && (
        <div className="card p-4">
          <div className="text-[10px] font-extrabold tracking-widest text-cream/60">{run.obit.rarity.toUpperCase()} OBITUARY</div>
          <p className="mt-1 font-display text-xl font-bold leading-snug">&ldquo;{run.obit.text}&rdquo;</p>
        </div>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/api/orbit/card/${run.id}?fmt=square`} alt={`Share card: ${run.score} points`} width={1080} height={1080} className="w-full rounded-3xl border border-white/10" />
      {run.fresh && <a href={`/orbit/duel/${run.id}`} className="btn-primary">Beat this score on the same seed</a>}
      <a href="/orbit" className={run.fresh ? "tap flex items-center justify-center rounded-full bg-white/10 font-bold" : "btn-primary"}>Play today&apos;s Doomsday</a>
    </div>
  );
}

export default function RunPage({ params }: Props) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 py-6">
      <Suspense fallback={<div className="py-20 text-center text-cream/60">Summoning the obituary...</div>}>
        <RunView params={params} />
      </Suspense>
      <p className="mt-6 text-center text-[10px] text-cream/40">For entertainment only.</p>
    </main>
  );
}
