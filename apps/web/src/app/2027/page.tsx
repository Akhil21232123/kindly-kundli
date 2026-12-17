import type { Metadata } from "next";
import { YearWho } from "@/components/year/YearWho";
import { yearPeople } from "@/lib/year/people";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { Suspense } from "react";
import { connection } from "next/server";
import { BtnLink, Title } from "@/components/film";
import { YearOrrery } from "@/components/year/YearOrrery";
import { PRICE_TEXT } from "@/lib/pricing";
import { YearExplainer } from "@/components/seo/explainers";

export const metadata: Metadata = {
  title: "Your 2027 Vedic forecast, month by month",
  description: `Your 2027 from your own birth chart, not just your sign: Gochar of Shani, Guru, Rahu and Ketu from your Chandra rashi, your dasha periods, Sade Sati or Dhaiya if it is yours, best and toughest months. Free preview; full year ${PRICE_TEXT.year}.`,
  alternates: { canonical: "/2027" },
};

export default function Page() {
  return <>
    <Suspense fallback={<main className="yl f-grain"><CosmicLoader kind="page" overlay={false} label="Finding your 2027" /></main>}><Pick /></Suspense>
    <YearExplainer />
  </>;
}

async function Pick() {
  await connection();
  // Never jump straight into someone's 2027 (it picked the newest sky, often a person they added): ask "Whose 2027?"
  // with their skies one tap away (owner, 16 Dec). First-timers get the intro below.
  const people = await yearPeople();
  if (people.length) return <main className="contents"><YearWho items={people} form={false} /></main>;
  return (
    <main className="yl f-grain">
      <div className="yl-orrery"><YearOrrery /></div>
      <div className="yl-body">
        <p className="f-deva" lang="hi">आपका 2027</p>
        <Title size="l">Your 2027, <em>month by month.</em></Title>
        <p className="yl-sub">Read from where your Chandra was the night you were born, and where Shani, Guru, Rahu and Ketu move across it next year.</p>
        <ul className="yl-list">
          <li><b>Your best and toughest months</b><span>Gochar from your Chandra, with vedha checked</span></li>
          <li><b>Sade Sati or Dhaiya</b><span>Only if it&apos;s actually yours, with the dates</span></li>
          <li><b>Your dasha periods</b><span>Which Mahadasha and Antardasha run in 2027</span></li>
        </ul>
        <BtnLink href="/2027/new" block glyph="↺">Start with my birth details</BtnLink>
        <p className="yl-fine">Free preview · all twelve months {PRICE_TEXT.year} · takes about 40 seconds</p>
      </div>
    </main>
  );
}
