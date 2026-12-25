import type { Metadata } from "next";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { NextStep } from "@/components/ux/NextStep";
import { connection } from "next/server";
import { BtnLink, Caption, EntertainmentNote, Title } from "@/components/film";
import { PersonSwitch } from "@/components/cosmic/PersonSwitch";
import { SavePrompt } from "@/components/cosmic/SignupGate";
import type { ReactNode } from "react";
import { yearPeople } from "@/lib/year/people";
import { YearOrrery } from "@/components/year/YearOrrery";
import { YearPay } from "@/components/year/YearPay";
import { YearBody, YearMonths, YearStrip } from "@/components/year/YearView";
import { YearAreas } from "@/components/year/YearAreas";
import { getCosmicId } from "@/lib/cosmic";
import { ID_RE } from "@/lib/features/input";
import { PRICE_TEXT } from "@/lib/pricing";
import { SealDivider } from "@/components/pay/LockedSeal";
import { ShareKit } from "@/components/share/ShareKit";
import { anonId } from "@/lib/server";
import { generateYearAreas, generateYearFree, generateYearMonths, within } from "@/lib/writer/year";
import { getYear, withAreas, yearView, type YearRow, type YearView } from "@/lib/year/server";

type P = { params: Promise<{ id: string }> };
export const metadata: Metadata = { title: "Your year ahead", robots: { index: false } };

export default function Page({ params }: P) {
  return <Suspense fallback={<CosmicLoader kind="year" overlay={false} />}><Year params={params} /></Suspense>;
}

async function Year({ params }: P) {
  await connection();
  const { id } = await params;
  if (!ID_RE.test(id)) notFound();
  const found = await getYear(id);
  if (!found) notFound();
  const row = await withAreas(found); // rows from before engine v6 get their life areas once
  const c = await getCosmicId(row.cosmic_id);
  const anon = await anonId(false);
  const nick = c?.nick ?? "";
  const base = yearView(row, nick, anon); // computed facts only: the orrery, the band and the 12-month strip show at once
  // owner: "Riya's year ahead · change" → any of their skies, or someone new
  const who = base.owner ? <PersonSwitch label={`${nick}'s year ahead`} current={row.cosmic_id} items={await yearPeople()} newHref="/forecast/new?new=1" title="Whose year ahead?" /> : null;
  return (
    <main className="contents">
      <section className="yh">
        <div className="yh-orrery"><YearOrrery highlight={base.content.best.month} /></div>
        {/* the words wait for the AI reading behind a quiet line (never a pre-written paragraph); without it, the fact lines */}
        <Suspense fallback={<Hero v={base} who={who} waiting />}><AiHero row={row} nick={nick} anon={anon} who={who} /></Suspense>
      </section>
      <div className="yv" style={{ paddingBottom: 0 }}><YearStrip c={base.content} /></div>
      <Suspense fallback={<div className="yv"><CosmicLoader kind="year" overlay={false} /></div>}><AiBody row={row} nick={nick} anon={anon} /></Suspense>
      {base.owner && <div className="yv"><NextStep from="forecast" reportId={row.id} /></div>}
      <EntertainmentNote />
    </main>
  );
}

