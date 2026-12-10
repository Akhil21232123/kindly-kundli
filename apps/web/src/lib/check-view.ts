/**
 * FreeResult builder (docs/rebuild-contracts.md). Pure. NEVER includes the exact score, kootas or pair
 * findings: only the score's first digit and digit count. Roast chips come from the cited facts.
 */
import type { MatchV2 } from "./engine-types";
import type { TierId } from "./pricing";
import { chipsFor, type Fact, type Labels } from "./writer/facts";
import type { Relationship } from "./writer/fallback";
import type { FreeCopy } from "./writer/validate";

export type FreeResult = {
  id: string;
  relationship: Relationship;
  hideNames: boolean;
  people: { key: "a" | "b"; label: string; sun: string; moonRashi: string; nakshatra: string; lagna: string | null; timeKnown: boolean }[];
  score: { firstDigit: string; digits: number };
  roasts: { key: "a" | "b"; text: string; chips: string[] }[];
  teasers: { id: string; title: string }[];
  timeUnknown: boolean;
  unlocked: TierId | null;
  ai: boolean;
};

export function buildFreeResult(o: {
  id: string; relationship: Relationship; hideNames: boolean; labels: Labels; result: MatchV2;
  copy: FreeCopy; facts: Fact[]; unlocked: TierId | null; ai: boolean;
}): FreeResult {
  const m = o.result;
  const byId = new Map(o.facts.map((f) => [f.id, f]));
  const person = (key: "a" | "b") => {
    const c = m[key];
    return {
      key, label: o.labels[key], sun: c.sun_sign_western, moonRashi: c.moon.rashi, nakshatra: c.moon.nakshatra,
      lagna: c.lagna?.sign ?? null, timeKnown: c.time_known,
    };
  };
  const s = String(Math.round(m.guna_milan.score_100));
  return {
    id: o.id,
    relationship: o.relationship,
    hideNames: o.hideNames,
    people: [person("a"), person("b")],
    score: { firstDigit: s.slice(0, 1), digits: s.length },
    roasts: o.copy.roasts.map((r) => ({ key: r.key, text: r.text, chips: chipsFor(r.cites, byId, { free: true, text: r.text }) })),
    teasers: o.copy.teasers.map((t) => ({ id: t.id, title: t.title })),
    timeUnknown: !m.a.time_known || !m.b.time_known,
    unlocked: o.unlocked,
    ai: o.ai,
  };
}
