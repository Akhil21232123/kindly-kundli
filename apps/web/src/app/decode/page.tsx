import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ds";
import DecodeForm from "@/components/extras/DecodeForm";
import { HeroMascot } from "@/components/extras/HeroMascot";
import { FreeVsPaid, Gold, Hero, LandingGrid, Page } from "@/components/extras/ui";
import { ownScan } from "@/lib/features/decode";
import { tierPrice } from "@/lib/pricing";

export const metadata: Metadata = { title: "Kalesh Decoder | AstroApocalypse", description: "Why is my person fighting with me? Both charts + today's planets, decoded." };

type Props = { searchParams: Promise<{ scan?: string | string[] }> };

const hero = (
  <div className="flex flex-col items-center text-center desk:items-start desk:text-left">
    <HeroMascot pose="reading" className="mb-5 desk:mb-8" />
    <Hero kicker={`Kalesh Decoder · full decode ${tierPrice("single")}`}
      title={<>Why is my person <Gold>fighting with me?</Gold></>}
      lede="Your chart, their chart and today's sky. We find the planet pair that's causing the kalesh." />
  </div>
);

const below = (
  <FreeVsPaid paidLabel={`Full decode · ${tierPrice("single")}`}
    free={[{ icon: "moon", text: "The planet pair behind the kalesh" }, { icon: "info", text: "What it means, in plain words" }, { icon: "shield", text: "Nothing you type is saved" }]}
    paid={[{ icon: "score", text: "Kalesh level out of 10" }, { icon: "lifebuoy", text: "What they actually need" }, { icon: "story", text: "What to say, and what not to" }, { icon: "star", text: "A peace offering that fits their chart" }]} />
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
      <LandingGrid hero={hero} below={below}
        form={<Suspense fallback={<Skeleton height={720} radius={24} />}><Body {...props} /></Suspense>} />
    </Page>
  );
}
