import type { Metadata } from "next";
import Link from "next/link";
import { Prose, Sec } from "@/components/home/Prose";
import { RASHI_LIST } from "@/lib/guide/data";

export const metadata: Metadata = {
  title: "The 12 rashis of Vedic astrology: lord, element and nakshatras",
  description: "All 12 rashis (sidereal signs), Mesha to Meena: the lord, element, nature and nakshatras of each, and how they differ from Western sun signs.",
  alternates: { canonical: "/rashi" },
};

export default function RashiIndex() {
  return (
    <Prose kicker="Guide" title="The 12 rashis" lede="In India, your rashi usually means your Chandra rashi: the sign the Moon was in when you were born.">
      <Sec id="all" title="All rashis">
        <ol className="gd-grid">
          {RASHI_LIST.map((r) => (
            <li key={r.slug}><Link href={`/rashi/${r.slug}`}><b>{r.name}</b><span>{r.deva} · {r.en} · lord {r.lord}</span></Link></li>
          ))}
        </ol>
      </Sec>
      <Sec id="yours" title="Find yours">
        <p><Link href="/?start=1">Make your kundli</Link>: your Chandra rashi, nakshatra and lagna, free.</p>
      </Sec>
    </Prose>
  );
}
