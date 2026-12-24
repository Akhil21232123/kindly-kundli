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
import { HeroDeck } from "@/components/home/HeroDeck";
import { OpenFormButton } from "@/components/home/OpenFormButton";
import { Sample, SampleSkeleton } from "@/components/home/Sample";
import { Fold, ReadMore } from "@/components/ux/ReadMore";
import { PRICE_DEEP_TEXT, PRICE_TEXT } from "@/lib/pricing";
import { skiesComputed } from "@/lib/site/stats";
import { faqLd, JsonLd, textOf } from "@/components/seo/JsonLd";
import { APP_LD } from "@/lib/site/seo";

const DESCRIPTION = `Real Vedic astrology from your exact birth sky, explained in plain English: your nakshatra and kundli (free), Kundli milan with the 36-point Guna Milan, your year ahead by Gochar and Dasha, and a Daily Kalesh. Drik Ganita maths, Lahiri ayanamsa. Try any reading free; detailed readings from ${PRICE_TEXT.numerology}.`;

export const metadata: Metadata = {
  title: { absolute: "AstroApocalypse · Real Vedic astrology from your birth sky, in plain English" },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: { type: "website", url: "/", siteName: "AstroApocalypse", title: "Real Vedic astrology, read from the sky you were born under.", description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: "Real Vedic astrology, read from the sky you were born under.", description: DESCRIPTION },
};


const STEPS = [
  { t: "Add your birth details", d: "Name, date, city and time. No sign-up to try." },
  { t: "We compute your real sky", d: "Every graha's position at your birth minute, the way Indian panchangs do it." },
  { t: "Read it in plain English", d: "Short answers first. Tap “Read more” when you want the detail." },
];

/** Every row opens its own flow (owner 16 Dec: "clicking Full match should take you there"); null = the birth form up top. */
type Price = { name: string; what: string; price: string; href: string | null };
// post-launch spec v2.0 (22 Dec): every reading starts with a free preview from your own chart; the detail is a small
// one-time unlock. My day today is completely free. Packs are no longer sold.
const PRICES: Price[] = [
  { name: "My day today", what: "Full Panchang, Chandra note, Rahu Kaal and your good hours", price: "Free", href: "/daily" },
  { name: "Your kundli in detail", what: "Preview free. Detail: yogas, Mangal Dosh, dasha timeline, navamsa", price: PRICE_TEXT.kundli, href: null },
  { name: "Match in detail", what: "Preview free. Detail: score out of 36, all 8 kootas, doshas. Opens for both", price: PRICE_TEXT.match, href: "/check" },
  { name: "Your year ahead in full", what: "Preview free. Full: all nine life areas and all twelve months", price: PRICE_TEXT.year, href: "/forecast" },
  { name: "Numerology in detail", what: "Core numbers free. Detail: Lo Shu grid, pinnacles, remedies", price: PRICE_TEXT.numerology, href: "/numerology" },
  { name: "Ask one question", what: "Preview free. Detail: the full answer, best months and what to do", price: PRICE_DEEP_TEXT.ask, href: "/ask" },
];
const MORE_PRICES: Price[] = [
  { name: "Big Decisions report", what: "Preview free. Full: career, studies, marriage timing, money, the next 24 months", price: PRICE_DEEP_TEXT.decide, href: "/decide" },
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
  { q: "What do I pay for?", a: <>Every reading starts with a free preview from your own chart; you pay once, only for the detail you choose ({PRICE_TEXT.numerology} to {PRICE_TEXT.year}). My day today is completely free. No subscription and no auto-debit. Sign up with Google first, so what you buy opens on any phone.</> },
  { q: "Can I get a refund?", a: <>No. Every report is digital and opens the moment you pay, so there are no refunds or cancellations once it is unlocked. That is why the previews are free: see what you get first. If you were charged and the report didn&apos;t unlock, or you were charged twice, email us and we unlock it or return the extra charge. <Link href="/refunds">Cancellation and refund policy</Link>.</> },
  { q: "Is my data safe?", a: <>Birth details are deleted automatically after 30 days, and share cards show your first name only. The AI never sees names or birth details, only computed chart facts. We never sell your data. <Link href="/privacy">Privacy policy</Link>.</> },
  { q: "Why is my rashi different from my Western sign?", a: <>Indian astrology uses the sidereal zodiac (the stars as they are now), which sits about 24° behind the Western one, and it reads your Chandra rashi first, not your Surya (sun) sign. So your rashi here is often one sign earlier than the sign you know.</> },
];

async function SkyCount() {
  const n = await skiesComputed();
  if (!n) return null;
  return <p className="hb-count">{n.toLocaleString("en-IN")}+ birth skies computed so far.</p>;
}

export default function Home() {
  return (
    <main className="contents">
      {/* the sample deck sits in the hero: beside the headline on desktop, after the six choices on phones (spec v2.0 §4) */}
      <HomeFilm deck={<HeroDeck />} />
      <div className="hb">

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
          <ReadMore label="More prices" less="Fewer prices"><PriceRows items={MORE_PRICES} /></ReadMore>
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
