/**
 * Home `/` (design v3 "Instrument" §8; behaviour from PRD 01 S0–S7 mobile and PRD 02 D0–D10 desktop).
 * Hero (FIG. 01 eyebrow, H1, spec table; desktop: form panel #check-card over a faint live dial)
 * → § 01 the sky right now (live ZodiacWheel + readout) → § 02 the maths → § 03 sample report
 * → #check (mobile: CheckFlow inline) → § 04 compare & price (#pricing) → § 05 objections → § 06 FAQ (#faq)
 * → final ink band → index of products (desktop). Exactly one CheckFlow mounts (CheckSlot).
 * The shell is static: the 7-day counter is a cached server read (5 min), so it is in the first HTML (no CLS).
 */
import type { Metadata } from "next";
import { CheckSlot } from "@/components/home/CheckSlot";
import { Compare } from "@/components/home/Compare";
import { Faq } from "@/components/home/Faq";
import { Hero } from "@/components/home/Hero";
import { ScrollFx } from "@/components/home/ScrollFx";
import { FinalCta, Maths, MoreFrom, Objections, SampleReport } from "@/components/home/Sections";
import { SkyFigure } from "@/components/home/SkyFigure";
import { Rise, RuleLabel, Sec } from "@/components/home/ui";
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
      <Hero count={count} />

      <Sec n="01" name="The sky right now" right="Lahiri" labelledBy="sky-h" className="hm-sec--sky">
        <SkyFigure />
      </Sec>

      <Maths />
      <SampleReport />

      <section id="check" className="hm-sec hm-check ds-only-mobile" data-sec="" aria-label="Free compatibility check">
        <div className="hm-wrap">
          <RuleLabel name="Form — free check" right="2 people · 30 sec" />
          <CheckSlot variant="inline" />
        </div>
      </section>

      <Sec id="pricing" n="04" name="Compare & price" right="One-time" labelledBy="pricing-h">
        <Compare />
      </Sec>

      <Objections />

      <Sec id="faq" n={<><span className="ds-only-mobile">05</span><span className="ds-only-desktop">06</span></>} name="Questions" right="FAQ" labelledBy="faq-h">
        <Rise i={0} as="header" className="hm-head">
          <h2 id="faq-h" className="hm-h2">Questions, answered.</h2>
        </Rise>
        <Rise i={1}><Faq /></Rise>
      </Sec>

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
