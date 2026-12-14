import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ds";
import DecodeForm from "@/components/extras/DecodeForm";
import { TransitTable } from "@/components/extras/SkyFig";
import { Hl, Hero, LandingGrid, Page, Strip } from "@/components/extras/ui";
import { ownScan } from "@/lib/features/decode";
import { tierPrice } from "@/lib/pricing";

export const metadata: Metadata = { title: "Kalesh Decoder | AstroApocalypse", description: "Why is my person fighting with me? Both charts + today's planets, decoded." };

type Props = { searchParams: Promise<{ scan?: string | string[] }> };

const hero = (
  <div className="space-y-10 desk:space-y-14">
    <Hero kicker={<>Kalesh Decoder · cause free · full decode <b>{tierPrice("single")}</b></>}
      title={<>Why is my person <Hl>fighting with me?</Hl></>}
      lede="Your chart, their chart and today's sky. We find the planet pair that's causing the kalesh." />
    <TransitTable n="01" />
  </div>
);

const below = (
  <table className="x-table">
    <caption>TAB. 02 — Free vs full decode</caption>
    <thead><tr><th>Item</th><th className="num">Free</th><th className="num">{tierPrice("single")}</th></tr></thead>
    <tbody>
      {([["The planet pair behind the kalesh", true], ["What it means, in plain words", true], ["Kalesh level out of 10", false], ["What they actually need", false], ["What to say, and what not to", false], ["A peace offering that fits their chart", false]] as const).map(([t, free]) => (
        <tr key={t}><td className="txt">{t}</td><td className="num">{free ? "✓" : "—"}</td><td className="num">✓</td></tr>
      ))}
    </tbody>
  </table>
);

async function Body({ searchParams }: Props) {
  const sp = await searchParams;
  // Only reuse a scan this visitor created (anon cookie must match); never expose its birth inputs.
  const s = await ownScan(typeof sp.scan === "string" ? sp.scan : null);
  return <DecodeForm scan={s ? { id: s.id, a: s.a_nick, b: s.b_nick } : null} />;
}

export default function DecodePage(props: Props) {
  return (
    <Page>
      <Strip n="KD" name="Kalesh Decoder · two charts × today's transits" right="IST" className="mb-8 desk:mb-12" />
      <LandingGrid hero={hero} below={below}
        form={<Suspense fallback={<Skeleton height={720} radius={0} />}><Body {...props} /></Suspense>} />
      <p className="x-notice mt-12">Nothing you type in the context line is saved. If something sounds unsafe, we show helplines instead of jokes, and nothing is charged.</p>
    </Page>
  );
}
