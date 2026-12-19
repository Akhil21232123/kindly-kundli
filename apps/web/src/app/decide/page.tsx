import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { AskWho } from "@/components/ask/AskFlow";
import { DecideStart } from "@/components/ask/DecideStart";
import { DecideOutline } from "@/components/ask/views";
import { BtnLink, EntertainmentNote, Title } from "@/components/film";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { Go } from "@/components/ux/Go";
import { myDecisions, myPeople } from "@/lib/ask/server";
import { span } from "@/lib/ask/lines";
import { getCosmicId } from "@/lib/cosmic";
import { ID_RE } from "@/lib/features/input";
import { PRICE_DEEP_TEXT } from "@/lib/pricing";
import { anonId } from "@/lib/server";

const DESCRIPTION = "The Big Decisions report: career path and job vs business, studies and abroad, relationships and marriage timing, money habits, where to live, your best months for big moves and simple remedies. From your real Vedic chart, for the next 24 months.";
export const metadata: Metadata = {
  title: "Big Decisions report",
  description: DESCRIPTION,
  alternates: { canonical: "/decide" },
  openGraph: { title: "The Big Decisions report", description: DESCRIPTION, url: "/decide" },
};
type SP = { searchParams: Promise<{ c?: string; new?: string; pick?: string }> };

export default function Page({ searchParams }: SP) {
  return <Suspense fallback={<main className="contents"><CosmicLoader kind="page" overlay={false} label="Opening" /></main>}><Decide searchParams={searchParams} /></Suspense>;
}

async function Decide({ searchParams }: SP) {
  await connection();
  const sp = await searchParams;
  const people = await myPeople("/decide");
  if (sp.new === "1") return <main className="contents"><AskWho items={people} form base="/decide" title="Whose big decisions?" deva="बड़े फ़ैसले" /></main>;
  let pick = people;
  if (sp.c && ID_RE.test(sp.c)) {
    const row = await getCosmicId(sp.c);
    if (!row || (await anonId(false)) !== row.anon_id) return <Go to="/decide" />;
    pick = [{ id: row.id, nick: row.nick, sub: `${row.chart.moon.rashi} · tap to open`, href: "" }];
  }
  const mine = await myDecisions(10);
  return (
    <main className="ak-land duo f-grain">
      <header className="ak-land-h duo-head">
        <p className="f-deva" lang="hi">बड़े फ़ैसले</p>
        <Title size="l">Big decisions, <em>read from your chart.</em></Title>
        <p className="ak-sub">Job or business? Study abroad or here? When are the supportive windows for marriage talks? One report on the next 24 months of your life choices, from your real Vedic chart, in plain English.</p>
        {!pick.length && <BtnLink href="/decide?new=1" block glyph="→">Start with my birth details</BtnLink>}
        <p className="ak-fine">Free: the full list of what&apos;s inside and two true lines from your chart. The full report {PRICE_DEEP_TEXT.decide}, one time.</p>
      </header>
      {pick.length > 0 && (
        <section className="ak-land-sec" aria-labelledby="dk-who">
          <h2 id="dk-who" className="ak-bh">Whose report?</h2>
          <DecideStart people={pick} newHref="/decide?new=1" />
        </section>
      )}
      <section className="ak-land-sec" aria-labelledby="dk-in">
        <h2 id="dk-in" className="ak-bh">Seven sections, 24 months</h2>
        <DecideOutline />
      </section>
      {mine.length > 0 && (
        <section className="ak-land-sec" aria-labelledby="dk-mine">
          <h2 id="dk-mine" className="ak-bh">Your reports</h2>
          <div className="ps-list ak-mine">
            {mine.map((m) => <Link key={m.id} href={`/decide/${m.id}`} className="ps-row"><b>{m.nick}</b><span>From {span([m.start_ym])} · {m.paid ? "Full report" : "Preview"}</span></Link>)}
          </div>
        </section>
      )}
      <section className="ak-land-sec ak-upsell">
        <h2 className="ak-bh">Just one question on your mind?</h2>
        <p>Ask one question about one area and get a short, clear answer for the next twelve months.</p>
        <BtnLink href="/ask" variant="line" block glyph="→">Ask one question · {PRICE_DEEP_TEXT.ask}</BtnLink>
      </section>
      <EntertainmentNote />
    </main>
  );
}
