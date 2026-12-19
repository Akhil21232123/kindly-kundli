import type { Metadata } from "next";
import { NextStep } from "@/components/ux/NextStep";
import { CountUp } from "@/components/depth/CountUp";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { io } from "next/cache";
import { Suspense } from "react";
import CheckinButton from "@/components/engagement/CheckinButton";
import RashiSetup from "@/components/engagement/RashiSetup";
import { DailyTomorrow } from "@/components/engagement/DailyTomorrow";
import { DailyCity } from "@/components/engagement/DailyCity";
import { DailyPay } from "@/components/engagement/DailyPay";
import { DailyReport } from "@/components/engagement/DailyReport";
import { ShareKit } from "@/components/share/ShareKit";
import { BtnLink, Title } from "@/components/film";
import "@/components/engagement/daily.css";
import { RASHIS } from "@/lib/engagement/archetype";
import { at, hm, ORD, REPORT_SECTIONS, span, subjectOf, type DayReport } from "@/lib/engagement/day";
import { forecast, type Forecast } from "@/lib/engagement/forecast";
import { getStreak } from "@/lib/engagement/progress";
import { getDay, getTransits } from "@/lib/engagement/server";
import { dailyPlace, shownDailyChoice } from "@/lib/engagement/daily-choice";
import { dailyEntitlement } from "@/lib/engagement/daily-pass";
import { DailyWho } from "@/components/engagement/DailyWho";
import { getServerUser } from "@/lib/auth-server";
import { listMySkies } from "@/lib/cosmic";
import { indianText } from "@/lib/indian";
import { DAILY_PASS_DAYS, PRICE_TEXT } from "@/lib/pricing";
import { addDays, prettyDay, todayIST } from "@/lib/engagement/time";
import { anonId } from "@/lib/server";
import { aiAvailable } from "@/lib/writer/ai";
import { dailyCopy, dailyReportCopy } from "@/lib/writer/daily";
import { reportKey } from "@/lib/writer/daily-report";
import { DailyExplainer } from "@/components/seo/explainers";

type Props = { searchParams: Promise<{ rashi?: string }> };

export const metadata: Metadata = {
  title: "Daily Kalesh: today's rashifal, Rahu Kaal, choghadiya",
  description: "Free daily forecast from the real panchang and sidereal transits for your Chandra rashi and city: kalesh meter, Rahu Kaal, Yamaganda, the best choghadiya and Abhijit, who to avoid and who to call.",
  alternates: { canonical: "/daily" },
};

const tone = (k: number) => (k >= 75 ? "var(--pink-500)" : k >= 50 ? "var(--amber-400)" : "var(--trust-500)");

/** The day for this city; an unknown / stale city id falls back to New Delhi instead of breaking the page. */
async function dayFor(day: string, placeId: number | null, moon: number, nak: number | null): Promise<{ d: DayReport | null; placeId: number | null }> {
  try { return { d: await getDay(day, placeId, moon, nak), placeId }; }
  catch (e) {
    // an engine without /engage/day yet (deploy order) or a hiccup: the free meter still renders, the rest waits
    if (placeId == null) { console.error("daily day", e); return { d: null, placeId: null }; }
    return dayFor(day, null, moon, nak);
  }
}

