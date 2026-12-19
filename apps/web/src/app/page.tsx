/**
 * Home `/`: the landing page (owner, 16 Dec: "it has to explain the purpose; users must know what to do").
 * Hero over tonight's real sky (HomeFilm: tap → form → rewind to your birth night → Rashi Patra), then: the four
 * readings (planet orbit), how it works (+ a folded sample), prices (from lib/pricing), FAQ and one closing call
 * (owner, 19 Dec: cut the clutter). No fake urgency, reviews or counters; the one number shown is a real DB count above a floor.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { HomeFilm } from "@/components/cosmic/HomeFilm";
import { BtnLink, Title } from "@/components/film";
import { PlanetOrbit, type OrbitService } from "@/components/home/orbit/PlanetOrbit";
import { OpenFormButton } from "@/components/home/OpenFormButton";
import { Sample, SampleSkeleton } from "@/components/home/Sample";
import { Fold, ReadMore } from "@/components/ux/ReadMore";
import { PACK3_MATCHES, PRICE_DEEP_TEXT, PRICE_TEXT } from "@/lib/pricing";
import { skiesComputed } from "@/lib/site/stats";
import { faqLd, JsonLd, textOf } from "@/components/seo/JsonLd";
import { APP_LD } from "@/lib/site/seo";

const DESCRIPTION = `Real Vedic astrology from your exact birth sky, explained in plain English: your nakshatra and kundli (free), Kundli milan with the 36-point Guna Milan, your year ahead by Gochar and Dasha, and a Daily Kalesh. Drik Ganita maths, Lahiri ayanamsa. Free to start; full reports from ${PRICE_TEXT.dailyDay}.`;

export const metadata: Metadata = {
  title: { absolute: "AstroApocalypse · Real Vedic astrology from your birth sky, in plain English" },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: { type: "website", url: "/", siteName: "AstroApocalypse", title: "Real Vedic astrology, read from the sky you were born under.", description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: "Real Vedic astrology, read from the sky you were born under.", description: DESCRIPTION },
};

const SERVICES: OrbitService[] = [
  { key: "id", graha: "Chandra", grahaDeva: "चंद्र", deva: "राशि पत्र", name: "Your sky", short: "Your sky", line: "Your birth chart, read from the real sky over your birth city.",
    points: ["Chandra rashi, nakshatra, yoni and gana", "Your full North Indian kundli and running dasha", "A sky card made for sharing"],
    free: "All of it", paid: null, cta: "Make my kundli", href: null },
  { key: "match", graha: "Shukra", grahaDeva: "शुक्र", deva: "कुंडली मिलान", name: "Kundli milan", short: "Match", line: "Two kundlis checked the classical way: Ashtakoota, 36 points.",
    points: ["Both rashis, nakshatras, animals and temperaments", "Score out of 36 with all 8 kootas marked", "Nadi, Bhakoot and Mangal Dosh, with cancellations"],
    free: "The match receipt and your pair type", paid: `${PRICE_TEXT.match} opens the full match for both of you`, cta: "Match two kundlis", href: "/check" },
  { key: "year", graha: "Shani", grahaDeva: "शनि", deva: "आपका आने वाला साल", name: "Your year ahead", short: "Year ahead", line: "Your year from Gochar and Dasha: what's possible, and when.",
    points: ["Career, money, love, study, travel and four more areas", "Your best and toughest months, and why", "Sade Sati or Dhaiya, if it's yours"],
    free: "Your year's theme, best and toughest month, two life areas", paid: `${PRICE_TEXT.year} opens all nine areas and all twelve months`, cta: "See my year ahead", href: "/forecast" },
  { key: "daily", graha: "Mangal", grahaDeva: "मंगल", deva: "रोज़ का कलेश", name: "Daily Kalesh", short: "Daily", line: "Today's panchang and grahas over your Chandra, in one read.",
    points: ["Today's mood meter for your rashi", "Good and bad hours for your city", "Who to avoid, who to seek today"],
    free: "Every day", paid: `${PRICE_TEXT.dailyDay} for a full day report, ${PRICE_TEXT.dailyPass} for 30 days`, cta: "See today", href: "/daily" },
];

const STEPS = [
  { t: "Add your birth details", d: "Name, date, city and time. No sign-up to try." },
  { t: "We compute your real sky", d: "Every graha's position at your birth minute, the way Indian panchangs do it." },
  { t: "Read it in plain English", d: "Short answers first. Tap “Read more” when you want the detail." },
];

/** Every row opens its own flow (owner 16 Dec: "clicking Full match should take you there"); null = the birth form up top. */
type Price = { name: string; what: string; price: string; href: string | null };
const PRICES: Price[] = [
  { name: "Your sky", what: "Kundli, nakshatra and running dasha", price: "Free", href: null },
  { name: "Full match", what: "36-point Guna Milan, doshas, next 12 months. Opens for both", price: PRICE_TEXT.match, href: "/check" },
  { name: "Your year ahead", what: "All nine life areas and all twelve months", price: PRICE_TEXT.year, href: "/forecast" },
  { name: "Daily Kalesh, full day", what: "Hour by hour, do's and don'ts", price: PRICE_TEXT.dailyDay, href: "/daily" },
  { name: "Ask one question", what: "Your question, answered from your chart", price: PRICE_DEEP_TEXT.ask, href: "/ask" },
  { name: "Big Decisions report", what: "Career, studies, marriage timing, money, the next 24 months", price: PRICE_DEEP_TEXT.decide, href: "/decide" },
];
const MORE_PRICES: Price[] = [
  { name: "Numerology", what: "Mulank, Bhagyank, name number", price: "Free", href: "/numerology" },
  { name: "Kundli milan receipt", what: "Both charts side by side", price: "Free", href: "/check" },
  { name: "Match + both people's year ahead", what: `${PRICE_TEXT.bundleSeparate} if bought separately`, price: PRICE_TEXT.bundle, href: "/check" },
  { name: "Daily Kalesh, 30 days", what: `${PRICE_TEXT.dailyPassSeparate} day by day`, price: PRICE_TEXT.dailyPass, href: "/daily" },
  { name: "Year ahead + 30-day Daily pass", what: `${PRICE_TEXT.yearDailySeparate} if bought separately`, price: PRICE_TEXT.yearDaily, href: "/forecast" },
  { name: "3-match pack", what: "After your first purchase", price: PRICE_TEXT.pack3, href: "/check" },
  { name: "Gift a year ahead", what: "Their year ahead, opened in full", price: PRICE_TEXT.year, href: "/gift" },
];
function PriceRows({ items }: { items: Price[] }) {
  return (
    <ul className="hb-prices">
      {items.map((p) => {
        const row = <>
          <h3 className="hb-pn">{p.name}</h3>
          <b className="hb-pp">{p.price}</b>
          <span className="hb-go" aria-hidden="true">→</span>
          <span className="hb-pw">{p.what}</span>
        </>;
        return (
          <li key={p.name} data-free={p.price === "Free" || undefined}>
            {p.href ? <Link href={p.href} className="hb-prow">{row}</Link> : <OpenFormButton className="hb-prow">{row}</OpenFormButton>}
          </li>
        );
      })}
    </ul>
  );
}

