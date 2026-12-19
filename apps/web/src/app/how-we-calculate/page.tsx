import type { Metadata } from "next";
import Link from "next/link";
import { Prose, Sec } from "@/components/home/Prose";

export const metadata: Metadata = {
  title: "How we calculate",
  description: "Drik Ganita planet positions, sidereal Lahiri ayanamsa, whole-sign houses and the classical 36-point Ashtakoota Guna Milan. The maths behind every AstroApocalypse check.",
  alternates: { canonical: "/how-we-calculate" },
};

const KOOTAS: [string, number, string][] = [
  ["Varna", 1, "Your attitude to work and duty, from the group of each Chandra rashi. (The group labels are never shown.)"],
  ["Vashya", 2, "Who pulls whom: whether each Chandra rashi's group naturally draws the other."],
  ["Tara", 3, "Birth-star luck: we count from one birth nakshatra to the other, both ways, in cycles of nine."],
  ["Yoni", 4, "Instincts: each birth nakshatra has an animal, and an old table says which animals get along."],
  ["Graha Maitri", 5, "Do you think alike? Checks if the lords of your two Chandra rashis are friends, neutral or enemies."],
  ["Gana", 6, "Temperament: Deva (gentle), Manushya (practical) or Rakshasa (intense), from each birth nakshatra."],
  ["Bhakoot", 7, "How far apart your two Chandra rashis sit. 2/12, 5/9 and 6/8 apart score zero (Bhakoot dosha)."],
  ["Nadi", 8, "The heaviest koota. Each birth nakshatra has a Nadi (Adi, Madhya or Antya); the same Nadi scores zero (Nadi dosha)."],
];

const TOC = [
  ["ephemeris", "Drik Ganita"], ["lahiri", "Sidereal · Lahiri"], ["houses", "Houses"],
  ["guna-milan", "Guna Milan"], ["beyond", "Dashas, drishti, navamsa"], ["gochar", "Your year ahead: Gochar"], ["birth-time", "No birth time"],
  ["validation", "Validation"], ["ai", "Where AI comes in"],
];

