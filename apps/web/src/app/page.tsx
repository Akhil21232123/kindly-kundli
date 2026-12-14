/**
 * Home `/` (v4 "Cinematic cosmic", docs/design-v4.md §4): the opening film (solar system → Prithvi → your city's sky
 * tonight) → birth form → rewind to your birth night → Rashi Patra. Below the fold: how it works, prices, trust.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { HomeFilm } from "@/components/cosmic/HomeFilm";
import { Caption, Title } from "@/components/film";
import { PRICE, rupees } from "@/lib/pricing";

const DESCRIPTION = `Your real birth-night sky, your nakshatra, your 2027 by Gochar and Dasha, and a kundli match that roasts you both. Indian astrology done properly: Drik Ganita maths, Lahiri ayanamsa, 36-point Guna Milan. Free to start; full 2027 ${rupees(PRICE.year)}, full match ${rupees(PRICE.match)}.`;

export const metadata: Metadata = {
  title: { absolute: "AstroApocalypse · your sky, rewound to the night you were born" },
  description: DESCRIPTION,
  alternates: { canonical: "https://astroapocalypse.com/" },
  openGraph: { type: "website", url: "https://astroapocalypse.com/", siteName: "AstroApocalypse", title: "Your sky, rewound to the night you were born.", description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: "Your sky, rewound to the night you were born.", description: DESCRIPTION },
};

export default function Home() {
  const priceLine = `Free · no sign-up · full 2027 ${rupees(PRICE.year)} · full match ${rupees(PRICE.match)}`;
  return (
    <>
      <HomeFilm priceLine={priceLine} />
      <div className="hf-below f-grain">
        <div>
          <Caption>The love calculator with real maths</Caption>
          <Title size="m" as="h2">Indian astrology, done <em>properly.</em> Roasted, lovingly.</Title>
        </div>
        <section className="hf-step">
          <Caption tone="bright">01 · Your sky</Caption>
          <p>We place every graha exactly where it was the minute you were born, over the city you were born in: sidereal, Lahiri ayanamsa, the way a panchang does it. Your Chandra, nakshatra, yoni, gana and running dasha come straight from that maths.</p>
        </section>
        <section className="hf-step">
          <Caption tone="bright">02 · Your 2027</Caption>
          <p>Gochar from your Chandra: where Shani, Guru, Rahu and Ketu sit for you all year, with vedha checked; Sade Sati or Dhaiya if it applies; your Mahadasha and Antardasha periods; best and toughest months. Free preview, all twelve months for {rupees(PRICE.year)}.</p>
        </section>
        <section className="hf-step">
          <Caption tone="bright">03 · Your match</Caption>
          <p>Send someone a link or add their details. Both Chandras on one sky, the 36-point Ashtakoota Guna Milan, Mangal Dosh with cancellations, Nadi and Bhakoot. The score stays sealed until one of you unlocks it: {rupees(PRICE.match)} opens it for both, {rupees(PRICE.bundle)} adds both your 2027s.</p>
        </section>
        <dl className="hf-price">
          <dt>Your sky · Rashi Patra</dt><dd>Free</dd>
          <dt>Your 2027 · preview</dt><dd>Free</dd>
          <dt>Your 2027 · all 12 months</dt><dd>{rupees(PRICE.year)}</dd>
          <dt>Match · full report for both</dt><dd>{rupees(PRICE.match)}</dd>
          <dt>Match + both 2027s</dt><dd>{rupees(PRICE.bundle)}</dd>
        </dl>
        <Caption>One-time payments. No subscription. No auto-debit. For entertainment only.</Caption>
        <p className="f-cap"><Link href="/how-we-calculate">How we calculate</Link> · <Link href="/privacy">Privacy</Link> · <Link href="/refunds">Refunds</Link></p>
      </div>
    </>
  );
}
