/**
 * Home `/`: the landing page (owner, 16 Dec: "it has to explain the purpose; users must know what to do").
 * Hero over tonight's real sky (HomeFilm: tap → form → rewind to your birth night → Rashi Patra), then: the four
 * readings (planet orbit), how it works, a real engine-computed sample, prices (from lib/pricing), why trust it, FAQ,
 * and one closing call. No fake urgency, reviews or counters; the one number shown is a real DB count above a floor.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { HomeFilm } from "@/components/cosmic/HomeFilm";
import { BtnLink, Title } from "@/components/film";
import { PlanetOrbit, type OrbitService } from "@/components/home/orbit/PlanetOrbit";
import { OpenFormButton } from "@/components/home/OpenFormButton";
import { Sample, SampleSkeleton } from "@/components/home/Sample";
import { PACK3_MATCHES, PRICE_DEEP_TEXT, PRICE_TEXT } from "@/lib/pricing";
import { skiesComputed } from "@/lib/site/stats";

const DESCRIPTION = `Real Vedic astrology from your exact birth sky, explained in plain English: your nakshatra and kundli (free), Kundli milan with the 36-point Guna Milan, your 2027 by Gochar and Dasha, and a Daily Kalesh. Drik Ganita maths, Lahiri ayanamsa. Free to start; full reports from ${PRICE_TEXT.dailyDay}.`;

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
    free: "All of it", paid: null, cta: "Rewind my sky", href: null },
  { key: "match", graha: "Shukra", grahaDeva: "शुक्र", deva: "कुंडली मिलान", name: "Kundli milan", short: "Match", line: "Two kundlis checked the classical way: Ashtakoota, 36 points.",
    points: ["Both rashis, nakshatras, animals and temperaments", "Score out of 36 with all 8 kootas marked", "Nadi, Bhakoot and Mangal Dosh, with cancellations"],
    free: "The match receipt and your pair type", paid: `${PRICE_TEXT.match} opens the full match for both of you`, cta: "Match two kundlis", href: "/check" },
  { key: "year", graha: "Shani", grahaDeva: "शनि", deva: "आपका 2027", name: "Your 2027", short: "2027", line: "Your year from Gochar and Dasha: what's possible, and when.",
    points: ["Career, money, love, study, travel and four more areas", "Your best and toughest months, and why", "Sade Sati or Dhaiya, if it's yours"],
    free: "Your year's theme, best and toughest month, two life areas", paid: `${PRICE_TEXT.year} opens all nine areas and all twelve months`, cta: "See my 2027", href: "/2027" },
  { key: "daily", graha: "Mangal", grahaDeva: "मंगल", deva: "रोज़ का कलेश", name: "Daily Kalesh", short: "Daily", line: "Today's panchang and grahas over your Chandra, in one read.",
    points: ["Today's mood meter for your rashi", "Good and bad hours for your city", "Who to avoid, who to seek today"],
    free: "Every day", paid: `${PRICE_TEXT.dailyDay} for a full day report, ${PRICE_TEXT.dailyPass} for 30 days`, cta: "See today", href: "/daily" },
];

const STEPS = [
  { t: "Tell us when and where you were born", d: "Your birth date and city, and the time if you know it. A nickname is enough; no real name, no phone number." },
  { t: "We compute the real sky", d: "Our engine works out where Surya, Chandra and every other graha stood at that minute, the way Indian panchangs do: Drik Ganita astronomy, sidereal zodiac, Lahiri ayanamsa." },
  { t: "You read it in plain English", d: "Your nakshatra, kundli, year or match, explained simply with the Jyotish terms named. Every line comes from the computed chart; nothing is random." },
];

const PRICES: { name: string; what: string; price: string; note?: string }[] = [
  { name: "Your sky", what: "Rashi Patra, full kundli, running dasha", price: "Free" },
  { name: "Kundli milan receipt", what: "Both charts side by side and your pair type", price: "Free" },
  { name: "Full match", what: "Score out of 36, all 8 kootas, doshas, red flags, next 12 months. Opens for both people", price: PRICE_TEXT.match, note: `Can be split ${PRICE_TEXT.split[0]} + ${PRICE_TEXT.split[1]}` },
  { name: "Your 2027, full year", what: "All nine life areas, travel windows, all twelve months with good days", price: PRICE_TEXT.year, note: "The preview is free" },
  { name: "Match + both people's 2027", what: "The full match, plus each person's full 2027", price: PRICE_TEXT.bundle, note: `${PRICE_TEXT.bundleSeparate} if bought separately` },
  { name: "Daily Kalesh, full day", what: "Ten sections: hour by hour, do's and don'ts, people, work, love, remedy", price: PRICE_TEXT.dailyDay, note: `Or ${PRICE_TEXT.dailyPass} for 30 days (${PRICE_TEXT.dailyPassSeparate} day by day)` },
  { name: "Your 2027 + 30-day Daily pass", what: "Your full 2027, plus your full Daily Kalesh report every day for 30 days", price: PRICE_TEXT.yearDaily, note: `${PRICE_TEXT.yearDailySeparate} if bought separately` },
  { name: "3-match pack", what: "Three full-match credits, offered after your first purchase", price: PRICE_TEXT.pack3, note: `${PRICE_TEXT.pack3Separate} as three single matches` },
  { name: "Gift a 2027", what: "Their next 2027 opens in full", price: PRICE_TEXT.year },
  { name: "Ask one question", what: "One area, your own question, answered for the next 12 months: short answer, why, best months, what to do", price: PRICE_DEEP_TEXT.ask, note: "Strength and one line free" },
  { name: "Big Decisions report", what: "Career and job vs business, studies, marriage timing, money habits, where to live, best months, remedies. Next 24 months", price: PRICE_DEEP_TEXT.decide, note: "What's inside is free to see" },
];

const FAQ: { q: string; a: React.ReactNode }[] = [
  { q: "Do I need my birth time?", a: <>No. Without it we use noon. Your Chandra rashi and nakshatra are usually the same either way (if they could change that day, we tell you). The lagna and houses need the real time, so add it if you know it.</> },
  { q: "Is this real astrology or random lines?", a: <>Real. Every position is computed from astronomy for your birth minute and place, and every reading follows classical rules: Ashtakoota for matching, Vimshottari for dasha periods, Gochar and Ashtakavarga for the year. The same details always give the same chart. An AI helps turn the computed facts into plain English, but it never makes up the astrology. See <Link href="/how-we-calculate">how we calculate</Link>.</> },
  { q: "How accurate is it?", a: <>The maths is as exact as a printed panchang. What it means for your life is interpretation, so treat it as guidance and entertainment, not as advice about health, money, marriage or any decision.</> },
  { q: "What do I pay for?", a: <>Your sky, the match receipt, the 2027 preview and the Daily meter are free. You pay once only for a full report you choose. No subscription and no auto-debit. Sign up with Google first, so what you buy opens on any phone. After your first purchase you can get {PACK3_MATCHES} matches for {PRICE_TEXT.pack3}.</> },
  { q: "Can I get a refund?", a: <>Yes. Email us within 24 hours of buying for a full refund, no forms and no questions. It reaches your UPI or card in 5 to 7 working days. <Link href="/refunds">Refund policy</Link>.</> },
  { q: "Is my data safe?", a: <>Use a nickname. Birth details are deleted automatically after 30 days. The AI never sees names or birth details, only computed chart facts. We never sell your data. <Link href="/privacy">Privacy policy</Link>.</> },
  { q: "Why is my rashi different from my Western sign?", a: <>Indian astrology uses the sidereal zodiac (the stars as they are now), which sits about 24° behind the Western one, and it reads your Chandra (Moon) rashi first, not your Sun sign. So your rashi here is often one sign earlier than the sign you know.</> },
];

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

        <section id="decide" className="hb-sec hb-wrap" aria-labelledby="decide-t">
          <header className="hb-head">
            <p className="hb-deva" lang="hi">बड़े फ़ैसले</p>
            <Title size="m" as="h2"><span id="decide-t">Facing a big decision?</span></Title>
            <p className="hb-sub">Job or business, study abroad, the right time for marriage talks: ask your chart directly.</p>
          </header>
          <ul className="hb-deep">
            <li>
              <h3>Ask one question</h3>
              <p>Pick an area, type your question, and get a short answer first, then the house lords, dasha and Gochar behind it, your best months and what to do.</p>
              <p className="hb-deep-p"><b>{PRICE_DEEP_TEXT.ask}</b> · next 12 months · strength free</p>
              <BtnLink href="/ask" block glyph="→">Ask my question</BtnLink>
            </li>
            <li>
              <h3>Big Decisions report</h3>
              <p>Career path and job vs business, studies and abroad, relationships and marriage timing, money habits, where to live, best months for big moves, simple remedies.</p>
              <p className="hb-deep-p"><b>{PRICE_DEEP_TEXT.decide}</b> · next 24 months · what&apos;s inside free to see</p>
              <BtnLink href="/decide" variant="line" block glyph="→">See the report</BtnLink>
            </li>
          </ul>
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
        </section>

        <Suspense fallback={<SampleSkeleton />}><Sample /></Suspense>

        <section id="prices" className="hb-sec hb-wrap" aria-labelledby="prices-t">
          <header className="hb-head">
            <p className="hb-deva" lang="hi">मूल्य</p>
            <Title size="m" as="h2"><span id="prices-t">What&apos;s free, and what you pay for</span></Title>
            <p className="hb-sub">Start free. If you want the full report, pay once.</p>
          </header>
          <ul className="hb-prices">
            {PRICES.map((p) => (
              <li key={p.name} data-free={p.price === "Free" || undefined}>
                <div><h3>{p.name}</h3><p>{p.what}</p></div>
                <div className="hb-price"><b>{p.price}</b>{p.note && <span>{p.note}</span>}</div>
              </li>
            ))}
          </ul>
          <ul className="hb-assure">
            <li><b>One-time payments.</b> UPI or card through Razorpay. No subscription, no auto-debit, nothing to cancel.</li>
            <li><b>24-hour refund.</b> Not happy? Email us within a day for your money back. No forms.</li>
            <li><b>Kept in your account.</b> Sign up with Google before paying, and your reports open on any phone.</li>
            <li><b>Invite a friend.</b> When they make their first purchase, you both get a free full match. <Link href="/me#refer">Get your link</Link></li>
          </ul>
        </section>

        <section id="trust" className="hb-sec hb-wrap" aria-labelledby="trust-t">
          <header className="hb-head">
            <p className="hb-deva" lang="hi">भरोसा</p>
            <Title size="m" as="h2"><span id="trust-t">Why you can trust the maths</span></Title>
          </header>
          <ul className="hb-trust">
            <li><h3>Real astronomy</h3><p>Graha positions from the actual sky at your birth minute, in the sidereal zodiac with the Lahiri ayanamsa, the one India&apos;s Rashtriya Panchang uses.</p></li>
            <li><h3>Classical rules</h3><p>36-point Ashtakoota with Nadi, Bhakoot and Mangal Dosh cancellations. Vimshottari dasha. Gochar from your Chandra, weighted by Ashtakavarga.</p></li>
            <li><h3>Same details, same answer</h3><p>Nothing is random or pre-written. The AI only puts computed facts into plain English, and it is checked against them.</p></li>
            <li><h3>Private by default</h3><p>Nicknames only. Birth details are deleted after 30 days. The AI never sees names or birth details, and we never sell data.</p></li>
          </ul>
          <Suspense fallback={null}><SkyCount /></Suspense>
          <p className="hb-fine hb-fine--left"><Link href="/how-we-calculate">How we calculate</Link>, step by step. For entertainment only: not advice on health, money, relationships or marriage.</p>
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
        </section>

        <div className="hb-wrap">
          <div className="hb-close">
            <Title size="m" as="h2">Your sky is still up there. <em>Rewind it.</em></Title>
            <OpenFormButton />
            <BtnLink href="/check" variant="text">Or match two kundlis</BtnLink>
            <p className="hb-fine">Free to start. One-time payments, no subscription. For entertainment only.</p>
          </div>
        </div>
      </div>
    </main>
  );
}
