import type { Metadata } from "next";
import Link from "next/link";
import { Fig, Prose, Sec } from "@/components/home/Prose";
import { InView } from "@/components/home/InView";
import { LiveWheel } from "@/components/home/LiveWheel";
import { SAMPLE } from "@/components/home/data";
import { KundliChart } from "@/components/instrument";

export const metadata: Metadata = {
  title: "How we calculate | AstroApocalypse",
  description: "Swiss Ephemeris positions, sidereal Lahiri ayanamsa, whole-sign houses and the classical 36-point Ashtakoota Guna Milan. The maths behind every AstroApocalypse check.",
  alternates: { canonical: "https://astroapocalypse.com/how-we-calculate" },
};

const KOOTAS: [string, number, string][] = [
  ["Varna", 1, "Temperament and ego match, from the Moon sign."],
  ["Vashya", 2, "Who influences whom, from the Moon sign's nature."],
  ["Tara", 3, "Birth-star harmony, counted between the two nakshatras."],
  ["Yoni", 4, "Instinct and physical chemistry, from each nakshatra's animal."],
  ["Graha Maitri", 5, "Friendship between the two Moon-sign lords."],
  ["Gana", 6, "Nature type: deva, manushya or rakshasa."],
  ["Bhakoot", 7, "How the two Moon signs sit relative to each other."],
  ["Nadi", 8, "The heaviest koota, from the nakshatras' nadi."],
];

const TOC = [
  ["ephemeris", "Swiss Ephemeris"], ["lahiri", "Sidereal · Lahiri"], ["houses", "Houses"],
  ["guna-milan", "Guna Milan"], ["beyond", "Dashas, aspects, navamsa"], ["birth-time", "No birth time"],
  ["validation", "Validation"], ["ai", "Where AI comes in"],
];

