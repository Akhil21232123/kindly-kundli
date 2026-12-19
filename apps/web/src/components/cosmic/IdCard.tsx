/**
 * The Cosmic ID card (v4.1 clean): Devanagari nakshatra, name, "born under", three facts, then the AI reading (or, while
 * it is being written, a quiet status line; if it can't be written, the chart as labelled facts).
 * Server-safe. `actions` = the buttons (owner / visitor / end of the landing film).
 */
import type { ReactNode } from "react";
import type { IdView } from "@/lib/cosmic";
import { Facts, Title } from "@/components/film";

export function IdCard({ v, actions, className }: { v: IdView; actions?: ReactNode; className?: string }) {
  const facts = [
    { k: "Chandra rashi", v: v.rashi },
    ...(v.yoni ? [{ k: "Yoni · instinct animal", v: `${v.yoni.hi} · ${v.yoni.en}` }] : []),
    ...(v.era ? [{ k: "Life chapter", v: `${v.era.hi} era` }] : []),
  ];
  return (
    <section className={`idc ${className ?? ""}`} aria-labelledby="idc-name">
      {v.nakDeva && <p className="f-deva" lang="hi">{v.nakDeva}</p>}
      <Title size="xl" as="h1"><span id="idc-name">{v.nick}</span></Title>
      <p className="idc-born">born under {v.nakshatra}{v.gana ? <span className="idc-gana"> · {v.gana.name} gana</span> : null}</p>
      <Facts items={facts} className="idc-facts" />
      {v.reading ? <p className="idc-read">{v.reading}</p>
        : v.readingComing ? <p className="idc-read idc-read--wait" role="status"><span className="idc-dots" aria-hidden="true"><i /><i /><i /></span>Writing your reading from these placements…</p>
        : <dl className="idc-list" aria-label="From your chart">{v.facts.map((f, i) => <div key={`${f.k}:${i}`}><dt>{f.k}</dt><dd>{f.v}</dd></div>)}</dl>}
      <p className={`idc-prec idc-prec--${v.precision}`}>{v.precision === "full" ? "Full kundli · lagna, houses and navamsa from your birth time" : "Chandra mode · no birth time, so lagna, houses and navamsa are skipped"}</p>
      {v.uncertain && <p className="f-cap">Your Chandra was near the edge of a rashi or nakshatra that day. Add your birth time to be exact.</p>}
      {v.rarity && <p className="f-cap">{v.rarity}</p>}
      {actions && <div className="idc-actions">{actions}</div>}
    </section>
  );
}
