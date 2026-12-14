/**
 * Kundli Milan Rasid: the free pair receipt (docs/design-v4.md §4.6). Animal × animal, gana × gana, Moon × Moon,
 * 2–3 couplets from computed facts, the pair's type name, and the Seal where the score would be. After payment the
 * Seal makes way for the score (`opened`). Server-safe.
 */
import type { ReactNode } from "react";
import { Caption, Seal } from "@/components/film";
import type { FreeResult } from "@/lib/check-view";

const REL: Record<FreeResult["relationship"], string> = {
  partner: "Partner", crush: "Crush", ex: "Ex", bestie: "Bestie", cofounder: "Cofounder", roommate: "Roommate",
};

export function Receipt({ r, opened }: { r: FreeResult; opened?: ReactNode }) {
  const [a, b] = r.people;
  const x = (p: string, q: string) => (p === q ? `Both ${p}` : `${p} × ${q}`);
  const rows = [
    a.yoni && b.yoni ? { k: "Animal · Yoni", v: x(a.yoni, b.yoni), s: a.yoniSanskrit && b.yoniSanskrit ? x(a.yoniSanskrit, b.yoniSanskrit) : null } : null,
    a.gana && b.gana ? { k: "Gana · temperament", v: x(a.gana, b.gana), s: null } : null,
    { k: "Chandra · Moon sign", v: x(a.moonRashi, b.moonRashi), s: x(a.nakshatra, b.nakshatra) },
  ].filter((row): row is { k: string; v: string; s: string | null } => !!row);
  return (
    <section className="rc" aria-labelledby="rc-h">
      <div className="rc-head">
        <Caption tone="bright" as="h2"><span id="rc-h">Kundli Milan Rasid</span></Caption>
        <Caption>No. {r.id.toUpperCase()} · {REL[r.relationship]} check</Caption>
      </div>
      <p className="rc-names">{a.label} <span aria-hidden="true">×</span><span className="sr-only">and</span> {b.label}</p>
      <dl className="rc-rows">
        {rows.map((row) => (
          <div key={row.k}>
            <dt>{row.k}</dt>
            <dd>{row.v}{row.s && <span className="rc-sub">{row.s}</span>}</dd>
          </div>
        ))}
      </dl>
      <div className="rc-lines">
        {r.receipt.lines.map((l) => (
          <blockquote key={l.key} className="rc-couplet"><p>{l.text[0]}</p><p>{l.text[1]}</p></blockquote>
        ))}
      </div>
      <div className="rc-foot">
        <div className="rc-type">
          <Caption>Pair type</Caption>
          <p className="rc-type__name">{r.receipt.pairType}</p>
        </div>
        <div className="rc-seal">{opened ?? <><Seal size={112} /><Caption>Score sealed</Caption></>}</div>
      </div>
      {r.timeUnknown && <p className="rc-note">One birth time is missing, so we used noon. The Moon facts above rarely change; a few marks inside can.</p>}
    </section>
  );
}
