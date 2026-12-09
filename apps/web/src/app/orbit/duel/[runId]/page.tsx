import type { Metadata } from "next";
import { Suspense } from "react";
import { signEmoji } from "@/lib/orbit/content";
import { getPublicRun } from "@/lib/orbit/runs";

type Props = { params: Promise<{ runId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { runId } = await params;
  const run = await getPublicRun(runId);
  const title = run ? `${run.name} challenged you: beat ${run.score} in Last Orbit` : "Last Orbit duel";
  return {
    title: `${title} | AstroApocalypse`,
    description: "Same seed. Same doom. 24 hours. Tap. Don't die.",
    openGraph: { title, description: "Same seed. Same doom. 24 hours.", images: [{ url: `/api/orbit/card/${runId}?fmt=square`, width: 1080, height: 1080 }] },
    robots: { index: false },
  };
}

async function Duel({ params }: Props) {
  const { runId } = await params;
  const run = await getPublicRun(runId);
  if (!run) return <p className="py-16 text-center text-cream/70">This duel doesn&apos;t exist. <a className="underline" href="/orbit">Play today&apos;s Doomsday</a></p>;
  if (!run.fresh) return (
    <div className="space-y-4 py-10 text-center">
      <div className="font-display text-3xl font-extrabold">This duel expired</div>
      <p className="text-cream/70">Duels last 24 hours. {run.name} scored {run.score}. Start your own and send it back.</p>
      <a href="/orbit" className="btn-primary">Play Last Orbit</a>
    </div>
  );
  // eslint-disable-next-line react-hooks/purity -- request-time server render (params + DB already make it dynamic)
  const left = Math.max(0, Date.parse(run.createdAt) + 86_400_000 - Date.now());
  return (
    <div className="space-y-5 py-6 text-center">
      <div className="text-xs font-extrabold tracking-[0.3em] text-coral">COMPATIBILITY DUEL</div>
      <div className="font-display text-3xl font-extrabold leading-tight">{signEmoji(run.sign)} {run.name} scored <span className="text-haldi">{run.score}</span></div>
      <p className="text-cream/75">Same seed, same debris, same doom. Beat it within {Math.floor(left / 3_600_000)}h {Math.floor((left % 3_600_000) / 60_000)}m and the bragging rights are yours.</p>
      {run.obit && <p className="card p-3 text-sm italic text-cream/80">Their obituary: &ldquo;{run.obit.text}&rdquo;</p>}
      <a href={`/orbit?duel=${run.id}`} className="btn-primary">Accept the duel</a>
      <p className="text-[11px] text-cream/50">Free. No signup. One tap controls. Winning proves nothing about your kundli. For entertainment only.</p>
    </div>
  );
}

export default function DuelPage({ params }: Props) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4">
      <Suspense fallback={<div className="py-20 text-center text-cream/60">Loading the duel...</div>}>
        <Duel params={params} />
      </Suspense>
    </main>
  );
}
