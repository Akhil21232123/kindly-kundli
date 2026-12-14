import type { Metadata } from "next";
import Link from "next/link";
import { Prose, Sec } from "@/components/home/Prose";
import { Mail } from "@/components/home/legal";

export const metadata: Metadata = {
  title: "About | AstroApocalypse",
  description: "AstroApocalypse: real Vedic astrology maths, unreal fun. Made in India.",
  alternates: { canonical: "https://astroapocalypse.com/about" },
};

export default function About() {
  return (
    <Prose kicker="About" title="Real astrology logic. Unreal fun." lede="AstroApocalypse checks the compatibility of two (or three) people with real Vedic chart maths, then explains it in plain language with a roast your group chat will screenshot.">
      <Sec title="What we do">
        <p>Planet positions are computed the Drik Ganita way, from the observed sky, in the sidereal zodiac with the Lahiri ayanamsa (the one the Indian Government's Rashtriya Panchang uses), and compatibility is the classical 36-point Guna Milan. We show the working: read <Link href="/how-we-calculate">how we calculate</Link>.</p>
        <p>The free check gives you the signs, a roast each and the first digit of the score. The full report is a one-time payment, with a 24-hour no-forms refund.</p>
      </Sec>
      <Sec title="What we don't do">
        <p>We don&apos;t give advice about health, money, relationships or marriage. We don&apos;t sell personal data, we auto-delete birth details after 30 days, and the AI that writes jokes never sees names or birth details. We don&apos;t do fake timers, fake counters or fake reviews.</p>
      </Sec>
      <Sec title="Who's the planet?">
        <p>That&apos;s Chill Shani: Saturn, wearing its ring as a halo and sipping cutting chai while meteors fall around it. Shani is the planet everyone fears; ours has seen every relationship drama in the cosmos and finds it all very funny.</p>
      </Sec>
      <Sec title="Contact">
        <p>Made in India. Say hi, report a bug or ask for a refund at <Mail />.</p>
      </Sec>
    </Prose>
  );
}
