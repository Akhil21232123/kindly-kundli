/**
 * Home `/` (v4 "Cinematic cosmic", docs/design-v4.md §4): the opening film (solar system → Prithvi → your city's sky
 * tonight) → birth form → rewind to your birth night → Rashi Patra. Below the fold: the planet orbit of the four
 * readings and one closing call (owner, 15 Dec: less clutter, no location, no AI talk).
 */
import type { Metadata } from "next";
import { HomeFilm } from "@/components/cosmic/HomeFilm";
import { Title } from "@/components/film";
import { PlanetOrbit, type OrbitService } from "@/components/home/orbit/PlanetOrbit";
import { OpenFormButton } from "@/components/home/OpenFormButton";
import { PRICE, rupees } from "@/lib/pricing";

const DESCRIPTION = `Your real birth-night sky, your nakshatra, your 2027 by Gochar and Dasha, and a kundli match that roasts you both. Indian astrology done properly: Drik Ganita maths, Lahiri ayanamsa, 36-point Guna Milan. Free to start; full 2027 ${rupees(PRICE.year)}, full match ${rupees(PRICE.match)}.`;

export const metadata: Metadata = {
  title: { absolute: "AstroApocalypse · your sky, rewound to the night you were born" },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: { type: "website", url: "/", siteName: "AstroApocalypse", title: "Your sky, rewound to the night you were born.", description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: "Your sky, rewound to the night you were born.", description: DESCRIPTION },
};

const SERVICES: OrbitService[] = [
  { key: "id", graha: "Chandra", grahaDeva: "चंद्र", deva: "आपका नक्षत्र", name: "Your sky", line: "The real sky over your birth city, the minute you were born.",
    points: ["Chandra rashi, nakshatra, yoni and gana", "Your full North Indian kundli", "A sky card made for sharing"], price: "Free", cta: "Rewind my sky", href: null },
  { key: "match", graha: "Shukra", grahaDeva: "शुक्र", deva: "कुंडली मिलान", name: "Kundli milan", line: "Both your Chandras on one sky. Proper Guna Milan, roasted.",
    points: ["36-point Ashtakoota score", "Mangal Dosh, Nadi and Bhakoot checked", "Send a link, they add their own details"], price: `Free start · ${rupees(PRICE.match)} opens for both`, cta: "Match", href: "/check" },
  { key: "year", graha: "Shani", grahaDeva: "शनि", deva: "आपका 2027", name: "Your 2027", line: "Month by month, from where Shani, Guru and Rahu sit for your Chandra.",
    points: ["Your best and toughest months", "Sade Sati or Dhaiya, if it's yours", "Your dasha periods in the year"], price: `Free preview · ${rupees(PRICE.year)} all year`, cta: "See 2027", href: "/2027" },
  { key: "daily", graha: "Mangal", grahaDeva: "मंगल", deva: "रोज़ का कलेश", name: "Daily Kalesh", line: "Today's grahas over your Chandra, as one drama meter.",
    points: ["A 20-second read each morning", "Who to avoid, who to vibe with", "A card to send the group chat"], price: "Free, every day", cta: "Today", href: "/daily" },
];

export default function Home() {
  return (
    <main className="contents">
      <HomeFilm priceLine="Free to start · about 40 seconds" />
      <div className="hb" id="services">
        <div className="hb-wrap">
          <header className="hb-head">
            <Title size="m" as="h2">Four things your sky <em>already knows.</em></Title>
            <p className="hb-sub">Swipe to turn the sky. Every one starts free.</p>
          </header>
        </div>
        <PlanetOrbit services={SERVICES} />
        <div className="hb-wrap">
          <div className="hb-close">
            <Title size="m" as="h2">Your sky is still up there. <em>Rewind it.</em></Title>
            <OpenFormButton />
            <p className="hb-fine">One-time payments, no subscription · Birth details deleted after 30 days · For entertainment only</p>
          </div>
        </div>
      </div>
    </main>
  );
}
