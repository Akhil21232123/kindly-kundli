import type { Metadata } from "next";
import Link from "next/link";
import { Prose, Sec } from "@/components/home/Prose";
import { NAKSHATRAS } from "@/lib/guide/data";

export const metadata: Metadata = {
  title: "The 27 nakshatras: deity, ruling graha, gana and yoni of each",
  description: "All 27 nakshatras of Vedic astrology, from Ashwini to Revati: the degrees, deity, symbol, ruling graha, gana, yoni and nadi of each, and the four padas.",
  alternates: { canonical: "/nakshatra" },
};

export default function NakshatraIndex() {
  return (
    <Prose kicker="Guide" title="The 27 nakshatras"
      lede="The sky is split into 27 nakshatras of 13°20′ each. Your birth nakshatra is the one Chandra stood in when you were born.">
      <Sec id="all" title="All nakshatras">
        <ol className="gd-grid">
          {NAKSHATRAS.map((n) => (
            <li key={n.slug}><Link href={`/nakshatra/${n.slug}`}><b>{n.name}</b><span>{n.deva} · {n.lord} · {n.rashis.join(" / ")}</span></Link></li>
          ))}
        </ol>
      </Sec>
      <Sec id="yours" title="Find yours">
        <p><Link href="/?start=1">Make your kundli</Link>: your nakshatra, rashi and the rest, free.</p>
      </Sec>
    </Prose>
  );
}