async function Daily({ searchParams }: Props) {
  await io();
  const sp = await searchParams;
  const anon = await anonId(false);
  const user = await getServerUser();
  const skies = (await listMySkies(anon, user?.id ?? null)).map((k) => ({ id: k.id, nick: k.nick, rashi: k.rashi }));
  // returning visitor with saved skies but no explicit choice: straight to a day, from their first sky (usually their own;
  // newer ones are often people they added). The pill at the top switches. Same rule as the pay route.
  const choice = await shownDailyChoice(anon, user?.id ?? null, skies);
  const day = todayIST();
  const shared = sp.rashi && RASHIS.includes(sp.rashi) ? RASHIS.indexOf(sp.rashi) : null;
  const mine = choice?.moon ?? null;
  const moon = shared ?? mine;

  // First visit (no saved sky, no choice): birth details → "Decode my day"; never a forecast for a rashi nobody chose.
  if (moon === null) {
    return (
      <div className="dk-wrap duo">
        <header className="dk-head duo-head">
          <p className="f-deva" lang="hi">रोज़ का कलेश</p>
          <Title size="l">Decode <em>your day.</em></Title>
          <p className="dk-lede">Today&apos;s real panchang and sky, read from your Chandra: one meter, one line, Rahu Kaal, your best window and who to avoid. Free, every day.</p>
        </header>
        <section className="f-panel dk-setup" aria-label="Your birth details">
          <RashiSetup />
        </section>
        <a href="/daily/exam" className="me-row dk-exam"><b>Exam coming up? Find your best time</b><span>Free · any date, your city →</span></a>
      </div>
    );
  }

  const isMine = mine === moon && !!choice;
  const nak = isMine ? choice?.nak ?? null : null;
  const place = await dailyPlace(isMine ? choice : null);
  const [t, streak, { d, placeId }, ent] = await Promise.all([
    getTransits(day), anon ? getStreak(anon) : null, dayFor(day, place.placeId, moon, nak),
    isMine && choice ? dailyEntitlement(anon, user?.id ?? null, subjectOf(choice), day) : null,
  ]);
  const f = forecast(moon, day, t, nak, isMine ? choice?.bav ?? null : null);
  const c = tone(f.kalesh);
  const who = isMine && choice?.who ? choice.who : `${f.rashi} Chandra`;
  const fallbackCity = isMine && choice?.birthPlace ? "the birth city" : "New Delhi";
  const me = d?.personal;

  return (
    <div className="dk-wrap duo">
      <div className="duo-head dk-side">
      <header className="dk-head">
        {isMine && <DailyWho label={choice?.who ? `${choice.who} (${f.rashi})` : `${f.rashi} Chandra`} skies={skies} current={choice?.skyId ?? null} />}
        <p className="dk-date"><span className="f-deva" lang="hi">रोज़ का कलेश</span> · {prettyDay(day)}</p>
        <Title size="l">{f.rashi} <em>Chandra</em></Title>
        {d && <div className="dk-chips"><DailyCity name={d.city.name} picked={place.source === "picked" && placeId !== null} fallback={fallbackCity} /></div>}
        <p className="dk-muted">Chandra is in {f.moonTransit.rashi} today{f.moonTransit.nakshatra ? ` (${f.moonTransit.nakshatra} nakshatra)` : ""}{d ? ` · ${d.vara.name}, ${d.tithi.paksha} ${d.tithi.name}` : ""}</p>
      </header>

      <section className="f-panel dk-meter" style={{ ["--dk" as string]: c }}>
        <div className="dk-num"><CountUp to={f.kalesh} /><small>%</small></div>
        <p className="dk-band">{f.meter.label}</p>
        <div className="dk-bar" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={f.kalesh} aria-label={`Kalesh meter ${f.kalesh}%: ${f.meter.label}`}><i style={{ width: `${f.kalesh}%` }} /></div>
        {/* the page never waits on the AI: the line streams in (a short "reading" status, not a pre-written line that
            then changes); without AI, or if it fails, the computed headline is the line */}
        <Suspense fallback={aiAvailable()
          ? <p className="yh-line yh-line--wait dk-wait" role="status"><span className="idc-dots" aria-hidden="true"><i /><i /><i /></span>Reading today&apos;s sky…</p>
          : <p className="dk-quote">{f.oneLiner}</p>}><DailyLine f={f} /></Suspense>
        <dl className="dk-facts">
          <div><dt>Go easy on</dt><dd>{f.avoid.rashi} Chandra people<small>their touchy day (Chandrashtama)</small></dd></div>
          <div><dt>Team up with</dt><dd>{f.vibe.rashi} Chandra people<small>Chandra in their 11th: a giving day</small></dd></div>
          {d && <>
            <div><dt>Rahu Kaal · {d.city.name}</dt><dd>{span(d.kaal.rahu_kaal)}<small>don&apos;t start new things</small></dd></div>
            {d.best_window && <div><dt>Best window to start</dt><dd>{span(d.best_window)}<small>{d.best_window.name} choghadiya, a good time slot</small></dd></div>}
            <div><dt>Colour of the day</dt><dd><span className="dr-swatch"><i style={{ background: d.vara.hex }} aria-hidden="true" />{d.vara.colour}</span><small>{indianText(d.vara.lord)}, lord of {d.vara.name}</small></dd></div>
            <div><dt>Direction</dt><dd>Don&apos;t set out {d.disha_shool.direction.toLowerCase()}<small>Disha Shool · fine: {d.disha_shool.free.join(", ")}</small></dd></div>
          </>}
        </dl>
      </section>
      </div>

      {!d ? null : ent ? (
        <section className="dk-full" aria-label="Full day report">
          <header className="dk-full__head">
            <p className="f-cap">Full day report · {who}</p>
            <p className="dk-muted dk-small">{ent.product === "daily_pass30" ? `Pass active until ${prettyDay(ent.until)}.` : "Opened for today."} Computed for {d.city.name}.</p>
          </header>
          <Suspense fallback={<DailyReport d={d} f={f} copy={null} pending={aiAvailable()} />}>
            <ReportAI d={d} f={f} k={reportKey(day, f.rashi, nak, placeId)} />
          </Suspense>
        </section>
      ) : isMine ? (
        <>
        <DailyHooks d={d} />
        <DailyPay who={who} sections={REPORT_SECTIONS} until={prettyDay(addDays(day, DAILY_PASS_DAYS - 1))}
          prices={{ day: PRICE_TEXT.dailyDay, pass: PRICE_TEXT.dailyPass, passSeparate: PRICE_TEXT.dailyPassSeparate, passDays: DAILY_PASS_DAYS }} />
        </>
      ) : null}

      <section className="dk-actions">
        {isMine ? <CheckinButton done={!!streak?.activeToday} streak={streak?.current ?? 0} /> : <BtnLink href="/daily" block glyph="→">Get my own forecast</BtnLink>}
        <ShareKit quiet card={`/api/daily/card?rashi=${f.rashi}&date=${day}`} path={`/daily?rashi=${f.rashi}`} surface="daily"
          text={`${f.rashi} Chandra kalesh meter today: ${f.kalesh}%. Check yours:`} />
      </section>

      {d && ent && <NextStep from="daily" reportId={"daily" + day.replace(/-/g, "")} />}

      <DailyTomorrow moon={moon} day={day} />

      <a href="/daily/exam" className="me-row dk-exam"><b>Exam coming up? Find your best time</b><span>Free · any date, your city →</span></a>

      <details className="dk-why">
        <summary>Why today? The panchang and transits</summary>
        <ul>
          {f.factors.length ? f.factors.map((x) => <li key={x.key + x.label} data-hot={x.weight > 0 || undefined}>{x.label}</li>) : <li>No major transit pressure on this Chandra today.</li>}
          {f.retro.length > 0 && <li>Vakri (moving backwards) today: {f.retro.join(", ")}</li>}
          {me && <li>Chandra Bala (how much today&apos;s Chandra backs you): today&apos;s Chandra is {ORD(me.chandra_bala.house)} from a {me.moon_rashi} Chandra ({me.chandra_bala.quality === "chandrashtama" ? "Chandrashtama" : me.chandra_bala.quality}){me.chandra_bala_later ? `; from ${at(me.chandra_bala_later.from)} it is ${ORD(me.chandra_bala_later.house)} (${me.chandra_bala_later.quality})` : ""}</li>}
          {me?.tara_bala && <li>Tara Bala (today&apos;s star counted from your birth star): {me.tara_bala.tara}, the {ORD(me.tara_bala.index + 1)} tara ({me.tara_bala.meaning}){me.tara_bala_later ? `; from ${at(me.tara_bala_later.from)}, ${me.tara_bala_later.tara}` : ""}</li>}
        </ul>
        {d && <dl className="dr-kv">
          <div><dt>Sunrise · sunset</dt><dd>{hm(d.sunrise)} · {hm(d.sunset)} ({d.city.name})</dd></div>
          <div><dt>Vara</dt><dd>{d.vara.name}, ruled by {indianText(d.vara.lord)} ({d.vara.nature})</dd></div>
          <div><dt>Tithi</dt><dd>{d.tithi.paksha} {d.tithi.name} · {d.tithi.class} tithi{d.tithi.ends ? `, until ${at(d.tithi.ends)}, then ${d.tithi.next?.name}` : ""}</dd></div>
          <div><dt>Nakshatra</dt><dd>{d.nakshatra.name} pada {d.nakshatra.pada} · {d.nakshatra.label}{d.nakshatra.ends && d.nakshatra.next ? `, until ${at(d.nakshatra.ends)}, then ${d.nakshatra.next.name}` : ""}</dd></div>
          <div><dt>Yoga</dt><dd>{d.yoga.name}{d.yoga.inauspicious ? " (inauspicious)" : ""}{d.yoga.ends && d.yoga.next ? `, until ${at(d.yoga.ends)}, then ${d.yoga.next.name}` : ""}</dd></div>
          <div><dt>Karana</dt><dd>{d.karanas.filter((k) => !k.starts_next_day).map((k) => `${k.name}${k.vishti ? " (Bhadra)" : ""} until ${hm(k.end)}${k.next_day ? " (tomorrow)" : ""}`).join(" · ")}</dd></div>
          <div><dt>Rahu Kaal</dt><dd>{span(d.kaal.rahu_kaal)}</dd></div>
          <div><dt>Yamaganda · Gulika</dt><dd>{span(d.kaal.yamaganda)} · {span(d.kaal.gulika)}</dd></div>
          <div><dt>Abhijit Muhurta</dt><dd>{d.abhijit.valid ? span(d.abhijit) : "not used on Budhavara"}</dd></div>
          <div><dt>Disha Shool</dt><dd>{d.disha_shool.direction} · remedy: {d.disha_shool.remedy}</dd></div>
          {(d.ingress.length > 0 || d.stations.length > 0) && <div><dt>Slow grahas today</dt><dd>{[...d.ingress.map((x) => `${indianText(x.graha)} enters ${x.to}`), ...d.stations.map((x) => `${indianText(x.graha)} turns ${x.turns === "retrograde" ? "vakri" : "direct"}`)].join(" · ")}</dd></div>}
        </dl>}
        <p className="dk-muted dk-small">Panchang at sunrise in {d?.city.name ?? "New Delhi"}, Drik Ganita, sidereal (Lahiri). Transits for the meter at 06:00 IST, houses counted from the Chandra.</p>
      </details>
    </div>
  );
}

