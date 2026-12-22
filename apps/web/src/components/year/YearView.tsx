/** The 2027 reading (server-safe). Free: theme, shape of the year, best/toughest month, Shani, dashas, key dates. */
import type { ReactNode } from "react";
import { Caption, Title } from "@/components/film";
import type { MonthOut, YearFree, YearFull } from "@/lib/year/compose";
import { Fold, ReadMore, splitFirst } from "@/components/ux/ReadMore";
import { Lock, YearAreas } from "./YearAreas";
import { LockedSealButton } from "@/components/pay/LockedSeal";
import { PRICE_TEXT } from "@/lib/pricing";

const RANK: Record<string, number> = { heavy: 0, testing: 1, mixed: 2, good: 3, strong: 4 };
const fmt = (iso: string) => { const d = new Date(iso + "T00:00:00Z"); return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }); };

export function YearStrip({ c }: { c: YearFree }) {
  return (
    <figure className="ys" aria-label="The shape of your year ahead, month by month">
      <svg viewBox="0 0 360 120" role="img" aria-hidden="true">
        <polyline fill="none" stroke="rgba(237,233,225,.35)" strokeWidth="1" points={c.strip.map((m, i) => `${15 + i * 30},${100 - RANK[m.band] * 20}`).join(" ")} />
        {c.strip.map((m, i) => {
          const x = 15 + i * 30, y = 100 - RANK[m.band] * 20, best = m.month === c.best.month, tough = m.month === c.toughest.month;
          return (
            <g key={m.month}>
              <circle cx={x} cy={y} r={best ? 4.5 : 2.6} fill={best ? "#D8B56A" : tough ? "#D9532F" : "#EDE9E1"} />
              {best && <circle cx={x} cy={y} r={9} fill="none" stroke="#D8B56A" strokeWidth=".8" />}
              <text x={x} y={116} textAnchor="middle" className="ys-m">{"JFMAMJJASOND"[i]}</text>
            </g>
          );
        })}
      </svg>
      <figcaption className="f-cap">The shape of your year · <span style={{ color: "var(--amber-400)" }}>●</span> best · <span style={{ color: "var(--pink-400)" }}>●</span> toughest</figcaption>
    </figure>
  );
}

const tone = (band: string) => (band === "heavy" || band === "testing" ? "sindoor" : "bright");

/** A paid month in detail: what's happening, the area it lights up, do / avoid, good days, the running periods, the why. */
function Month({ m, tag, full }: { m: MonthOut; tag?: ReactNode; full?: boolean }) {
  const facts = <ul className="yv-facts" aria-label={`What drives ${m.name}`}>{m.facts.map((f) => <li key={f}>{f}</li>)}</ul>;
  const [lead, rest] = splitFirst(m.line || m.hook);
  const more = rest || m.area || m.shani || m.goodDays || m.period || m.dates.length > 0 || m.facts.length > 0;
  return (
    <article className="ym">
      <div className="ym-h"><Title size="m" as="h3">{m.name}</Title><Caption tone={tone(m.band)}>{tag ?? m.word}</Caption></div>
      {m.line || m.hook ? <p>{lead}</p> : facts}
      {m.do && (
        <dl className="ym-do">
          <div><dt>Do</dt><dd>{m.do}</dd></div>
          <div><dt>Avoid</dt><dd>{m.avoid}</dd></div>
        </dl>
      )}
      {full && more && (
        <ReadMore>
          {rest && <p>{rest}</p>}
          {m.area && <p className="ym-focus"><span className="f-cap">Lit up this month</span>{m.area}</p>}
          {m.shani && <p className="ym-shani">{m.shani}</p>}
          {m.goodDays && <p className="ym-focus"><span className="f-cap">Good days</span>{m.goodDays}</p>}
          {m.period && <p className="f-cap ym-period">Running: {m.period}</p>}
          {m.dates.length > 0 && <ul className="ym-dates">{m.dates.map((d) => <li key={d} className="f-cap">{d}</li>)}</ul>}
          {(m.line || m.hook) && m.facts.length > 0 && <details className="ya-why"><summary>Why: the planets behind {m.name}</summary>{facts}</details>}
        </ReadMore>
      )}
    </article>
  );
}

