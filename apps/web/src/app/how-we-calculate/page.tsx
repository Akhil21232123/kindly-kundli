import type { Metadata } from "next";
import Link from "next/link";
import { Prose, Sec } from "@/components/home/Prose";

export const metadata: Metadata = {
  title: "How we calculate",
  description: "Drik Ganita planet positions, sidereal Lahiri ayanamsa, whole-sign houses and the classical 36-point Ashtakoota Guna Milan. The maths behind every AstroApocalypse check.",
  alternates: { canonical: "/how-we-calculate" },
};

const KOOTAS: [string, number, string][] = [
  ["Varna", 1, "Work and duty disposition, from the group of each Chandra rashi (the group labels are never shown)."],
  ["Vashya", 2, "Mutual pull: whether each Chandra rashi's group naturally draws the other."],
  ["Tara", 3, "Birth-star harmony: counted from one birth nakshatra to the other, both ways, in cycles of nine taras."],
  ["Yoni", 4, "Instinct and intimacy, from the animal of each birth nakshatra and the classical friend-enemy table."],
  ["Graha Maitri", 5, "Mental wavelength: whether the lords of the two Chandra rashis are friends, neutral or enemies."],
  ["Gana", 6, "Temperament: Deva (gentle), Manushya (practical) or Rakshasa (intense), from each birth nakshatra."],
  ["Bhakoot", 7, "How far apart the two Chandra rashis sit; 2/12, 5/9 and 6/8 apart score zero (Bhakoot dosha)."],
  ["Nadi", 8, "The heaviest koota: each birth nakshatra's Nadi (Adi, Madhya or Antya); the same Nadi scores zero (Nadi dosha)."],
];

const TOC = [
  ["ephemeris", "Drik Ganita"], ["lahiri", "Sidereal · Lahiri"], ["houses", "Houses"],
  ["guna-milan", "Guna Milan"], ["beyond", "Dashas, drishti, navamsa"], ["gochar", "Your 2027: Gochar"], ["birth-time", "No birth time"],
  ["validation", "Validation"], ["ai", "Where AI comes in"],
];

