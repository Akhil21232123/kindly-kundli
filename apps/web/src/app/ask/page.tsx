import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { AskFlow, AskWho } from "@/components/ask/AskFlow";
import "@/components/ask/ask.css";
import { PersonSwitch } from "@/components/cosmic/PersonSwitch";
import { BtnLink, EntertainmentNote, Title } from "@/components/film";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { Go } from "@/components/ux/Go";
import { myPeople, myQuestions } from "@/lib/ask/server";
import { isTopic, TOPIC_TITLE, TOPICS } from "@/lib/ask/topics";
import { getCosmicId } from "@/lib/cosmic";
import { ID_RE } from "@/lib/features/input";
import { PRICE_DEEP_TEXT } from "@/lib/pricing";
import { anonId } from "@/lib/server";

const DESCRIPTION = "Ask one question about career, studies, love, marriage timing, money habits, a business idea, travel, family or yourself. Answered from your real Vedic chart for the next 12 months, in plain English.";
export const metadata: Metadata = {
  title: "Ask one question",
  description: DESCRIPTION,
  alternates: { canonical: "/ask" },
  openGraph: { title: "Ask your chart one question", description: DESCRIPTION, url: "/ask" },
};
type SP = { searchParams: Promise<{ c?: string; t?: string; new?: string; pick?: string }> };

export default function Page({ searchParams }: SP) {
  return <Suspense fallback={<main className="contents"><CosmicLoader kind="page" overlay={false} label="Opening" /></main>}><Ask searchParams={searchParams} /></Suspense>;
}

async function Ask({ searchParams }: SP) {
  await connection();
  const sp = await searchParams;
  const t = sp.t && isTopic(sp.t) ? sp.t : null;
  const extra = t ? `&t=${t}` : "";
  const people = await myPeople("/ask", extra);
  if (sp.c && ID_RE.test(sp.c)) {
    const row = await getCosmicId(sp.c);
    if (!row) return <Go to="/ask" />;
    if ((await anonId(false)) !== row.anon_id) return <Go to="/ask" />;
    const items = people.some((p) => p.id === row.id) ? people : [{ id: row.id, nick: row.nick, sub: "", href: `/ask?c=${row.id}${extra}` }, ...people];
    return <main className="contents"><AskFlow cosmicId={row.id} initialTopic={t ?? undefined}
      person={<PersonSwitch label={`${row.nick}'s question`} current={row.id} items={items} newHref={`/ask?new=1${extra}`} title="Whose question?" />} /></main>;
  }
  if (sp.new === "1" || sp.pick === "1") {
    return <main className="contents"><AskWho items={people} form={sp.new === "1" || !people.length} base="/ask" title="Whose question?" deva="एक सवाल" extra={extra} /></main>;
  }
  const mine = await myQuestions(10);
  const start = people.length ? "/ask?pick=1" : "/ask?new=1";
  return (
    <main className="ak-land duo f-grain">
      <header className="ak-land-h duo-head">
        <p className="f-deva" lang="hi">एक सवाल, सीधा जवाब</p>
        <Title size="l">Ask your chart <em>one question.</em></Title>
        <p className="ak-sub">Should you switch jobs? Is this a good stretch for marriage talks? Start a business or keep the job? Pick the area, type your question, and get a clear answer from your real Vedic chart for the next twelve months.</p>
        <BtnLink href={start} block glyph="→">Ask my question</BtnLink>
        <p className="ak-fine">Free: how strong that area is for you, and one true line from your chart. The full answer {PRICE_DEEP_TEXT.ask}, one time.</p>
      </header>
      <section className="ak-land-sec" aria-labelledby="ak-get">
        <h2 id="ak-get" className="ak-bh">What you get</h2>
        <ol className="ak-steps">
          <li><b>The short answer first</b><span>A clear lean (as a tendency, never a guarantee), in one or two lines.</span></li>
          <li><b>Why your chart says it</b><span>The exact house lords, karakas, dasha and Gochar behind it, every Jyotish word explained.</span></li>
          <li><b>Your best months</b><span>When the support peaks in the next twelve months, and when to go slower.</span></li>
          <li><b>What to do, what to avoid</b><span>Concrete moves tied to your months and planets.</span></li>
          <li><b>One honest caveat</b><span>What the chart can and can&apos;t tell you.</span></li>
        </ol>
      </section>
      <section className="ak-land-sec" aria-labelledby="ak-topics">
        <h2 id="ak-topics" className="ak-bh">Nine areas you can ask about</h2>
        <div className="ak-topics ak-topics--land">
          {TOPICS.map((x) => (
            <Link key={x.key} href={`/ask?${people.length ? "pick" : "new"}=1&t=${x.key}`} className="ak-topic">
              <span className="ak-topic-deva" lang="hi">{x.deva}</span><b>{x.title}</b><span>{x.what}</span>
            </Link>
          ))}
        </div>
        <p className="ak-note">We don&apos;t answer questions about health, death, pregnancy, gambling or stocks, court cases, or what another person thinks. We&apos;ll suggest a better way to ask.</p>
      </section>
      {mine.length > 0 && (
        <section className="ak-land-sec" aria-labelledby="ak-mine">
          <h2 id="ak-mine" className="ak-bh">Your questions</h2>
          <div className="ps-list ak-mine">
            {mine.map((m) => <Link key={m.id} href={`/ask/${m.id}`} className="ps-row"><b>{m.question}</b><span>{m.nick} · {TOPIC_TITLE[m.topic]} · {m.paid ? "Answered" : "Preview"}</span></Link>)}
          </div>
        </section>
      )}
      <section className="ak-land-sec ak-upsell">
        <h2 className="ak-bh">Facing more than one big decision?</h2>
        <p>The Big Decisions report reads career, studies, relationships and marriage timing, money habits and where to live, for the next 24 months, with your best months for big moves and simple remedies.</p>
        <BtnLink href="/decide" variant="line" block glyph="→">See the Big Decisions report · {PRICE_DEEP_TEXT.decide}</BtnLink>
      </section>
      <EntertainmentNote />
    </main>
  );
}
