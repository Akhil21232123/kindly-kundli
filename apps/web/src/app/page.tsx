/**
 * Home `/` (v4 "Cinematic cosmic", docs/design-v4.md §4): the opening film (solar system → Prithvi → your city's sky
 * tonight) → birth form → rewind to your birth night → Rashi Patra. Below the fold: the swipeable service deck,
 * three proof points, one closing call.
 */
import type { Metadata } from "next";
import Link from "next/link";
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
    points: ["Moon sign, nakshatra, animal and gana", "Your full North Indian kundli", "A sky card made for sharing"], price: "Free", cta: "Rewind my sky", href: null },
  { key: "match", graha: "Shukra", grahaDeva: "शुक्र", deva: "कुंडली मिलान", name: "Kundli milan", line: "Both your Moons on one sky. Proper Guna Milan, roasted.",
    points: ["36-point Ashtakoota score", "Mangal Dosh, Nadi and Bhakoot checked", "Send a link, they add their own details"], price: `Free start · ${rupees(PRICE.match)} opens for both`, cta: "Match", href: "/check" },
  { key: "year", graha: "Shani", grahaDeva: "शनि", deva: "आपका 2027", name: "Your 2027", line: "Month by month, from where Shani, Guru and Rahu sit for your Moon.",
    points: ["Your best and toughest months", "Sade Sati or Dhaiya, if it's yours", "Your dasha periods in the year"], price: `Free preview · ${rupees(PRICE.year)} all year`, cta: "See 2027", href: "/2027" },
  { key: "daily", graha: "Mangal", grahaDeva: "मंगल", deva: "रोज़ का कलेश", name: "Daily Kalesh", line: "Today's planets over your Moon, as one drama meter.",
    points: ["A 20-second read each morning", "Who to avoid, who to vibe with", "A card to send the group chat"], price: "Free, every day", cta: "Today", href: "/daily" },
];

const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;

export default function Home() {
  return (
    <main className="contents">
      <HomeFilm priceLine="Free · no sign-up · 40 seconds" />
      <div className="hb" id="services">
        <div className="hb-wrap">
          <header className="hb-head">
            <Title size="m" as="h2">Four things your sky <em>already knows.</em></Title>
            <p className="hb-sub">Four grahas, four readings. Swipe to turn the sky; every one starts free, with real Drik Ganita maths underneath.</p>
          </header>
        </div>
        <PlanetOrbit services={SERVICES} />
        <div className="hb-wrap">
          <p className="hb-fine">One-time payments. No subscription, no auto-debit. For entertainment only.</p>
          <div className="hb-proof">
            <div className="hb-pt"><Icon d="M20 6v4M20 30v4M6 20h4M30 20h4M10 10l3 3M27 27l3 3M10 30l3-3M27 13l3-3M20 15a5 5 0 1 0 0 10a5 5 0 0 0 0-10z" /><b>Real sky, real maths</b><span>Sidereal, Lahiri ayanamsa, the way a panchang does it. The AI only words what the maths found.</span></div>
            <div className="hb-pt"><Icon d="M12 18v-4a8 8 0 0 1 16 0v4M10 18h20v14H10zM20 24v3" /><b>Sealed until you choose</b><span>No blurred scores, no fake timers. You see the full result only if you unlock it.</span></div>
            <div className="hb-pt"><Icon d="M8 12h24M15 12V8h10v4M11 12l1.5 20h15L29 12M17 17v10M23 17v10" /><b>Gone in 30 days</b><span>Nicknames only. Birth date, time and place are deleted after 30 days.</span></div>
          </div>
          <div className="hb-close">
            <Title size="m" as="h2">Your sky is still up there. <em>Rewind it.</em></Title>
            <OpenFormButton />
            <p className="f-cap"><Link href="/how-we-calculate">How we calculate</Link> · <Link href="/privacy">Privacy</Link> · <Link href="/refunds">Refunds</Link></p>
          </div>
        </div>
      </div>
    </main>
  );
}
