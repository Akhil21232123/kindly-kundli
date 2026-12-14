/**
 * FreeResult builder (docs/rebuild-contracts.md, design v3 §9). Pure. NEVER includes any part of the score (no digit,
 * no digit count), kootas or pair findings: the score is only `{ sealed: true }` until payment. Chart facts are sent
 * as names only (rashi / nakshatra / graha ids), so the JSON has no digits outside `id` and `created`.
 * Roast chips come from the cited facts.
 */
import type { MatchV2 } from "./engine-types";
import type { TierId } from "./pricing";
import { chipsFor, type Fact, type Labels } from "./writer/facts";
import type { Relationship } from "./writer/fallback";
import type { FreeCopy } from "./writer/validate";

/** Graha id (SU MO MA ME JU VE SA RA KE) + its sidereal rashi name. Used to draw the North-Indian chart. */
export type FreePlanet = { id: string; rashi: string; retro: boolean };

export type FreeResult = {
  id: string;
  /** check date, YYYY-MM-DD (UTC) */
  created: string | null;
  relationship: Relationship;
  hideNames: boolean;
  people: {
    key: "a" | "b"; label: string;
    /** western (tropical) sun sign, e.g. "Taurus" */
    sun: string;
    /** sidereal sun rashi, e.g. "Mesha" */
    sunRashi: string | null;
    moonRashi: string; nakshatra: string;
    /** western lagna sign name (legacy) and its rashi */
    lagna: string | null; lagnaRashi: string | null;
    timeKnown: boolean;
    planets: FreePlanet[];
  }[];
  score: { sealed: true };
  roasts: { key: "a" | "b"; text: string; chips: string[] }[];
  teasers: { id: string; title: string }[];
  timeUnknown: boolean;
  unlocked: TierId | null;
  ai: boolean;
};

const GRAHA_ID: Record<string, string> = { Sun: "SU", Moon: "MO", Mars: "MA", Mercury: "ME", Jupiter: "JU", Venus: "VE", Saturn: "SA", Rahu: "RA", Ketu: "KE" };

export function buildFreeResult(o: {
  id: string; relationship: Relationship; hideNames: boolean; labels: Labels; result: MatchV2;
  copy: FreeCopy; facts: Fact[]; unlocked: TierId | null; ai: boolean; created?: Date | string | null;
}): FreeResult {
  const m = o.result;
  const byId = new Map(o.facts.map((f) => [f.id, f]));
  const person = (key: "a" | "b") => {
    const c = m[key];
    const planets: FreePlanet[] = (c.planets ?? [])
      .filter((p) => GRAHA_ID[p.planet] && p.rashi)
      .map((p) => ({ id: GRAHA_ID[p.planet], rashi: p.rashi as string, retro: !!p.retrograde }));
    return {
      key, label: o.labels[key], sun: c.sun_sign_western,
      sunRashi: c.planets?.find((p) => p.planet === "Sun")?.rashi ?? null,
      moonRashi: c.moon.rashi, nakshatra: c.moon.nakshatra,
      lagna: c.lagna?.sign ?? null, lagnaRashi: c.lagna?.rashi ?? null, timeKnown: c.time_known,
      planets,
    };
  };
  const created = o.created ? new Date(o.created).toISOString().slice(0, 10) : null;
  return {
    id: o.id,
    created,
    relationship: o.relationship,
    hideNames: o.hideNames,
    people: [person("a"), person("b")],
    score: { sealed: true },
    roasts: o.copy.roasts.map((r) => ({ key: r.key, text: r.text, chips: chipsFor(r.cites, byId, { free: true, text: r.text }) })),
    teasers: o.copy.teasers.map((t) => ({ id: t.id, title: t.title })),
    timeUnknown: !m.a.time_known || !m.b.time_known,
    unlocked: o.unlocked,
    ai: o.ai,
  };
}
