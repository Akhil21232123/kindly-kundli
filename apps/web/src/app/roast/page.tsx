import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ds";
import RoastForm from "@/components/extras/RoastForm";
import { SkyFig } from "@/components/extras/SkyFig";
import { Hl, Hero, LandingGrid, Page, Strip } from "@/components/extras/ui";
import { fromNick } from "@/lib/features/roast";
import { tierPrice } from "@/lib/pricing";

export const metadata: Metadata = { title: "Rashi Roast | AstroApocalypse", description: "Get roasted by your own kundli. Sun, moon, nakshatra and lagna, all computed, all judging you." };

type Props = { searchParams: Promise<{ from?: string | string[] }> };

function HeroBlock({ from }: { from: { nick: string } | null }) {
  return from ? (
    <Hero kicker={<>Roast challenge · from <b>{from.nick}</b></>} title={<>{from.nick} got roasted by their kundli. <Hl>Your turn.</Hl></>}
      lede="Enter your own details. Then roast them back." />
  ) : (
    <Hero kicker={<>Rashi Roast · free line · full pack <b>{tierPrice("single")}</b></>} title={<>Get roasted by your own <Hl>kundli</Hl>.</>}
      lede="Real sun, moon, nakshatra and lagna. Pick your heat level. The stars have notes." />
  );
}

/** What gets read from your chart, and what the pack adds (a ruled spec table, no feature cards). */
function Spec() {
  const rows: [string, string, string][] = [
    ["Sun, Moon rashi, nakshatra, lagna", "Swiss Ephemeris, Lahiri", "Free"],
    ["Roast line", "Your sun sign", "Free"],
    ["Archetype title", "Moon element × sun sign", tierPrice("single")],
    ["Moon, nakshatra, lagna roasts", "3 findings", tierPrice("single")],
    ["How you fight", "Mars sign element", tierPrice("single")],
    ["Story card", "1080 × 1920", tierPrice("single")],
  ];
  return (
    <table className="x-table">
      <caption>TAB. 02 — What your chart gets roasted on</caption>
      <thead><tr><th>Item</th><th className="max-[430px]:hidden">Computed from</th><th className="num">Price</th></tr></thead>
      <tbody>{rows.map(([a, b, c]) => <tr key={a}><td>{a}</td><td className="x-muted max-[430px]:hidden">{b}</td><td className="num">{c}</td></tr>)}</tbody>
    </table>
  );
}

async function Body({ searchParams }: Props) {
  const sp = await searchParams;
  const from = await fromNick(typeof sp.from === "string" ? sp.from : null);
  return <Layout from={from} form={<RoastForm from={from} />} />;
}

function Layout({ from, form }: { from: { nick: string } | null; form: React.ReactNode }) {
  return (
    <LandingGrid
      hero={<div className="space-y-10 desk:space-y-14"><HeroBlock from={from} /><SkyFig n="01" title="The sky your chart is read against · sidereal" size={520} /></div>}
      form={form}
      below={<Spec />}
    />
  );
}

export default function RoastPage(props: Props) {
  return (
    <Page>
      <Strip n="RR" name="Rashi Roast · natal chart, roasted" right="IST" className="mb-8 desk:mb-12" />
      <Suspense fallback={<Layout from={null} form={<Skeleton height={640} radius={0} />} />}>
        <Body {...props} />
      </Suspense>
    </Page>
  );
}
