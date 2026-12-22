import type { Metadata } from "next";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { NextStep } from "@/components/ux/NextStep";
import { connection } from "next/server";
import { BtnLink, EntertainmentNote } from "@/components/film";
import { IdCard } from "@/components/cosmic/IdCard";
import { KundliSection } from "@/components/kundli/Kundli";
import { ShareButton } from "@/components/cosmic/HomeFilm";
import { StillSky } from "@/components/cosmic/StillSky";
import { EditSky } from "@/components/cosmic/EditSky";
import { SavePrompt } from "@/components/cosmic/SignupGate";
import { getCosmicId, idView } from "@/lib/cosmic";
import { readingWithin } from "@/lib/writer/id";
import { ID_RE } from "@/lib/features/input";
import { anonId } from "@/lib/server";
import { CrushSend } from "@/components/growth/CrushSend";
import { INVITES_PER_DAY, myCrushes } from "@/lib/crush";
import { getServerUser } from "@/lib/auth-server";

type P = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { id } = await params;
  const row = ID_RE.test(id) ? await getCosmicId(id) : null;
  if (!row) return { title: "Sky not found", robots: { index: false } };
  const m = row.chart.moon;
  return {
    title: `${row.nick}'s sky · born under ${m.nakshatra}`,
    description: `${row.nick}'s Rashi Patra: Chandra in ${m.rashi}, ${m.nakshatra} nakshatra. Rewind your own birth-night sky on AstroApocalypse.`,
    robots: { index: false },
  };
}

export default function Page({ params }: P) {
  return <Suspense fallback={<CosmicLoader kind="page" overlay={false} label="Reading your chart" />}><IdPage params={params} /></Suspense>;
}

async function IdPage({ params }: P) {
  await connection();
  const { id } = await params;
  if (!ID_RE.test(id)) notFound();
  const row = await getCosmicId(id);
  if (!row) notFound();
  // the AI reading is written on first open, behind this page's loader (a cached one is instant); a recent failure
  // gets one short retry, then the chart shows as labelled facts
  const reading = await readingWithin(row, row.copy?.aiError ? 3000 : 9000);
  if (reading) row.copy = { ...(row.copy ?? {}), reading, ai: true };
  const anon = await anonId(false);
  const v = await idView(row, anon);
  const crushes = v.owner ? await myCrushes(anon, (await getServerUser().catch(() => null))?.id ?? null, v.id) : [];
  const inp = "birth_date" in row.input ? row.input : null; // owner only below; purged after 30 days
  return (
    <main className="contents">
      <div className="f-scene">
        <StillSky sky={v.sky} lift={1} deg={v.owner} />
        <div className="hf-card-bg" />
        <div className="f-scene__ui">
          <div className="hf-card f-in">
            <IdCard v={v} actions={v.owner ? <>
              <BtnLink href={`/forecast/new?c=${v.id}`} block glyph="→">See your year ahead</BtnLink>
              <BtnLink href={`/id/${v.id}/add`} variant="line" block glyph="+">Match with someone</BtnLink>
              <CrushSend from={v.id} items={crushes} perDay={INVITES_PER_DAY} />
              <BtnLink href={`/group?sky=${v.id}`} variant="line" block glyph="◎">Make a friend group chart</BtnLink>
              <a className="f-btn f-btn--text" href="#kd-t"><span>See my full kundli ↓</span></a>
              <ShareButton id={v.id} nick={v.nick} />
              <SavePrompt what="your sky" />
              <EditSky nick={v.nick} dob={inp?.birth_date ?? null} time={inp?.birth_time ?? null} city={inp?.place_name ? { id: inp.place_id, label: inp.place_name } : null} />
            </> : <>
              <BtnLink href={`/v/${v.id}`} block glyph="→">Match your sky with {v.nick}</BtnLink>
              <BtnLink href="/?start=1" variant="line" block glyph="↺">Make my own kundli</BtnLink>
            </>} />
          </div>
        </div>
      </div>
      {v.kundli && <KundliSection k={v.kundli} id={v.id} />}
      {v.owner && <div style={{ padding: "0 16px 32px" }}><NextStep from="chart" reportId={v.id} /></div>}
      <EntertainmentNote />
    </main>
  );
}
