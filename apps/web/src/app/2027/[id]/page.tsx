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
import { YearBody, YearMonths, YearStrip } from "@/components/year/YearView";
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
  const base = yearView(row, nick, anon); // computed facts only: the orrery, the band and the 12-month strip show at once
  // owner: "Riya's 2027 · change" → any of their skies, or someone new
  const who = base.owner ? <PersonSwitch label={`${nick}'s 2027`} current={row.cosmic_id} items={await yearPeople()} newHref="/2027/new?new=1" title="Whose 2027?" /> : null;
  return (
    <main className="contents">
      <section className="yh">
        <YearOrrery highlight={base.content.best.month} />
        {/* the words wait for the AI reading behind a quiet line (never a pre-written paragraph); without it, the fact lines */}
        <Suspense fallback={<Hero v={base} who={who} waiting />}><AiHero row={row} nick={nick} anon={anon} who={who} /></Suspense>
      </section>
      <div className="yv" style={{ paddingBottom: 0 }}><YearStrip c={base.content} /></div>
      <Suspense fallback={<div className="yv"><CosmicLoader kind="year" overlay={false} /></div>}><AiBody row={row} nick={nick} anon={anon} /></Suspense>
      <EntertainmentNote />
    </main>
  );
}

const FREE_WAIT_MS = 10_000, MONTHS_WAIT_MS = 40_000;
async function withFree(row: YearRow): Promise<YearRow> {
  const free = await within(generateYearFree(row), FREE_WAIT_MS);
  return free ? { ...row, copy: { ...(row.copy ?? {}), free } } : row;
}
async function AiHero({ row, nick, anon, who }: { row: YearRow; nick: string; anon: string | null; who: ReactNode }) {
  return <Hero v={yearView(await withFree(row), nick, anon)} who={who} />;
}
async function AiBody({ row, nick, anon }: { row: YearRow; nick: string; anon: string | null }) {
  const r = await withFree(row);
  const v = yearView(r, nick, anon);
  // the paid twelve months stream on their own (a longer write), behind their own loader
  const months = "months" in v.content
    ? <Suspense fallback={<CosmicLoader kind="year" overlay={false} note="Writing your twelve months, each from its own Gochar, dasha and Shani phase." />}><AiMonths row={r} nick={nick} anon={anon} /></Suspense>
    : null;
  return <Body v={v} months={months} />;
}
async function AiMonths({ row, nick, anon }: { row: YearRow; nick: string; anon: string | null }) {
  const m = await within(generateYearMonths(row), MONTHS_WAIT_MS);
  const v = yearView(m ? { ...row, copy: { ...(row.copy ?? {}), months: m } } : row, nick, anon);
  return "months" in v.content ? <YearMonths c={v.content} /> : null;
}

function Hero({ v, who, waiting }: { v: YearView; who: ReactNode; waiting?: boolean }) {
  const y = v.content;
  return (
    <div className="yh-ui">
      {who && <div className="yh-who">{who}</div>}
      <Caption tone="bright">{who ? "" : `${v.nick}'s 2027 · `}Chandra {y.moon.rashi} · {y.moon.nakshatra}</Caption>
      <Title size="xl" as="h1">2027</Title>
      <p className="yh-word">{y.word} year</p>
      {waiting ? <p className="yh-line yh-line--wait" role="status"><span className="idc-dots" aria-hidden="true"><i /><i /><i /></span>Reading your Gochar…</p>
        : <p className="yh-line">{y.headline ?? y.shape}</p>}
      <Caption>Read through: {y.focus}</Caption>
    </div>
  );
}

function Body({ v, months }: { v: YearView; months: ReactNode }) {
  return (
    <>
      <YearBody c={v.content} months={months} pay={v.owner && !v.paid ? (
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
