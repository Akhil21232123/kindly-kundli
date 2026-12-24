import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { NextStep } from "@/components/ux/NextStep";
import { connection } from "next/server";
import { RowPay } from "@/components/ask/RowPay";
import { SealDivider } from "@/components/pay/LockedSeal";
import { AnswerView, AskTeaserCard, LockedOutline } from "@/components/ask/views";
import { SavePrompt } from "@/components/cosmic/SignupGate";
import { BtnLink, Caption, EntertainmentNote, Title } from "@/components/film";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { fallbackAnswer } from "@/lib/ask/lines";
import { askTeaser, getQuestion, isOwner, type QuestionRow } from "@/lib/ask/server";
import { TOPIC_TITLE } from "@/lib/ask/topics";
import { getCosmicId } from "@/lib/cosmic";
import { ID_RE } from "@/lib/features/input";
import { PRICE_DEEP_TEXT } from "@/lib/pricing";
import { generateAskAnswer, within } from "@/lib/writer/ask";

// Private page: never indexed, never in the sitemap, and the share card is the generic site card (no question text).
export const metadata: Metadata = { title: "Your question", robots: { index: false, follow: false } };
type P = { params: Promise<{ id: string }> };

export default function Page({ params }: P) {
  return <Suspense fallback={<main className="contents"><CosmicLoader kind="ask" overlay={false} /></main>}><Question params={params} /></Suspense>;
}

const OUTLINE = ["The short answer, first", "Why your chart says it: house lords, karakas, dasha, Gochar", "Your best months in the next twelve, and the slower ones", "What to do and what to avoid", "One honest caveat"];

async function Question({ params }: P) {
  await connection();
  const { id } = await params;
  if (!ID_RE.test(id)) notFound();
  const row = await getQuestion(id);
  if (!row) notFound();
  if (!(await isOwner(row))) return <Private />;
  const c = await getCosmicId(row.cosmic_id);
  const t = askTeaser(row.data);
  return (
    <main className="ak-res duo">
      <div className="duo-head ak-side">
        <header className="ak-res-h">
          <Caption tone="bright">{c?.nick ? `${c.nick}'s question · ` : ""}{TOPIC_TITLE[row.topic]}</Caption>
          <Title size="m" as="h1"><span className="ak-q">&ldquo;{row.question}&rdquo;</span></Title>
        </header>
        <AskTeaserCard label={t.label} strength={t.strength} means={t.means} hook={t.hook} timeKnown={t.time_known} />
      </div>
      {row.paid ? (
        <Suspense fallback={<CosmicLoader kind="ask" overlay={false} note="Writing your answer from your computed chart facts." />}><Answer row={row} /></Suspense>
      ) : (
        <>
          <SealDivider>The full answer is sealed</SealDivider>
          <LockedOutline items={OUTLINE} />
          <div id="unlock">
            <RowPay product="ask_question" targetId={row.id} price={PRICE_DEEP_TEXT.ask} title="Open your full answer"
              perks={["The short answer to your question, first", "The exact planets, houses and dasha behind it, explained simply", "Your best and slower months in the next twelve", "What to do and what to avoid, tied to your months"]}
              description="Ask one question" cta="Open my answer" unlockNote="Opening your answer: your houses, dasha and twelve months." />
          </div>
        </>
      )}
      <div className="ak-end">
        <BtnLink href={`/ask?c=${row.cosmic_id}`} variant="line" block glyph="+">Ask another question</BtnLink>
        {!row.paid && <BtnLink href="/decide" variant="text">Facing several big choices? The Big Decisions report</BtnLink>}
        <SavePrompt what="your question" />
      </div>
      {row.paid && <NextStep from="ask" reportId={row.id} />}
      <EntertainmentNote />
    </main>
  );
}

async function Answer({ row }: { row: QuestionRow }) {
  const ai = await within(generateAskAnswer(row), 45_000);
  return <AnswerView a={ai ?? fallbackAnswer(row.data)} ai={!!ai} />;
}

function Private() {
  return (
    <main className="ak-res">
      <Title size="m">This question is private.</Title>
      <p className="ak-sub">Only the person who asked it can open it. If it&apos;s yours, sign in with the account you used.</p>
      <BtnLink href="/ask" block glyph="→">Ask my own question</BtnLink>
    </main>
  );
}
