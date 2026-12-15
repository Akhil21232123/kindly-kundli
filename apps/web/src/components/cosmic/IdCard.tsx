/**
 * The Cosmic ID card (v4.1 clean): Devanagari nakshatra, name, "born under", three facts, one reading paragraph.
 * Server-safe. `actions` = the buttons (owner / visitor / end of the landing film).
 */
import type { ReactNode } from "react";
import type { IdView } from "@/lib/cosmic";
import { Facts, Title } from "@/components/film";

export function IdCard({ v, actions, className }: { v: IdView; actions?: ReactNode; className?: string }) {
  const facts = [
    { k: "Chandra rashi", v: v.rashi },
    ...(v.yoni ? [{ k: "Animal", v: `${v.yoni.hi} · ${v.yoni.en}` }] : []),
    ...(v.era ? [{ k: "Running", v: `${v.era.hi} era` }] : []),
  ];
  return (
    <section className={`idc ${className ?? ""}`} aria-labelledby="idc-name">
      {v.nakDeva && <p className="f-deva" lang="hi">{v.nakDeva}</p>}
      <Title size="xl" as="h1"><span id="idc-name">{v.nick}</span></Title>
      <p className="idc-born">born under {v.nakshatra}{v.gana ? <span className="idc-gana"> · {v.gana.name} gana</span> : null}</p>
      <Facts items={facts} className="idc-facts" />
      <p className="idc-read">{v.reading}</p>
      {v.uncertain && <p className="f-cap">Your Chandra was near a border that day. Add your birth time to be exact.</p>}
      {v.rarity && <p className="f-cap">{v.rarity}</p>}
      {actions && <div className="idc-actions">{actions}</div>}
    </section>
  );
}