const FAQ: { q: string; a: React.ReactNode }[] = [
  { q: "Do I need my birth time?", a: <>No. Without it we use noon. Your Chandra rashi and nakshatra are usually the same either way (if they could change that day, we tell you). The lagna and houses need the real time, so add it if you know it.</> },
  { q: "Is this real astrology or random lines?", a: <>Real. Every position is computed from astronomy for your birth minute and place, and every reading follows classical rules: Ashtakoota for matching, Vimshottari for dasha periods, Gochar and Ashtakavarga for the year. The same details always give the same chart. An AI helps turn the computed facts into plain English, but it never makes up the astrology. See <Link href="/how-we-calculate">how we calculate</Link>.</> },
  { q: "How accurate is it?", a: <>The maths is as exact as a printed panchang. What it means for your life is interpretation, so treat it as guidance, not as advice about health, money, marriage or any decision.</> },
  { q: "What do I pay for?", a: <>Your sky, the match receipt, the year-ahead preview and the Daily meter are free. You pay once only for a full report you choose. No subscription and no auto-debit. Sign up with Google first, so what you buy opens on any phone. After your first purchase you can get {PACK3_MATCHES} matches for {PRICE_TEXT.pack3}.</> },
  { q: "Can I get a refund?", a: <>No. Every report is digital and opens the moment you pay, so there are no refunds or cancellations once it is unlocked. That is why the previews are free: see what you get first. If you were charged and the report didn&apos;t unlock, or you were charged twice, email us and we unlock it or return the extra charge. <Link href="/refunds">Cancellation and refund policy</Link>.</> },
  { q: "Is my data safe?", a: <>Birth details are deleted automatically after 30 days, and share cards show your first name only. The AI never sees names or birth details, only computed chart facts. We never sell your data. <Link href="/privacy">Privacy policy</Link>.</> },
  { q: "Why is my rashi different from my Western sign?", a: <>Indian astrology uses the sidereal zodiac (the stars as they are now), which sits about 24° behind the Western one, and it reads your Chandra rashi first, not your Surya (sun) sign. So your rashi here is often one sign earlier than the sign you know.</> },
];

