import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ds";
import { HeroMascot } from "@/components/extras/HeroMascot";
import RoastForm from "@/components/extras/RoastForm";
import { FreeVsPaid, Gold, Hero, LandingGrid, Page } from "@/components/extras/ui";
import { fromNick } from "@/lib/features/roast";
import { tierPrice } from "@/lib/pricing";

export const metadata: Metadata = { title: "Rashi Roast | AstroApocalypse", description: "Get roasted by your own kundli. Sun, moon, nakshatra and lagna, all computed, all judging you." };

type Props = { searchParams: Promise<{ from?: string | string[] }> };

function HeroBlock({ from }: { from: { nick: string } | null }) {
  return (
    <div className="flex flex-col items-center text-center desk:items-start desk:text-left">
      <HeroMascot pose={from ? "reveal" : "hero"} className="mb-5 desk:mb-8" />
      {from ? (
        <Hero kicker="Roast challenge" title={<>{from.nick} got roasted by their kundli. <Gold>Your turn.</Gold></>}
          lede="Enter your own details. Then roast them back." />
      ) : (
        <Hero kicker={`Rashi Roast · free line, full pack ${tierPrice("single")}`} title={<>Get roasted by your own <Gold>kundli</Gold>.</>}
          lede="Real sun, moon, nakshatra and lagna. Pick your heat level. The stars have notes." />
      )}
    </div>
  );
}

async function Body({ searchParams }: Props) {
  const sp = await searchParams;
  const from = await fromNick(typeof sp.from === "string" ? sp.from : null);
  return (
    <LandingGrid
      hero={<HeroBlock from={from} />}
      form={<RoastForm from={from} />}
      below={
        <FreeVsPaid paidLabel={`Roast pack · ${tierPrice("single")}`}
          free={[{ icon: "sun", text: "Your sun, moon and nakshatra" }, { icon: "flame", text: "One roast line from your chart" }, { icon: "share", text: "A roast-a-friend link" }]}
          paid={[{ icon: "star", text: "Your archetype title" }, { icon: "moon", text: "Moon, nakshatra and lagna roasts" }, { icon: "flame", text: "How you fight (Mars)" }, { icon: "story", text: "Story-ready share card" }]} />
      }
    />
  );
}

export default function Page_(props: Props) {
  return (
    <Page>
      <Suspense fallback={<LandingGrid hero={<HeroBlock from={null} />} form={<Skeleton height={640} radius={24} />} />}>
        <Body {...props} />
      </Suspense>
    </Page>
  );
}
