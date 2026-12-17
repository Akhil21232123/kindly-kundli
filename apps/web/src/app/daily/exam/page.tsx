/**
 * Exam-day planner (owner, 16 Dec): pick an exam date and city → that day's clean choghadiya windows (Rahu Kaal,
 * Yamaganda, Gulika and Bhadra already cut out by the engine), what to avoid, and, when the person has picked whose
 * Daily it is, the Tara Bala and Chandra Bala note for that day. Free; ties into the 30-day Daily pass.
 * Everything comes from the engine's day (GET /engage/day); nothing is computed here.
 */
import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { BtnLink, Caption, EntertainmentNote, Title } from "@/components/film";
import { ExamForm } from "@/components/growth/ExamForm";
import "@/components/engagement/daily.css";
import "@/components/growth/growth.css";
import { getServerUser } from "@/lib/auth-server";
import { at, ORD, span, subjectOf, type DayReport } from "@/lib/engagement/day";
import { dailyChoice, dailyPlace } from "@/lib/engagement/daily-choice";
import { dailyEntitlement } from "@/lib/engagement/daily-pass";
import { getDay } from "@/lib/engagement/server";
import { addDays, isDay, prettyDay, todayIST } from "@/lib/engagement/time";
import { DAILY_PASS_DAYS, PRICE_TEXT } from "@/lib/pricing";
import { anonId } from "@/lib/server";

export const metadata: Metadata = {
  title: "Exam-day best time",
  description: "Pick your exam date and city: the clean choghadiya windows that day, Rahu Kaal to avoid, and your Tara Bala and Chandra Bala. Free, from the real panchang.",
  alternates: { canonical: "/daily/exam" },
};

type P = { searchParams: Promise<{ date?: string; place?: string; city?: string }> };

export default function Page(p: P) {
  return (
    <main className="dk-wrap">
      <header className="dk-head">
        <p className="f-deva" lang="hi">परीक्षा मुहूर्त</p>
        <Title size="l">Exam-day <em>best time</em></Title>
        <p className="dk-lede">Pick the exam date and the city you&apos;ll be in. You get that day&apos;s clean windows to start (Rahu Kaal and the other bad slots already cut out), what to avoid, and how the day&apos;s Chandra and nakshatra sit with yours.</p>
      </header>
      <Suspense fallback={<CosmicLoader kind="page" overlay={false} label="Reading the panchang" />}><Exam {...p} /></Suspense>
      <EntertainmentNote />
    </main>
  );
}

const TARA_PLAIN: Record<string, string> = { best: "a very supportive star for you", good: "a supportive star for you", mixed: "a mixed star for you", tense: "a tense star for you" };
const CB_PLAIN: Record<string, string> = { good: "backs you well", neutral: "is neutral for you", weak: "gives you less support", chandrashtama: "is in your 8th (Chandrashtama): keep the morning calm and double-check details" };

async function Exam({ searchParams }: P) {
  await connection();
  const sp = await searchParams;
  const today = todayIST(), max = addDays(today, 365);
  const anon = await anonId(false);
  const choice = await dailyChoice(anon);
  const fallback = await dailyPlace(choice);
  const date = sp.date && isDay(sp.date) && sp.date >= today && sp.date <= max ? sp.date : null;
  const place = sp.place && /^\d{1,9}$/.test(sp.place) ? +sp.place : null;
  const city = place ? { id: place, label: (sp.city ?? "").slice(0, 60) || "Your city" } : null;
  let d: DayReport | null = null, failed = false;
  if (date) {
    try { d = await getDay(date, place ?? fallback.placeId, choice?.moon ?? null, choice?.nak ?? null); } catch (e) { console.error("exam day", e); failed = true; }
  }
  const user = d && choice ? await getServerUser().catch(() => null) : null;
  const ent = d && choice ? await dailyEntitlement(anon, user?.id ?? null, subjectOf(choice), date!) : null;
  const me = d?.personal;
  return (
    <>
      <ExamForm min={today} max={max} date={date} city={city} />
      {failed && <p className="hf-error" role="alert">Couldn&apos;t read that day right now. Try again in a moment.</p>}
      {d && (
        <section id="result" className="f-panel dk-meter" aria-label="Exam day">
          <Caption tone="bright">{prettyDay(d.date)} · {d.city.name} · {d.vara.name}</Caption>
          {d.best_window ? <>
            <h2 className="dk-h2">Best time to start: {span(d.best_window)}</h2>
            <p className="dk-muted">{d.best_window.name} choghadiya, the highest-ranked clean slot of the day.</p>
          </> : <h2 className="dk-h2">No fully clean daytime slot today: use the windows below.</h2>}
          {d.good_windows.length > 0 && <>
            <p className="dk-muted">All clean windows that day (if your reporting time is fixed, aim to start answering in one):</p>
            <ul className="ex-wins">
              {d.good_windows.map((w) => <li key={w.start} data-best={d!.best_window?.start === w.start || undefined}><b>{span(w)}</b><span>{w.name}</span></li>)}
            </ul>
          </>}
          <dl className="dk-facts">
            <div><dt>Avoid starting in</dt><dd>Rahu Kaal {span(d.kaal.rahu_kaal)}<small>also Yamaganda {span(d.kaal.yamaganda)} and Gulika {span(d.kaal.gulika)}</small></dd></div>
            {d.bhadra.length > 0 && <div><dt>Bhadra</dt><dd>{d.bhadra.map((b) => span(b)).join(", ")}<small>Vishti karana: avoid new starts</small></dd></div>}
            <div><dt>Sunrise</dt><dd>{d.sunrise.slice(0, 5)}<small>day windows count from local sunrise</small></dd></div>
            {me && <div><dt>Chandra Bala</dt><dd>That day&apos;s Chandra {CB_PLAIN[me.chandra_bala.quality]}<small>{ORD(me.chandra_bala.house)} from your {me.moon_rashi} Chandra{me.chandra_bala_later ? `; from ${at(me.chandra_bala_later.from)}: ${CB_PLAIN[me.chandra_bala_later.quality]}` : ""}</small></dd></div>}
            {me?.tara_bala && <div><dt>Tara Bala</dt><dd>{me.tara_bala.tara}: {TARA_PLAIN[me.tara_bala.quality] ?? me.tara_bala.meaning}<small>that day&apos;s nakshatra counted from your birth star{me.tara_bala_later ? `; from ${at(me.tara_bala_later.from)}: ${me.tara_bala_later.tara}` : ""}</small></dd></div>}
          </dl>
          {!choice && <p className="dk-muted">Want your own Tara Bala and Chandra Bala here? <a href="/daily">Pick whose Daily it is</a>, then come back.</p>}
          <p className="dk-muted dk-small">Prepare well either way: a good window helps you start calm, it doesn&apos;t replace the studying.</p>
        </section>
      )}
      {d && choice && !ent && (
        <section className="f-panel" aria-label="Exam season">
          <h2 className="dk-h2">Exam season?</h2>
          <p className="dk-muted">The {DAILY_PASS_DAYS}-day Daily pass ({PRICE_TEXT.dailyPass}, one-time, no auto-debit) opens the full day report every day for {DAILY_PASS_DAYS} days{choice.who ? ` for ${choice.who}` : ""}: hour-by-hour windows, do&apos;s and don&apos;ts, people and a remedy. It starts the day you buy.</p>
          <BtnLink href="/daily" block glyph="→">See the Daily pass</BtnLink>
        </section>
      )}
      {d && ent && <Caption>Your Daily pass is active until {prettyDay(ent.until)}: the full report for each day is on <a href="/daily">Daily Kalesh</a>.</Caption>}
    </>
  );
}
