import type { Metadata } from "next";
import Link from "next/link";
import { Prose, Sec } from "@/components/home/Prose";
import { Mail } from "@/components/home/legal";
import { BUSINESS_ADDRESS, BUSINESS_NAME } from "@/lib/site/business";

export const metadata: Metadata = {
  title: "About",
  description: "AstroApocalypse: real Vedic astrology computed from your exact birth sky, explained in plain English. Made in India.",
  alternates: { canonical: "/about" },
};

export default function About() {
  return (
    <Prose kicker="About" title="Real Indian astrology, in words you can actually read."
      lede="AstroApocalypse computes your chart from the real sky at your birth, then explains it in plain English: who you are by nakshatra, what the year ahead holds, how two kundlis match, and how today looks.">
      <Sec title="What we do">
        <p>Graha positions are computed the Drik Ganita way, from the observed sky, in the sidereal zodiac with the Lahiri ayanamsa (the one India&apos;s Rashtriya Panchang uses). Matching is the classical 36-point Ashtakoota with dosha cancellations; your year is Gochar from your Chandra, weighted by Ashtakavarga, inside your Vimshottari dasha. We show the working: read <Link href="/how-we-calculate">how we calculate</Link>.</p>
        <p>Your sky, the match receipt, the year-ahead preview and the Daily Kalesh are free. Full reports are one-time payments, delivered the moment you pay.</p>
      </Sec>
      <Sec title="What we don't do">
        <p>We don&apos;t give advice about health, money, relationships or marriage. We don&apos;t sell personal data, we auto-delete birth details after 30 days, and the AI that helps with wording never sees names or birth details. We don&apos;t do fake timers, fake counters or fake reviews.</p>
      </Sec>
      <Sec title="Who we are">
        <p>A small team at {BUSINESS_NAME}, {BUSINESS_ADDRESS}. Made in India. Say hi, report a bug or a payment problem at <Mail />.</p>
      </Sec>
    </Prose>
  );
}