export default function HowWeCalculate() {
  return (
    <Prose kicker="The maths is real" title="How we calculate"
      lede="Every check runs the same maths a professional astrologer's software runs. Then we explain the result in plain English, with a little wit. Here is exactly what happens to your details.">
      <nav aria-label="On this page"><ul className="pz__toc">{TOC.map(([id, l]) => <li key={id}><a href={`#${id}`}>{l}</a></li>)}</ul></nav>

      <Sec id="ephemeris" title="1. Planet positions: Drik Ganita">
        <p>From your birth date, time and city we find the exact moment you were born. Then we work out where Surya, Chandra, Mangal, Budh, Guru, Shukra, Shani, Rahu and Ketu were at that moment. We do it the <b>Drik Ganita</b> way: from the real sky, with the same precise astronomy data that modern panchang software uses. So your Chandra, nakshatra and pada (quarter of the nakshatra) land exactly where a panchang puts them.</p>
        <p>Rahu is the mean lunar node, and Ketu sits exactly opposite it. Both always move backwards (retrograde).</p>
      </Sec>

      <Sec id="lahiri" title="2. Zodiac: sidereal, Lahiri ayanamsa">
        <p>Magazine horoscopes use the tropical zodiac, which follows the seasons. Jyotish uses the <b>sidereal</b> zodiac, which follows the stars. Today the two are about 24° apart. The correction between them is called the ayanamsa. We use <b>Lahiri</b> (Chitrapaksha), the standard used in India.</p>
        <p>That is why your Chandra rashi and nakshatra here match what a pandit&apos;s software prints. It is also why your &ldquo;sign&rdquo; may differ from a magazine&apos;s.</p>
      </Sec>

      <Sec id="houses" title="3. Houses: whole-sign">
        <p>When you know your birth time, we find the rashi rising in the east at your birth: the <b>lagna</b>. That whole rashi is your 1st house, the next rashi is your 2nd house, and so on. This is the classical Vedic method (<b>whole-sign houses</b>), and a small error in the birth time rarely changes it.</p>
      </Sec>

      <Sec id="guna-milan" title="4. The score: 36-point Ashtakoota Guna Milan">
        <p>Guna Milan (also called Ashtakoota) compares two people&apos;s birth nakshatras and Chandra rashis in eight checks, called kootas. Each koota has a fixed top score, and together they add up to <b>36</b>. We score every koota with the classical tables:</p>
        <table className="pz__table">
          <thead><tr><th scope="col">Koota</th><th scope="col">Max</th><th scope="col">What it checks</th></tr></thead>
          <tbody>{KOOTAS.map(([k, m, d]) => <tr key={k}><th scope="row">{k}</th><td className="pz__num">{m}</td><td>{d}</td></tr>)}</tbody>
          <tfoot><tr><th scope="row">Total</th><td className="pz__num">36</td><td>The headline score. Cards also show it out of 100.</td></tr></tfoot>
        </table>
        <p>We also check the classical rules that cancel a dosha. Nadi dosha can be cancelled, for example, when both share a rashi but have different nakshatras. Bhakoot dosha can be cancelled, for example, when the lords of both Chandra rashis are the same graha or friends. We never quietly change the score out of 36: a cancellation is shown as a separate note.</p>
      </Sec>

      <Sec id="beyond" title="5. Beyond the score: dashas, drishti, navamsa">
        <p>The full report reads much more than the 36 points:</p>
        <ul>
          <li><b>Vimshottari dasha</b>: life runs in long chapters, each ruled by one graha, in a 120-year cycle. The first chapter comes from the lord of your birth nakshatra. We use 365.25-day years.</li>
          <li><b>Graha drishti</b> (a graha&apos;s look): every graha looks at the 7th rashi from it. Mangal also looks at the 4th and 8th, Guru at the 5th and 9th, and Shani at the 3rd and 10th.</li>
          <li><b>Navamsa (D9)</b>: a finer chart that splits each rashi into nine parts. It is used for relationships and for vargottama grahas (a graha in the same rashi in both charts, which makes it stronger).</li>
          <li><b>Strength and yogas</b>: whether a graha is strong or weak where it sits, whether it is combust (too close to Surya), and special combinations called yogas (Gajakesari, Budhaditya, the five Mahapurusha yogas, Raja, Dhana, Viparita Raja, Neecha Bhanga and more). Each is checked against its classical rule.</li>
          <li><b>Manglik</b>: Mangal in the 1st, 2nd, 4th, 7th, 8th or 12th house from the lagna (from Chandra when the birth time is unknown). We apply the standard cancellations: Mangal in its own or exaltation rashi, or joined or looked at by Guru. Two Manglik charts cancel each other.</li>
          <li><b>Chart comparison</b>: where each person&apos;s grahas fall in the other person&apos;s houses, and how Shukra, Mangal, Chandra, Surya, Shani and Guru meet across the two charts (same rashi, a look, or a tense 6/8 placement).</li>
        </ul>
      </Sec>

      <Sec id="gochar" title="6. Your year ahead: Gochar from your Chandra">
        <p>The year ahead is read the classical way, by <b>Gochar</b>: where each graha moves, counted from your birth Chandra. Some houses are good for a graha and some are testing (as Phaladeepika lists them). A good move can be blocked by <b>vedha</b>: another graha sitting in its blocking house. Then your own <b>Ashtakavarga</b> (support points from your birth chart) weighs each move: 5 or more points in that rashi gives more, under 4 gives less.</p>
        <p><b>Sade Sati</b> is Shani in the 12th, 1st and 2nd house from your Chandra: about seven and a half years, in three phases. <b>Dhaiya</b> is Shani 4th (Kantaka Shani) or 8th (Ashtama Shani) from your Chandra, about two and a half years each. With a birth time, we also mark the months when Guru and Shani both touch the same house from your lagna (the double transit). Your Mahadasha, Antardasha and, in the paid months, Pratyantardasha are listed for every month.</p>
      </Sec>

      <Sec id="birth-time" title="7. If you don't know the birth time">
        <p>That is fine, and it is the default. We cast the chart for 12 noon. Guna Milan only needs Chandra anyway. Anything that needs the lagna is either skipped or counted from your Chandra rashi instead, and we say so. If Chandra changed nakshatra that day, the result tells you the score may shift, usually by about 2 points.</p>
      </Sec>

      <Sec id="validation" title="8. Checked against reference tools">
        <p>Our engine has automatic tests that compare its results with published charts and trusted tools: <b>OnlineJyotish</b> (Guna Milan, koota by koota), <b>Jagannatha Hora</b> (dasha balances) and <b>Drik Panchang</b> (lagna, dasha dates and yogas). Positions match to the rounding those sources publish. Dasha dates match within a few days, which is the normal gap between methods.</p>
      </Sec>

      <Sec id="ai" title="9. Where AI comes in (and where it doesn't)">
        <p>Our engine does all the maths, the same way every time: the same details always give the same score. An AI model only explains those computed facts in plain English. It never calculates astrology. Every line it writes must point to the facts it is based on, or it is thrown out. It never sees names or birth details. If the AI is not available, you see the computed facts themselves, clearly labelled, never a pre-written paragraph. See <Link href="/privacy#ai">privacy</Link>.</p>
      </Sec>

      <p className="pz__disc">Real astrology maths, written up with AI help. AI can make mistakes, so double-check anything important. <Link href="/">Run the maths on us</Link>.</p>
    </Prose>
  );
}
