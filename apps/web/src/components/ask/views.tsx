/**
 * Server-rendered pieces of "Ask one question" and "Big Decisions": the free teaser, the locked outline (labels only,
 * never the paid text), the answer and the report. Tokens only (ask.css).
 */
import "./ask.css";
import type { ReactNode } from "react";
import { Caption } from "@/components/film";
import type { AnswerText, SectionText } from "@/lib/ask/lines";
import { DECIDE_SECTIONS } from "@/lib/ask/lines";
import type { Strength } from "@/lib/ask/types";

export function StrengthChip({ s, label }: { s: Strength; label: string }) {
  return <span className="ak-strength" data-s={s}>{label}</span>;
}

/** Free teaser: the strength label, what it means and one true line from the chart. */
export function AskTeaserCard({ label, strength, means, hook, timeKnown }: { label: string; strength: Strength; means: string; hook: string; timeKnown: boolean }) {
  return (
    <section className="ak-teaser" aria-label="Free preview">
      <div className="ak-teaser-h"><Caption>Next 12 months</Caption><StrengthChip s={strength} label={label} /></div>
      <p className="ak-means">{means}</p>
      <p className="ak-hook"><span className="f-cap">From your chart</span>{hook}</p>
      {!timeKnown && <p className="ak-note">Birth time not given: houses are read from your Chandra, which is less exact.</p>}
    </section>
  );
}

/** What the paid answer contains, as labels only (no text, no blur, nothing of the answer itself). */
export function LockedOutline({ items }: { items: string[] }) {
  return (
    <ol className="ak-outline" aria-label="Inside the full answer">
      {items.map((x, i) => <li key={x}><span aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>{x}<i aria-hidden="true" className="ak-lock" /></li>)}
    </ol>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return <section className="ak-block"><h2 className="ak-bh">{title}</h2>{children}</section>;
}
export function AnswerView({ a, ai }: { a: AnswerText; ai: boolean }) {
  return (
    <article className="ak-answer">
      <Block title="The short answer"><p className="ak-short">{a.short}</p></Block>
      <Block title="Why your chart says this"><ul className="ak-list">{a.why.map((x) => <li key={x}>{x}</li>)}</ul></Block>
      <Block title="Your best months"><p>{a.windows}</p></Block>
      <div className="ak-two">
        <Block title="What to do"><ul className="ak-list ak-list--do">{a.do.map((x) => <li key={x}>{x}</li>)}</ul></Block>
        <Block title="What to avoid"><ul className="ak-list ak-list--avoid">{a.avoid.map((x) => <li key={x}>{x}</li>)}</ul></Block>
      </div>
      <Block title="One honest caveat"><p className="ak-caveat">{a.caveat}</p></Block>
      <p className="ak-src">{ai ? "Written from your computed chart facts and checked against them." : "Read straight from your computed chart facts."}</p>
    </article>
  );
}

export function DecideOutline() {
  return (
    <ol className="ak-outline ak-outline--big" aria-label="Inside the report">
      {DECIDE_SECTIONS.map((s, i) => (
        <li key={s.key}>
          <span aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
          <div><b>{s.title}</b><small>{s.inside}</small></div>
          <i aria-hidden="true" className="ak-lock" />
        </li>
      ))}
    </ol>
  );
}

export function DecideView({ overview, sections, chips, ai }: { overview: string | null; sections: Record<string, SectionText>; chips: Record<string, ReactNode>; ai: boolean }) {
  return (
    <article className="ak-answer dk-report">
      {overview && <Block title="The big picture"><p className="ak-short">{overview}</p></Block>}
      {DECIDE_SECTIONS.map((s, i) => {
        const t = sections[s.key];
        if (!t) return null;
        return (
          <section key={s.key} className="dk-sec" id={`d-${s.key}`}>
            <div className="dk-sec-h">
              <span className="dk-n" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
              <div><p className="f-deva dk-deva" lang="hi">{s.deva}</p><h2 className="ak-bh">{s.title}</h2></div>
            </div>
            {chips[s.key] && <div className="dk-chips">{chips[s.key]}</div>}
            <p className="dk-sum">{t.summary}</p>
            {t.points.length > 0 && <ul className="ak-list">{t.points.map((x) => <li key={x}>{x}</li>)}</ul>}
            {t.windows && <p className="dk-win"><span className="f-cap">When</span>{t.windows}</p>}
          </section>
        );
      })}
      <p className="ak-src">{ai ? "Written from your computed chart facts and checked against them." : "Read straight from your computed chart facts."}</p>
    </article>
  );
}