const FREE_WAIT_MS = 12_000, MONTHS_WAIT_MS = 50_000;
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
  // the paid parts stream on their own (longer writes), each behind its own loader
  const paid = "months" in v.content;
  const months = paid
    ? <Suspense fallback={<CosmicLoader kind="year" overlay={false} note="Writing your twelve months, each from its own Gochar, dasha and Shani phase." />}><AiMonths row={r} nick={nick} anon={anon} /></Suspense>
    : null;
  const areas = paid && v.content.areas
    ? <Suspense fallback={<CosmicLoader kind="year" overlay={false} note="Reading all nine areas of your life, from your Gochar, dasha and birth chart." />}><AiAreas row={r} nick={nick} anon={anon} /></Suspense>
    : undefined;
  return <Body v={v} months={months} areas={areas} />;
}
async function AiAreas({ row, nick, anon }: { row: YearRow; nick: string; anon: string | null }) {
  const a = await within(generateYearAreas(row), MONTHS_WAIT_MS);
  const v = yearView(a ? { ...row, copy: { ...(row.copy ?? {}), areas: a.areas, ...(a.travel ? { travel: a.travel } : {}) } } : row, nick, anon);
  return <YearAreas c={v.content} />;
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
      <Caption tone="bright">{who ? "" : `${v.nick}'s year ahead · `}Chandra {y.moon.rashi} · {y.moon.nakshatra}</Caption>
      <Title size="xl" as="h1">The year ahead</Title>
      <p className="yh-word">{y.word} year</p>
      {waiting ? <p className="yh-line yh-line--wait" role="status"><span className="idc-dots" aria-hidden="true"><i /><i /><i /></span>Reading your Gochar…</p>
        : <p className="yh-line">{y.headline ?? y.shape}</p>}
      {!/every area/.test(y.focus) && <Caption>Focus: {y.focus}</Caption>}
    </div>
  );
}

function Body({ v, months, areas }: { v: YearView; months: ReactNode; areas?: ReactNode }) {
  const locked = v.content.lockedAreas;
  const perks = [
    ...(locked ? [`All nine life areas in full (${locked} more open): what's possible and where you can succeed`] : []),
    ...(v.content.areas ? ["Travel: whether the year ahead shows a window to go abroad, a long trip or short trips, and when"] : []),
    "All twelve months in detail: what's happening, what to do and avoid, the area each month lights up, and the periods running",
    ...(v.content.areas ? ["Your good days in every month, from your Chandra and birth star"] : []),
    "Every Shani, Guru, Rahu-Ketu shift and retrograde, dated",
  ];
  return (
    <>
      <YearBody c={v.content} months={months} areas={areas} pay={v.owner && !v.paid ? (
        <><YearHook c={v.content} /><div id="unlock"><YearPay product="year_full" targetId={v.id} price={PRICE_TEXT.year} title="Your full year ahead"
          perks={perks} description="Your year ahead, in full" cta="Open my full year ahead" /></div></>
      ) : !v.owner ? (
        <section className="yv-sec" id="unlock"><Caption>This is {v.nick}&apos;s year.</Caption><BtnLink href="/forecast" block glyph="↺">Read my own year ahead</BtnLink></section>
      ) : null} />
      <div className="y-end">
        {v.owner && <ShareKit card={`/api/year/${v.id}/card`} path={`/forecast/${v.id}`} surface="year" title="Share my year ahead (free parts only)"
          text={`My year ahead is a ${v.content.word.toLowerCase()} year. See yours, from your real birth chart:`} id={v.id} />}
        {v.owner && <BtnLink href={`/id/${v.cosmicId}/add`} variant="line" block glyph="+">Match your year ahead with someone</BtnLink>}
        {v.owner && <BtnLink href={`/forecast/new?c=${v.cosmicId}`} variant="text">Change my answers</BtnLink>}
        {v.owner && <SavePrompt what={`${v.nick}'s year ahead`} />}
      </div>
    </>
  );
}

/** The free year's bold hook from real computed facts, then the line where the preview stops (spec v2.0 §2.3). */
function YearHook({ c }: { c: YearView["content"] }) {
  const sealedMonths = Math.max(0, 12 - c.peek.length);
  const marks = [
    `Toughest month: ${c.toughest.name}`,
    ...(c.sadeSati ? ["Sade Sati running"] : []),
    ...(c.lockedAreas ? [`${c.lockedAreas} life areas sealed`] : []),
    ...(sealedMonths ? [`${sealedMonths} months sealed`] : []),
  ];
  return (
    <section className="yv-sec" aria-label="What the full year opens">
      <p className="hook-lead">{c.toughest.name} is your toughest month and {c.best.name} your best. What to do in each, and the other months, is in the full year.</p>
      <p>{marks.map((m) => <span key={m} className="hook-mark">{m}</span>)}</p>
      <SealDivider>The full year is sealed</SealDivider>
    </section>
  );
}
