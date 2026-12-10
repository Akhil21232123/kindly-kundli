/**
 * Home `/` (PRD 01 S1–S6 mobile, PRD 02 D1–D10 desktop) — one route, responsive layout.
 * Mobile:  S1 hero → S2 proof strip → S3 sample card → S4 #check (CheckFlow inline) → S5 what you get → S6 FAQ.
 * Desktop: D1 split hero with #check-card (CheckFlow hero-card) → D2 proof band → D3 maths → D4 gallery →
 *          D5 compare & price → (D6 hidden: no permissioned quotes yet) → D7 objections → D8 FAQ → D9 final CTA →
 *          D10 more from AstroApocalypse. Header/footer/toaster come from the root layout.
 * The shell is static: the 7-day counter is a cached server read (5 min), so it is in the first HTML (no CLS).
 */
import type { Metadata } from "next";
import { CheckSlot } from "@/components/home/CheckSlot";
import { Compare } from "@/components/home/Compare";
import { Faq } from "@/components/home/Faq";
import { FinalCta } from "@/components/home/FinalCta";
import { Gallery } from "@/components/home/Gallery";
import { Hero } from "@/components/home/Hero";
import { ProofStrip } from "@/components/home/ProofStrip";
import { SampleCard } from "@/components/home/SampleCard";
import { ScrollFx } from "@/components/home/ScrollFx";
import { MathsCards, MoreFrom, Objections, ProofBand, WhatYouGet } from "@/components/home/Sections";
import { COUNTER_FLOOR, getWeekCount } from "@/components/home/weekCount";
import { tierPrice } from "@/lib/pricing";
import "@/components/home/home.css";

const TITLE = "AstroApocalypse — Kindly check your kundli before you text back";
const DESCRIPTION = `Real Vedic compatibility maths (Swiss Ephemeris, sidereal Lahiri, 36-point Guna Milan) and a roast your group chat will screenshot. Free check in 30 seconds; full report ${tierPrice("match")}.`;

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "https://astroapocalypse.com/" },
  openGraph: {
    type: "website", url: "https://astroapocalypse.com/", siteName: "AstroApocalypse",
    title: "Kindly check your kundli before you text back.", description: DESCRIPTION,
  },
  twitter: { card: "summary_large_image", title: "Kindly check your kundli before you text back.", description: DESCRIPTION },
};

export default async function Home() {
  const n = await getWeekCount();
  const count = n >= COUNTER_FLOOR ? n : null;
  const toastLine = count !== null
    ? `${count.toLocaleString("en-IN")} kundlis checked this week.`
    : "Real Swiss Ephemeris maths. Free check, 30 seconds.";
  return (
    <main className="hm">
      <Hero />

      <div className="ds-only-mobile"><ProofStrip count={count} /></div>
      <div className="ds-only-desktop">
        <ProofBand count={count} />
        <MathsCards />
        <Gallery />
      </div>
      <div className="ds-only-mobile hm-wrap"><SampleCard /></div>

      <section id="check" className="hm-check ds-only-mobile" aria-label="Free compatibility check">
        <div className="hm-wrap">
          <CheckSlot variant="inline" />
        </div>
      </section>

      <section id="pricing" className="hm-pricing" aria-label="What you get and pricing">
        <div className="ds-only-mobile hm-wrap"><WhatYouGet /></div>
        <div className="ds-only-desktop hm-sec hm-wrap"><Compare /></div>
      </section>

      <div className="ds-only-desktop"><Objections /></div>

      <section id="faq" className="hm-faq" aria-labelledby="faq-h">
        <div className="hm-wrap">
          <h2 id="faq-h" className="hm-h2 hm-faq__h" data-reveal="">Questions, answered</h2>
          <div data-reveal=""><Faq /></div>
        </div>
      </section>

      <div className="ds-only-desktop">
        <FinalCta />
        <MoreFrom />
      </div>

      <noscript>
        <p className="hm-noscript">Turn on JavaScript to run the chart maths.</p>
      </noscript>
      <ScrollFx counterLine={toastLine} />
    </main>
  );
}
