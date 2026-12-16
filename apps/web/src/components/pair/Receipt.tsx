/**
 * Kundli Milan Rasid: the free pair receipt (docs/design-v4.md §4.6). Yoni × yoni, gana × gana, Chandra × Chandra,
 * each with its plain meaning, the pair's type name (a fixed mapping from the two ganas, rule shown under it), and the
 * Seal where the score would be. After payment the Seal makes way for the score (`opened`). Server-safe.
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
    a.yoni && b.yoni ? { k: "Yoni · instinct animal", v: a.yoniSanskrit && b.yoniSanskrit ? x(a.yoniSanskrit, b.yoniSanskrit) : x(a.yoni, b.yoni), s: x(a.yoni, b.yoni) } : null,
    a.gana && b.gana ? { k: "Gana · temperament", v: x(a.gana, b.gana), s: a.ganaGloss && b.ganaGloss ? (a.gana === b.gana ? a.ganaGloss : `${a.ganaGloss} × ${b.ganaGloss}`) : null } : null,
    { k: "Chandra rashi · nakshatra", v: x(a.moonRashi, b.moonRashi), s: x(a.nakshatra, b.nakshatra) },
  ].filter((row): row is { k: string; v: string; s: string | null } => !!row);
  return (
    <section className="rc" aria-labelledby="rc-h">
      <div className="rc-head">
        <Caption tone="bright" as="h2"><span id="rc-h">Kundli milan receipt</span></Caption>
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
      <div className="rc-foot">
        <div className="rc-type">
          <Caption>Pair type</Caption>
          <p className="rc-type__name">{r.receipt.pairType}</p>
          <p className="rc-sub">{r.receipt.pairRule}</p>
        </div>
        <div className="rc-seal">{opened ?? <><Seal size={112} /><Caption>Score sealed</Caption></>}</div>
      </div>
      {r.timeUnknown && <p className="rc-note">One birth time is missing, so we used 12 noon. The Chandra details above almost never change because of that, but a few marks inside can.</p>}
    </section>
  );
}
