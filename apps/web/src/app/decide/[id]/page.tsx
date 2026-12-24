import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { NextStep } from "@/components/ux/NextStep";
import { connection } from "next/server";
import { RowPay } from "@/components/ask/RowPay";
import { SealDivider } from "@/components/pay/LockedSeal";
import { DecideOutline, DecideView, StrengthChip } from "@/components/ask/views";
import { SavePrompt } from "@/components/cosmic/SignupGate";
import { BtnLink, Caption, EntertainmentNote, Title } from "@/components/film";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { fallbackDecide, SECTION_TOPICS, span, STRENGTH_WORD } from "@/lib/ask/lines";
import { decideTeaser, getDecision, isOwner, type DecisionRow } from "@/lib/ask/server";
import { getCosmicId } from "@/lib/cosmic";
import { ID_RE } from "@/lib/features/input";
import { PRICE_DEEP_TEXT } from "@/lib/pricing";
import { generateDecideCopy, within } from "@/lib/writer/ask";

// Private page: never indexed, never in the sitemap; the share card is the generic site card.
export const metadata: Metadata = { title: "Big Decisions report", robots: { index: false, follow: false } };
type P = { params: Promise<{ id: string }> };

export default function Page({ params }: P) {
  return <Suspense fallback={<main className="contents"><CosmicLoader kind="decide" overlay={false} /></main>}><Report params={params} /></Suspense>;
}

async function Report({ params }: P) {
  await connection();
  const { id } = await params;
  if (!ID_RE.test(id)) notFound();
  const row = await getDecision(id);
  if (!row) notFound();
  if (!(await isOwner(row))) return <Private />;
  const c = await getCosmicId(row.cosmic_id);
  const t = decideTeaser(row.data);
  return (
    <main className="ak-res duo">
      <header className="ak-res-h duo-head">
        <Caption tone="bright">{c?.nick ? `${c.nick} · ` : ""}{span(row.data.window)}</Caption>
        <Title size="l" as="h1">Big Decisions</Title>
        {!t.time_known && <p className="ak-note">Birth time not given: houses are read from your Chandra, which is less exact.</p>}
      </header>
      {!row.paid && (
        <section className="ak-teaser" aria-label="Preview from your chart">
          <Caption>Two true lines from your chart</Caption>
          {t.hooks.map((h, i) => <p key={h} className={i === 0 ? "ak-hook hook-lead" : "ak-hook"}>{h}</p>)}
        </section>
      )}
      {row.paid ? (
        <Suspense fallback={<CosmicLoader kind="decide" overlay={false} note="Writing your report from your computed chart facts. The longest part takes about a minute." />}><Full row={row} /></Suspense>
      ) : (
        <>
          <SealDivider>The full report is sealed</SealDivider>
          <DecideOutline />
          <div id="unlock">
            <RowPay product="decide_report" targetId={row.id} price={PRICE_DEEP_TEXT.decide} title="Open your Big Decisions report"
              perks={["Career path, and whether your chart leans to a job or a business", "Studies, higher education and studying abroad", "Relationships and the supportive windows for marriage talks", "Money habits and earning windows, where to live, travel abroad", "Your best months for big moves in the next 24, and simple remedies"]}
              description="Big Decisions report" cta="Open my report" unlockNote="Opening your report: seven sections over 24 months." />
          </div>
        </>
      )}
      <div className="ak-end">
        <BtnLink href="/ask" variant="line" block glyph="+">Ask one specific question</BtnLink>
        <SavePrompt what="your report" />
      </div>
      {row.paid && <NextStep from="decide" reportId={row.id} />}
      <EntertainmentNote />
    </main>
  );
}

async function Full({ row }: { row: DecisionRow }) {
  const ai = await within(generateDecideCopy(row), 75_000);
  const base = fallbackDecide(row.data);
  const chips = Object.fromEntries(Object.entries(SECTION_TOPICS).map(([k, ts]) => [k, ts.map((x) => {
    const r = row.data.sections[x];
    return <span key={x} className="dk-chip">{r.title}<StrengthChip s={r.strength} label={STRENGTH_WORD[r.strength]} /></span>;
  })]));
  return <DecideView overview={ai?.overview ?? null} sections={{ ...base, ...(ai?.sections ?? {}) }} chips={chips} ai={!!ai} />;
}

function Private() {
  return (
    <main className="ak-res">
      <Title size="m">This report is private.</Title>
      <p className="ak-sub">Only the person who opened it can read it. If it&apos;s yours, sign in with the account you used.</p>
      <BtnLink href="/decide" block glyph="→">Open my own report</BtnLink>
    </main>
  );
}
