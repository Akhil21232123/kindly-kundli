import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Button, Skeleton } from "@/components/ds";
import { Disclaimer, Eyebrow, Page, Panel, Strip } from "@/components/extras/ui";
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
    <>
      <Strip n="LO" name={`Run № ${run.id} · ${run.mode === "daily" ? "Daily Doomsday" : run.mode}`} right={run.day} className="mb-8 desk:mb-12" />
      <div className="x-grid">
        <div className="x-c6 min-w-0 space-y-8">
          <div>
            <Eyebrow>Last Orbit · {run.name}{sign ? ` · ${sign}` : ""}</Eyebrow>
            <p className="x-fig-num mt-3">{run.score}<small>pts</small></p>
          </div>
          <table className="x-table">
            <tbody>
              <tr><th scope="row">Survived</th><td className="num">{run.seconds.toFixed(1)} s</td></tr>
              <tr><th scope="row">Mode</th><td className="num">{run.mode === "daily" ? "Daily Doomsday" : run.mode}</td></tr>
              <tr><th scope="row">Day</th><td className="num">{run.day}</td></tr>
            </tbody>
          </table>
          {run.obit && (
            <Panel label={`${run.obit.rarity} obituary`} id="F-01">
              <p className="x-h3">&ldquo;{run.obit.text}&rdquo;</p>
            </Panel>
          )}
          <div className="space-y-3">
            {run.fresh && <Button href={`/orbit/duel/${run.id}`} variant="primary" size="L" block>Beat this score on the same seed</Button>}
            <Button href="/orbit" variant={run.fresh ? "secondary" : "primary"} size="L" block>Play today&apos;s Doomsday</Button>
          </div>
        </div>
        <figure className="x-fig desk:col-span-5 desk:col-start-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/orbit/card/${run.id}?fmt=square`} alt={`Share card: ${run.score} points`} width={1080} height={1080} className="h-auto w-full border border-ink" />
          <figcaption className="x-fig__cap"><span>FIG. 01 — Share card, 1080 × 1080</span></figcaption>
        </figure>
      </div>
    </>
  );
}

export default function RunPage({ params }: Props) {
  return (
    <Page>
      <Suspense fallback={<Skeleton height={480} radius={0} />}>
        <RunView params={params} />
      </Suspense>
      <Disclaimer />
    </Page>
  );
}