export default function HowWeCalculate() {
  return (
    <Prose kicker="The maths is real" title="How we calculate"
      lede="Every check runs the same calculations a professional astrologer's software would. Then we explain it in plain English, with a little wit. Here's exactly what happens to your numbers.">
      <nav aria-label="On this page"><ul className="pz__toc">{TOC.map(([id, l]) => <li key={id}><a href={`#${id}`}>{l}</a></li>)}</ul></nav>

      <Sec id="ephemeris" title="1. Planet positions: Drik Ganita">
        <p>From the date, time and city of birth we work out the exact moment in universal time, then compute where Surya, Chandra, Mangal, Budh, Guru, Shukra, Shani, Rahu and Ketu were, the <b>Drik Ganita</b> way: from the real, observed sky, with the same high-precision astronomical data that modern panchang software uses. Positions are accurate to the arc-second, so your Chandra, nakshatra and pada are exactly where a panchang puts them.</p>
        <p>Rahu is the mean lunar node and Ketu sits exactly opposite it. Both are always treated as retrograde.</p>
      </Sec>

      <Sec id="lahiri" title="2. Zodiac: sidereal, Lahiri ayanamsa">
        <p>Magazine horoscopes use the tropical zodiac, tied to the seasons. Jyotish uses the <b>sidereal</b> zodiac, tied to the stars, which today sits about 24° away. The correction is called the ayanamsa; we use <b>Lahiri</b> (Chitrapaksha), the standard adopted in India.</p>
        <p>That&apos;s why your Chandra rashi and nakshatra here match what a pandit&apos;s software prints, and why your &ldquo;sign&rdquo; may differ from a magazine&apos;s.</p>
      </Sec>

      <Sec id="houses" title="3. Houses: whole-sign">
        <p>When the birth time is known we compute the rising sign (lagna) and use <b>whole-sign houses</b>: the lagna&apos;s sign is the 1st house, the next sign the 2nd, and so on. It&apos;s the classical Vedic method and it doesn&apos;t wobble with small time errors the way unequal house systems do.</p>
      </Sec>

      <Sec id="guna-milan" title="4. The score: 36-point Ashtakoota Guna Milan">
        <p>Guna Milan (Ashtakoota) compares the two birth nakshatras and Chandra rashis across eight kootas. Each has a fixed maximum, and together they add up to <b>36</b>. We score every koota with the classical tables:</p>
        <table className="pz__table">
          <thead><tr><th scope="col">Koota</th><th scope="col">Max</th><th scope="col">What it compares</th></tr></thead>
          <tbody>{KOOTAS.map(([k, m, d]) => <tr key={k}><th scope="row">{k}</th><td className="pz__num">{m}</td><td>{d}</td></tr>)}</tbody>
          <tfoot><tr><th scope="row">Total</th><td className="pz__num">36</td><td>The headline score, shown out of 100 on cards.</td></tr></tfoot>
        </table>
        <p>We also check the classical cancellations for Nadi dosha (for example, same rashi but different nakshatras) and Bhakoot dosha (for example, the two Chandra rashi lords are the same graha or mutual friends). The /36 total is never quietly changed: an &ldquo;adjusted reading&rdquo; is reported separately.</p>
      </Sec>

      <Sec id="beyond" title="5. Beyond the score: dashas, drishti, navamsa">
        <p>The full report reads more than the 36 points:</p>
        <ul>
          <li><b>Vimshottari dasha</b>: the 120-year cycle of graha periods, starting from your birth nakshatra&apos;s lord, with 365.25-day years.</li>
          <li><b>Graha drishti</b>: every graha aspects the 7th sign from it; Mangal also the 4th and 8th, Guru the 5th and 9th, Shani the 3rd and 10th.</li>
          <li><b>Navamsa (D9)</b>: the ninth-division chart, used for relationship harmony and vargottama grahas (same rashi in D1 and D9).</li>
          <li><b>Dignity, combustion and yogas</b> (Gajakesari, Budhaditya, the five Mahapurusha yogas, Raja, Dhana, Viparita Raja, Neecha Bhanga and more), each checked against its classical rule.</li>
          <li><b>Manglik</b>: Mangal in the 1st, 2nd, 4th, 7th, 8th or 12th house from the lagna (from Chandra when the birth time is unknown), with the standard cancellations: Mangal in its own or exaltation sign, or joined or aspected by Guru. Two Manglik charts cancel each other.</li>
          <li><b>Chart comparison</b>: where each person&apos;s grahas fall in the other&apos;s houses (counted from their lagna), and the yuti (same rashi), drishti and 6/8 placements between Shukra, Mangal, Chandra, Surya, Shani and Guru.</li>
        </ul>
      </Sec>

      <Sec id="gochar" title="6. Your 2027: Gochar from your Chandra">
        <p>The year ahead is read the classical way: by <b>Gochar</b>, where each graha&apos;s transit is counted from your birth Chandra. Each house is either a good one for that graha or a testing one (Phaladeepika), and a good transit can be blocked by <b>vedha</b>, another graha sitting in its obstruction house. Your own <b>Ashtakavarga</b> then weighs each transit: a sign where that graha has 5 or more bindus in your chart gives more, under 4 gives less.</p>
        <p><b>Sade Sati</b> is Shani in the 12th, 1st and 2nd from your Chandra (about seven and a half years, in three phases). <b>Dhaiya</b> is Shani 4th (Kantaka Shani) or 8th (Ashtama Shani) from your Chandra, about two and a half years each. With a birth time we also mark Guru and Shani&apos;s double transit from the lagna. Your Vimshottari Mahadasha, Antardasha and (in the paid months) Pratyantardasha are listed for every month.</p>
      </Sec>

      <Sec id="birth-time" title="7. If you don't know the birth time">
        <p>That&apos;s fine and it&apos;s the default. The chart is cast for noon, Guna Milan uses Chandra (which is what it needs anyway), and anything that depends on the lagna is skipped or counted from your Chandra rashi instead, and labelled that way. If Chandra changed nakshatra that day, the result says the score may shift, usually by about 2 points.</p>
      </Sec>

      <Sec id="validation" title="8. Checked against reference tools">
        <p>Our engine has an automated test suite that compares its output with published charts and reference tools, including <b>OnlineJyotish</b> (Guna Milan, koota by koota), <b>Jagannatha Hora</b> (dasha balances) and <b>Drik Panchang</b> (lagna, dasha dates and yogas). Positions match to within the rounding those sources publish; dasha dates match to within a few days, which is the normal spread between methods.</p>
      </Sec>

      <Sec id="ai" title="9. Where AI comes in (and where it doesn't)">
        <p>The maths is done by our engine, deterministically: the same inputs always give the same score. An AI model only explains the computed facts in plain English. It never computes astrology, every line it writes must cite the computed facts it rests on (or it is rejected), and it never receives names or birth details. If the AI is unavailable, you see the computed facts themselves, labelled, instead of a pre-written paragraph. See <Link href="/privacy#ai">privacy</Link>.</p>
      </Sec>

      <p className="pz__disc">For entertainment only. Real astrology maths, but not advice on health, money, relationships or marriage. <Link href="/">Run the maths on us</Link>.</p>
    </Prose>
  );
}