/** Free view: a few months as one-line hooks (this month, next, best, toughest); the detail is in the full report. */
function MonthPeeks({ c }: { c: YearFree }) {
  const line = (p: YearFree["peek"][number]) => (p.month === c.best.month && c.best.line) || (p.month === c.toughest.month && c.toughest.line) || p.line;
  return (
    <section className="yv-sec">
      <Caption tone="bright">Your months, a first look</Caption>
      {c.peek.map((p) => (
        <article key={p.month} className="ym ym--peek">
          <div className="ym-h"><Title size="m" as="h3">{p.name}</Title><Caption tone={tone(p.band)}>{p.tags.join(" · ")}</Caption></div>
          <p>{line(p)}</p>
          <LockedSealButton module="year" sku="year_detail" section={`month_${p.month}`} price={PRICE_TEXT.year} className="ya-lockline"
            label={`Unlock ${p.name} in full for ${PRICE_TEXT.year}`}><Lock /><span>Do, avoid and good days for {p.name}: in the full year · <b>{PRICE_TEXT.year}</b></span></LockedSealButton>
        </article>
      ))}
    </section>
  );
}

/** The paid twelve months (AI words, or each month's computed drivers). */
export function YearMonths({ c }: { c: YearFull }) {
  return (
    <section className="yv-sec">
      <Caption tone="bright">All twelve months</Caption>
      {c.months.map((m) => <Month key={m.month} m={m} full />)}
    </section>
  );
}

/** `months` / `areas`: the page's streamed slots for the paid parts (each behind its own loader). */
export function YearBody({ c, pay, months, areas }: { c: YearFree | YearFull; pay?: ReactNode; months?: ReactNode; areas?: ReactNode }) {
  const full = "months" in c;
  return (
    <div className="yv">
      {areas ?? <YearAreas c={c} />}

      <section className="yv-sec">
        <Fold title="Your periods (dasha)" hint={`${c.dasha.length} periods`}>
          <ul className="yv-dasha">
            {c.dasha.map((d, i) => <li key={`${d.maha}-${d.antar}-${i}`}><span className="yv-g">{d.maha} Mahadasha · {d.antar} Antardasha</span>{d.from && <span className="f-cap">{fmt(d.from)} → {fmt(d.to)}</span>}</li>)}
          </ul>
          {c.approximateDasha && <p className="f-cap">Birth time unknown, so period dates can shift by a few weeks.</p>}
        </Fold>
        <Fold title="The slow grahas for you" hint={`from your Chandra in ${c.moon.rashi}`}>
          {c.themes.map((t) => (
            <div key={t.graha} className="yv-theme">
              <p className="yv-g">{t.hi}<span className="f-cap" data-good={t.good || undefined}>{t.good ? "Favourable" : "Testing"}</span></p>
              <p className="yv-area">{t.area}</p>
              <p>{t.line ?? t.fact}</p>
            </div>
          ))}
        </Fold>
        {c.keyDates.length > 0 && (
          <Fold title="Dates to save" hint={`${c.keyDates.length} dates`}>
            <ul className="yv-keys">{c.keyDates.map((k) => <li key={k}>{k}</li>)}</ul>
          </Fold>
        )}
      </section>

      {c.shani && <section className="yv-sec yv-shani"><Caption tone="sindoor">Shani check</Caption><p>{c.shani}</p></section>}

      {full ? (
        <section className="yv-sec">
          <Month m={c.best} tag="Your best month" full />
          <Month m={c.toughest} tag="Your toughest month" full />
        </section>
      ) : <MonthPeeks c={c} />}

      {full ? months ?? <YearMonths c={c as YearFull} /> : pay}
    </div>
  );
}
