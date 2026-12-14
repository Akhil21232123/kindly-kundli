import type { Metadata } from "next";
import { Suspense } from "react";
import { Button, Skeleton } from "@/components/ds";
import { Disclaimer, Hl, Page, Panel, Strip } from "@/components/extras/ui";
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
    <Panel label="Last Orbit · duel" id="404">
      <h1 className="x-h2">This duel doesn&apos;t exist</h1>
      <Button href="/orbit" variant="primary" size="L" block>Play today&apos;s Doomsday</Button>
    </Panel>
  );
  if (!run.fresh) return (
    <Panel label="Last Orbit · duel" id="EXPIRED">
      <h1 className="x-h2">This duel expired</h1>
      <p className="x-body x-2">Duels last 24 hours. {run.name} scored <span className="x-mono">{run.score}</span>. Start your own and send it back.</p>
      <Button href="/orbit" variant="primary" size="L" block>Play Last Orbit</Button>
    </Panel>
  );
  // eslint-disable-next-line react-hooks/purity -- request-time server render (params + DB already make it dynamic)
  const left = Math.max(0, Date.parse(run.createdAt) + 86_400_000 - Date.now());
  const sign = signName(run.sign);
  return (
    <Panel label="Last Orbit · duel" id={`T−${Math.floor(left / 3_600_000)}H ${String(Math.floor((left % 3_600_000) / 60_000)).padStart(2, "0")}M`}>
      <p className="x-eyebrow">Same seed · same debris · same doom</p>
      <h1 className="x-h1 x-h1--m">{run.name}{sign ? ` (${sign})` : ""} scored <Hl>{run.score}</Hl></h1>
      <table className="x-table">
        <tbody>
          <tr><th scope="row">Their score</th><td className="num">{run.score}</td></tr>
          <tr><th scope="row">Time left</th><td className="num">{Math.floor(left / 3_600_000)}h {Math.floor((left % 3_600_000) / 60_000)}m</td></tr>
          {run.obit && <tr><th scope="row">Obituary</th><td className="txt">&ldquo;{run.obit.text}&rdquo;</td></tr>}
        </tbody>
      </table>
      <Button href={`/orbit?duel=${run.id}`} variant="primary" size="L" block>Accept the duel</Button>
      <p className="x-notice">Free. No signup. One-tap controls. Winning proves nothing about your kundli.</p>
    </Panel>
  );
}

export default function DuelPage({ params }: Props) {
  return (
    <Page narrow>
      <Strip n="LO" name="Last Orbit · duel" right="24-hour window" className="mb-8" />
      <div className="mx-auto max-w-[560px]">
        <Suspense fallback={<Skeleton height={480} radius={0} />}>
          <Duel params={params} />
        </Suspense>
      </div>
      <Disclaimer />
    </Page>
  );
}
