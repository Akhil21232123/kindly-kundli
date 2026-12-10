import type { Metadata } from "next";
import { Suspense } from "react";
import { Button, Card, Mascot, Skeleton } from "@/components/ds";
import { Disclaimer, Gold } from "@/components/extras/ui";
import { signName } from "@/lib/orbit/content";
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
  if (!run) return (
    <Card elevation={3} className="space-y-4 text-center">
      <div className="flex justify-center"><Mascot pose="lost" size={120} /></div>
      <h1 className="t-h3">This duel doesn&apos;t exist</h1>
      <Button href="/orbit" variant="primary" size="L" block>Play today&apos;s Doomsday</Button>
    </Card>
  );
  if (!run.fresh) return (
    <Card elevation={3} className="space-y-4 text-center">
      <div className="flex justify-center"><Mascot pose="sleep" size={120} /></div>
      <h1 className="t-h3">This duel expired</h1>
      <p className="t-body text-secondary">Duels last 24 hours. {run.name} scored <span className="t-mono-inline">{run.score}</span>. Start your own and send it back.</p>
      <Button href="/orbit" variant="primary" size="L" block>Play Last Orbit</Button>
    </Card>
  );
  // eslint-disable-next-line react-hooks/purity -- request-time server render (params + DB already make it dynamic)
  const left = Math.max(0, Date.parse(run.createdAt) + 86_400_000 - Date.now());
  const sign = signName(run.sign);
  return (
    <Card elevation={3} className="space-y-5 text-center">
      <div className="flex justify-center"><Mascot pose="wait" size={120} /></div>
      <p className="t-kicker" style={{ color: "var(--coral-400)" }}>Compatibility duel</p>
      <h1 className="t-h2">{run.name}{sign ? ` (${sign})` : ""} scored <Gold><span className="t-mono-inline">{run.score}</span></Gold></h1>
      <p className="t-body text-secondary">
        Same seed, same debris, same doom. Beat it within <span className="t-mono-inline text-primary">{Math.floor(left / 3_600_000)}h {Math.floor((left % 3_600_000) / 60_000)}m</span> and the bragging rights are yours.
      </p>
      {run.obit && <p className="t-body rounded-sm border border-subtle bg-surface-1 p-4 text-secondary">Their obituary: &ldquo;{run.obit.text}&rdquo;</p>}
      <Button href={`/orbit?duel=${run.id}`} variant="primary" size="L" block>Accept the duel</Button>
      <p className="t-micro text-muted">Free. No signup. One-tap controls. Winning proves nothing about your kundli.</p>
    </Card>
  );
}

export default function DuelPage({ params }: Props) {
  return (
    <main className="mx-auto w-full max-w-[560px] flex-1 px-4 pb-16 pt-6 min-[390px]:px-5 desk:pt-12">
      <Suspense fallback={<Skeleton height={480} radius={24} />}>
        <Duel params={params} />
      </Suspense>
      <Disclaimer />
    </main>
  );
}