/** The big, plain "start here" tiles (owner, 19 Dec: parents couldn't find their way around). */
type Tile = { deva: string; title: string; line: string; price: string; href: string | null };
const START: Tile[] = [
  { deva: "कुंडली", title: "Make my kundli", line: "Your birth chart and nakshatra", price: "Free", href: null },
  { deva: "मिलान", title: "Match two kundlis", line: "Guna Milan for two people", price: "Free to start", href: "/check" },
  { deva: "साल", title: "My year ahead", line: "Month by month, from your chart", price: "Free preview", href: "/forecast" },
  { deva: "आज", title: "How is my day today?", line: "Good and bad hours, who to avoid", price: "Free", href: "/daily" },
  { deva: "सवाल", title: "Ask one question", line: "Job, marriage, study or money", price: PRICE_DEEP_TEXT.ask, href: "/ask" },
  { deva: "अंक", title: "Numerology", line: "Your lucky numbers and name number", price: "Free", href: "/numerology" },
];
function TileBody({ x }: { x: Tile }) {
  return <>
    <span className="hb-tile-d" lang="hi" aria-hidden="true">{x.deva}</span>
    <span className="hb-tile-t">{x.title}</span>
    <span className="hb-tile-l">{x.line}</span>
    <span className="hb-tile-p">{x.price}<span aria-hidden="true"> →</span></span>
  </>;
}

async function SkyCount() {
  const n = await skiesComputed();
  if (!n) return null;
  return <p className="hb-count">{n.toLocaleString("en-IN")}+ birth skies computed so far.</p>;
}

export default function Home() {
  return (
    <main className="contents">
      <HomeFilm />
      <div className="hb">
        <section id="start" className="hb-sec hb-wrap" aria-labelledby="start-t">
          <header className="hb-head">
            <Title size="m" as="h2"><span id="start-t">What would you like to do?</span></Title>
          </header>
          <ul className="hb-start">
            {START.map((x) => (
              <li key={x.title}>
                {x.href ? <Link href={x.href} className="hb-tile"><TileBody x={x} /></Link> : <OpenFormButton className="hb-tile"><TileBody x={x} /></OpenFormButton>}
              </li>
            ))}
          </ul>
        </section>

        <section id="what" className="hb-sec" aria-labelledby="what-t">
          <div className="hb-wrap">
            <header className="hb-head">
              <p className="hb-deva" lang="hi">क्या मिलेगा</p>
              <Title size="m" as="h2"><span id="what-t">Four readings from one birth chart</span></Title>
              <p className="hb-sub">Every one starts free. Pay once, only for the full report you want.</p>
            </header>
          </div>
          <PlanetOrbit services={SERVICES} />
        </section>

        <section id="how" className="hb-sec hb-wrap" aria-labelledby="how-t">
          <header className="hb-head">
            <p className="hb-deva" lang="hi">कैसे काम करता है</p>
            <Title size="m" as="h2"><span id="how-t">How it works</span></Title>
          </header>
          <ol className="hb-steps">
            {STEPS.map((s, i) => (
              <li key={s.t}><span className="hb-step-n" aria-hidden="true">{i + 1}</span><h3>{s.t}</h3><p>{s.d}</p></li>
            ))}
          </ol>
          <Suspense fallback={null}><SkyCount /></Suspense>
          <Fold title="See a sample reading" hint="made-up birth"><Suspense fallback={<SampleSkeleton />}><Sample /></Suspense></Fold>
        </section>

        <section id="prices" className="hb-sec hb-wrap" aria-labelledby="prices-t">
          <header className="hb-head">
            <p className="hb-deva" lang="hi">मूल्य</p>
            <Title size="m" as="h2"><span id="prices-t">What&apos;s free, and what you pay for</span></Title>

          </header>
          <PriceRows items={PRICES} />
          <ReadMore label="All prices and packs" less="Fewer prices"><PriceRows items={MORE_PRICES} /></ReadMore>
          <ul className="hb-assure">
            <li>One-time payments by UPI or card. No subscription.</li>
            <li>Every report starts free, so you see it before you pay. <Link href="/refunds">Refund policy</Link></li>
          </ul>
        </section>

        <section id="faq" className="hb-sec hb-wrap" aria-labelledby="faq-t">
          <header className="hb-head">
            <p className="hb-deva" lang="hi">सवाल-जवाब</p>
            <Title size="m" as="h2"><span id="faq-t">Questions</span></Title>
          </header>
          <div className="hb-faq">
            {FAQ.map((f) => (
              <details key={f.q}><summary>{f.q}</summary><div className="hb-faq-a">{f.a}</div></details>
            ))}
          </div>
          <JsonLd data={faqLd(FAQ.map((f) => ({ q: f.q, a: textOf(f.a) })))} />
          <JsonLd data={APP_LD} />
        </section>

        <div className="hb-wrap">
          <div className="hb-close">
            <Title size="m" as="h2">Your sky is still up there. <em>Read it.</em></Title>
            <OpenFormButton />
            <BtnLink href="/check" variant="text">Or match two kundlis</BtnLink>
          </div>
        </div>
      </div>
    </main>
  );
}
