import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { BtnLink, Caption, EntertainmentNote, Title } from "@/components/film";
import { ShareButton } from "@/components/cosmic/HomeFilm";
import { YearOrrery } from "@/components/year/YearOrrery";
import { YearPay } from "@/components/year/YearPay";
import { YearBody, YearStrip } from "@/components/year/YearView";
import { getCosmicId } from "@/lib/cosmic";
import { ID_RE } from "@/lib/features/input";
import { PRICE, rupees } from "@/lib/pricing";
import { anonId } from "@/lib/server";
import { getYear, yearView } from "@/lib/year/server";

type P = { params: Promise<{ id: string }> };
export const metadata: Metadata = { title: "Your 2027", robots: { index: false } };

export default function Page({ params }: P) {
  return <Suspense fallback={<div className="yh" />}><Year params={params} /></Suspense>;
}

async function Year({ params }: P) {
  await connection();
  const { id } = await params;
  if (!ID_RE.test(id)) notFound();
  const row = await getYear(id);
  if (!row) notFound();
  const c = await getCosmicId(row.cosmic_id);
  const v = yearView(row, c?.nick ?? "", await anonId(false));
  const y = v.content;
  return (
    <>
      <section className="yh">
        <YearOrrery highlight={y.best.month} />
        <div className="yh-ui">
          <Caption tone="bright">{v.nick}&apos;s 2027 · Chandra {y.moon.rashi} · {y.moon.nakshatra}</Caption>
          <Title size="xl" as="h1">2027</Title>
          <p className="yh-word">{y.word}</p>
          <p className="yh-line">{y.headline}</p>
          <Caption>Read through: {y.focus}</Caption>
        </div>
      </section>
      <div className="yv" style={{ paddingBottom: 0 }}><YearStrip c={y} /></div>
      <YearBody c={y} pay={v.owner && !v.paid ? (
        <YearPay product="year_full" targetId={v.id} price={rupees(PRICE.year)} title="All twelve months of your 2027"
          perks={["Month-by-month reading from your Gochar", "Every Shani, Guru, Rahu-Ketu shift and retrograde, dated", "Read through the lens you picked, shareable"]}
          description="Your 2027, full year" />
      ) : !v.owner ? (
        <section className="yv-sec"><Caption>This is {v.nick}&apos;s year.</Caption><BtnLink href="/" block glyph="↺">Read my own 2027</BtnLink></section>
      ) : null} />
      <div className="y-end">
        {v.owner && <ShareButton id={v.cosmicId} nick={v.nick} />}
        {v.owner && <BtnLink href={`/id/${v.cosmicId}/add`} variant="line" block glyph="+">Match 2027s with someone</BtnLink>}
        {v.owner && <BtnLink href={`/2027/new?c=${v.cosmicId}`} variant="text">Change my answers</BtnLink>}
      </div>
      <EntertainmentNote />
    </>
  );
}