export default function HowWeCalculate() {
  return (
    <Prose kicker="The maths is real" title="How we calculate"
      lede="Every check runs the same calculations a professional astrologer's software would. Then we translate it into plain language and roast it. Here's exactly what happens to your numbers.">
      <nav aria-label="On this page"><ul className="pz__toc">{TOC.map(([id, l]) => <li key={id}><a href={`#${id}`}>{l}</a></li>)}</ul></nav>

      <Sec id="ephemeris" title="Planet positions: Swiss Ephemeris">
        <p>From the date, time and city of birth we work out the exact moment in universal time, then compute where the Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Rahu and Ketu were, using the <b>Swiss Ephemeris</b>, the astronomical engine behind professional astrology software. Positions are accurate to the arc-second.</p>
        <p>Rahu is the mean lunar node and Ketu sits exactly opposite it. Both are always treated as retrograde.</p>
      </Sec>

      <Sec id="lahiri" title="Zodiac: sidereal, Lahiri ayanamsa">
        <p>Western horoscopes use the tropical zodiac, tied to the seasons. Vedic astrology uses the <b>sidereal</b> zodiac, tied to the stars, which today sits about 24° away. The correction is called the ayanamsa; we use <b>Lahiri</b> (Chitrapaksha), the standard adopted in India.</p>
        <p>That&apos;s why your moon rashi and nakshatra here match what a pandit&apos;s software prints, and why your &ldquo;sign&rdquo; may differ from a magazine&apos;s.</p>
        <Fig n="1" caption="Today's sky on the sidereal zodiac (Lahiri): 12 rashis, 27 nakshatras, 9 grahas at their computed longitudes" className="pz__fig--wheel">
          <LiveWheel />
        </Fig>
      </Sec>

      <Sec id="houses" title="Houses: whole-sign">
        <p>When the birth time is known we compute the rising sign (lagna) and use <b>whole-sign houses</b>: the lagna&apos;s sign is the 1st house, the next sign the 2nd, and so on. It&apos;s the classical Vedic method and it doesn&apos;t wobble with small time errors the way unequal house systems do.</p>
        <Fig n="2" caption="North-Indian rashi chart, whole-sign houses. Sample: 14 Feb 2001, 10:30, Jaipur (lagna Mesha)" className="pz__fig--chart">
          <InView className="pz__chart">
            <KundliChart lagnaSign={SAMPLE.chartA.lagnaSign} planets={[...SAMPLE.chartA.planets]} size={300} title="SAMPLE · RASHI CHART" />
          </InView>
        </Fig>
      </Sec>

      <Sec id="guna-milan" title="The score: 36-point Ashtakoota Guna Milan">
        <p>Guna Milan compares the two Moon nakshatras across eight kootas. Each has a fixed maximum, and together they add up to <b>36</b>. We score every koota with the classical tables:</p>
        <table className="pz__table">
          <thead><tr><th scope="col">Koota</th><th scope="col">Max</th><th scope="col">What it compares</th></tr></thead>
          <tbody>{KOOTAS.map(([k, m, d]) => <tr key={k}><th scope="row">{k}</th><td className="pz__num">{m}</td><td>{d}</td></tr>)}</tbody>
          <tfoot><tr><th scope="row">Total</th><td className="pz__num">36</td><td>The headline score, shown out of 100 on cards.</td></tr></tfoot>
        </table>
        <p>We also check the classical cancellations for Nadi and Bhakoot dosha (for example, same rashi but different nakshatra). The /36 total is never quietly changed: an &ldquo;adjusted reading&rdquo; is reported separately.</p>
      </Sec>

      <Sec id="beyond" title="Beyond the score: dashas, aspects, navamsa">
        <p>The full report reads more than the 36 points:</p>
        <ul>
          <li><b>Vimshottari dasha</b>: the 120-year planetary periods, from the Moon&apos;s nakshatra, with 365.25-day years.</li>
          <li><b>Graha drishti</b>: every planet aspects the 7th sign from it; Mars also the 4th and 8th, Jupiter the 5th and 9th, Saturn the 3rd and 10th.</li>
          <li><b>Navamsa (D9)</b>: the ninth-division chart, used for relationship harmony and vargottama planets.</li>
          <li><b>Dignity, combustion and yogas</b> (Gajakesari, Budhaditya, Mahapurusha and more), and <b>Manglik</b> status counted from lagna, Moon and Venus, with the standard cancellations.</li>
          <li><b>Synastry</b>: where each person&apos;s planets fall in the other&apos;s houses, and the contacts between Venus, Mars, Moon, Sun, Saturn and Jupiter.</li>
        </ul>
      </Sec>

      <Sec id="birth-time" title="If you don't know the birth time">
        <p>That&apos;s fine and it&apos;s the default. The chart is cast for noon, Guna Milan uses the Moon (which is what it needs anyway), and anything that depends on the rising sign is skipped or counted from the Moon sign instead, and labelled that way. If the Moon changed nakshatra that day, the result says the score may shift, usually by about 2 points.</p>
      </Sec>

      <Sec id="validation" title="Checked against reference tools">
        <p>Our engine has an automated test suite that compares its output with published charts and reference tools, including <b>OnlineJyotish</b> (Guna Milan, koota by koota), <b>Jagannatha Hora</b> (dasha balances) and <b>Drik Panchang</b> (lagna, dasha dates and yogas). Positions match to within the rounding those sources publish; dasha dates match to within a few days, which is the normal spread between methods.</p>
      </Sec>

      <Sec id="ai" title="Where AI comes in (and where it doesn't)">
        <p>The maths is done by our engine, deterministically: the same inputs always give the same score. An AI model only rewrites the computed facts into readable, funny copy. It never computes astrology, it can&apos;t add a claim that isn&apos;t in the computed facts, and it never receives names or birth details. See <Link href="/privacy#ai">privacy</Link>.</p>
      </Sec>

      <p className="pz__disc">For entertainment only. Real astrology maths, but not advice on health, money, relationships or marriage. <Link href="/">Run the maths on us</Link>.</p>
    </Prose>
  );
}
