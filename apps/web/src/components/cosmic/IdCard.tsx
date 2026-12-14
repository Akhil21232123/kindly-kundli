/**
 * The Cosmic ID title card ("Rashi Patra"): film titling over the still sky. Server-safe.
 * `actions` = the buttons row (differs for owner / visitor / during the landing film).
 */
import type { ReactNode } from "react";
import type { IdView } from "@/lib/cosmic";
import { Caption, Facts, Title } from "@/components/film";

export function IdCard({ v, actions, className }: { v: IdView; actions?: ReactNode; className?: string }) {
  const facts = [
    { k: "CHANDRA", v: v.rashi },
    ...(v.yoni ? [{ k: "YONI", v: v.yoni.hi }] : []),
    ...(v.gana ? [{ k: "GANA", v: v.gana.name }] : []),
    ...(v.era ? [{ k: "ERA", v: <>{v.era.hi} <span className="idc-to">→ {v.era.endYear}</span></> }] : []),
  ];
  return (
    <section className={`idc ${className ?? ""}`} aria-labelledby="idc-name">
      <Caption tone="bright" className="idc-kicker">Rashi Patra · <span style={{ textTransform: "none" }}>No. {v.id}</span></Caption>
      <Title size="xl" as="h1" className="idc-name"><span id="idc-name">{v.nick}</span></Title>
      <p className="idc-born">born under <em>{v.nakshatra}</em></p>
      <Caption className="idc-title">{v.title}</Caption>
      <Facts items={facts} className="idc-facts" />
      <blockquote className="idc-couplet">
        <p>{v.couplet[0]}</p>
        <p>{v.couplet[1]}</p>
      </blockquote>
      {v.yoni && <p className="idc-yoni"><span className="f-cap">{v.yoni.hi} · {v.yoni.en}</span> {v.yoni.line}</p>}
      {v.era && <p className="idc-yoni"><span className="f-cap">{v.era.name}</span> {v.era.line}</p>}
      {v.uncertain && <p className="f-cap idc-note">Your Moon was near a border that day. Add your birth time to be exact.</p>}
      {v.rarity && <p className="f-cap idc-note">{v.rarity}</p>}
      {actions && <div className="idc-actions">{actions}</div>}
    </section>
  );
}