const COUNT = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight"];
/**
 * Free teasers for the paid day report, from the same computed day: the other clean choghadiya windows (names only;
 * their times and what each suits are in the report) and what today's nakshatra is classically good for.
 */
function DailyHooks({ d }: { d: DayReport }) {
  const others = d.good_windows.filter((w) => !d.best_window || w.start !== d.best_window.start);
  const names = [...new Set(others.map((w) => w.name))];
  const n = d.nakshatra;
  const hooks = [
    others.length ? `Besides the best window, today has ${COUNT[others.length] ?? others.length} more clean choghadiya slot${others.length === 1 ? "" : "s"} (${names.join(", ")}). The hour-by-hour plan gives each one's time and what it suits${names.includes("Labh") ? ": Labh is the one for deals and money talks" : ""}.` : null,
    n.good_for.length ? `Today's nakshatra, ${n.name}, is a ${n.label} star, classically good for ${n.good_for[0]}. Your Do and Avoid lists fit the rest of it to your hours and your Chandra.` : null,
  ].filter((x): x is string => !!x);
  if (!hooks.length) return null;
  return (
    <section className="dk-hooks" aria-label="In today's full report">
      {hooks.map((h) => <p key={h}>{h}</p>)}
    </section>
  );
}

async function DailyLine({ f }: { f: Forecast }) {
  const ai = await dailyCopy(f, 6000).catch(() => null);
  return (
    <>
      <p className="dk-quote">{ai?.line ?? f.oneLiner}</p>
      {ai?.tip && <p className="dk-move"><b>Today&apos;s move</b> {ai.tip}</p>}
    </>
  );
}

async function ReportAI({ d, f, k }: { d: DayReport; f: Forecast; k: string }) {
  const copy = await dailyReportCopy(k, d, f).catch(() => null);
  return <DailyReport d={d} f={f} copy={copy} />;
}

export default function DailyPage(props: Props) {
  return (
    <main className="f-grain flex-1">
      <Suspense fallback={<CosmicLoader kind="daily" overlay={false} />}>
        <Daily {...props} />
      </Suspense>
      <DailyExplainer />
      <p className="f-cap f-note ai-foot">Computed from the real panchang and Gochar for the details you entered, written with AI help. AI can make mistakes, so please double-check anything important.</p>
    </main>
  );
}
