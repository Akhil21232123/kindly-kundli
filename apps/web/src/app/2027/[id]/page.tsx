import type { Metadata } from "next";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { BtnLink, Caption, EntertainmentNote, Title } from "@/components/film";
import { ShareButton } from "@/components/cosmic/HomeFilm";
import { PersonSwitch } from "@/components/cosmic/PersonSwitch";
import { SavePrompt } from "@/components/cosmic/SignupGate";
import type { ReactNode } from "react";
import { yearPeople } from "@/lib/year/people";
import { YearOrrery } from "@/components/year/YearOrrery";
import { YearPay } from "@/components/year/YearPay";
import { YearBody, YearStrip } from "@/components/year/YearView";
import { getCosmicId } from "@/lib/cosmic";
import { ID_RE } from "@/lib/features/input";
import { PRICE, rupees } from "@/lib/pricing";
import { anonId } from "@/lib/server";
import { generateYearFree, generateYearMonths, within } from "@/lib/writer/year";
import { getYear, yearView, type YearRow, type YearView } from "@/lib/year/server";

type P = { params: Promise<{ id: string }> };
export const metadata: Metadata = { title: "Your 2027", robots: { index: false } };

export default function Page({ params }: P) {
  return <Suspense fallback={<CosmicLoader kind="year" overlay={false} />}><Year params={params} /></Suspense>;
}

async function Year({ params }: P) {
  await connection();
  const { id } = await params;
  if (!ID_RE.test(id)) notFound();
  const row = await getYear(id);
  if (!row) notFound();
  const c = await getCosmicId(row.cosmic_id);
  const anon = await anonId(false);
  const nick = c?.nick ?? "";
  const bank = yearView(row, nick, anon);
  // owner: "Riya's 2027 · change" → any of their skies, or someone new
  const who = bank.owner ? <PersonSwitch label={`${nick}'s 2027`} current={row.cosmic_id} items={await yearPeople()} newHref="/2027/new?new=1" title="Whose 2027?" /> : null;
  return (
    <main className="contents">
      <section className="yh">
        <YearOrrery highlight={bank.content.best.month} />
        {/* the text streams: backup lines first, then the AI writing from the same computed facts */}
        <Suspense fallback={<Hero v={bank} who={who} />}><AiHero row={row} nick={nick} anon={anon} who={who} /></Suspense>
      </section>
      <div className="yv" style={{ paddingBottom: 0 }}><YearStrip c={bank.content} /></div>
      <Suspense fallback={<Body v={bank} />}><AiBody row={row} nick={nick} anon={anon} /></Suspense>
      <EntertainmentNote />
    </main>
  );
}

async function withAi(row: YearRow, nick: string, anon: string | null, months: boolean): Promise<YearView> {
  const r: YearRow = { ...row };
  const free = await within(generateYearFree(r), 9000);
  if (free) r.copy = { ...(r.copy ?? {}), free };
  if (months && r.paid && anon === r.anon_id) {
    const m = await within(generateYearMonths(r), 40000);
    if (m) r.copy = { ...(r.copy ?? {}), months: m };
  }
  return yearView(r, nick, anon);
}
async function AiHero({ row, nick, anon, who }: { row: YearRow; nick: string; anon: string | null; who: ReactNode }) { return <Hero v={await withAi(row, nick, anon, false)} who={who} />; }
async function AiBody({ row, nick, anon }: { row: YearRow; nick: string; anon: string | null }) { return <Body v={await withAi(row, nick, anon, true)} />; }

function Hero({ v, who }: { v: YearView; who: ReactNode }) {
  const y = v.content;
  return (
    <div className="yh-ui">
      {who && <div className="yh-who">{who}</div>}
      <Caption tone="bright">{who ? "" : `${v.nick}'s 2027 · `}Chandra {y.moon.rashi} · {y.moon.nakshatra}</Caption>
      <Title size="xl" as="h1">2027</Title>
      <p className="yh-word">{y.word}</p>
      <p className="yh-line">{y.headline}</p>
      <Caption>Read through: {y.focus}</Caption>
    </div>
  );
}

function Body({ v }: { v: YearView }) {
  return (
    <>
      <YearBody c={v.content} pay={v.owner && !v.paid ? (
        <YearPay product="year_full" targetId={v.id} price={rupees(PRICE.year)} title="All twelve months of your 2027"
          perks={["Each month written for you from your Gochar", "Every Shani, Guru, Rahu-Ketu shift and retrograde, dated", "Read through the lens you picked"]}
          description="Your 2027, full year" />
      ) : !v.owner ? (
        <section className="yv-sec"><Caption>This is {v.nick}&apos;s year.</Caption><BtnLink href="/2027" block glyph="↺">Read my own 2027</BtnLink></section>
      ) : null} />
      <div className="y-end">
        {v.owner && <ShareButton id={v.cosmicId} nick={v.nick} />}
        {v.owner && <BtnLink href={`/id/${v.cosmicId}/add`} variant="line" block glyph="+">Match 2027s with someone</BtnLink>}
        {v.owner && <BtnLink href={`/2027/new?c=${v.cosmicId}`} variant="text">Change my answers</BtnLink>}
        {v.owner && <SavePrompt what={`${v.nick}'s 2027`} />}
      </div>
    </>
  );
}
