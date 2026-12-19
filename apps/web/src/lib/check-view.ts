/**
 * Check views (docs/design-v4.md §4.6–4.8). Pure.
 *
 * FreeResult (anyone with the link, before payment): the Kundli Milan Rasid. It carries NO score data at all: no
 * total, no first digit, no digit count, no koota marks, no pair findings (CLAUDE.md rule 2, owner 11 Dec). Outside
 * `id` and `sky` (real-sky positions for the pair scene) it contains no digits, which a test asserts.
 * Public: no birth date, time or city. The sky carries chart.sky.lst/lat/bodies only (never chart.sky.jd).
 *
 * Marksheet (paid): the Guna Marksheet built from the engine's kootas, doshas, Manglik and dasha periods.
 */
import type { ChartV2, MatchV2 } from "./engine-types";
import type { TierId } from "./pricing";
import { cancelRule, DOSHA_PLAIN, remark, resultLine, SUBJECT_ORDER, SUBJECTS, type Band } from "./copy/pair-marks";
import { GANA_GLOSS, pairTypeName, pairTypeRule, YONI_SANSKRIT } from "./copy/pair-receipt";
import { chipsFor, fmtDate, type Fact, type Labels } from "./writer/facts";
import type { Relationship } from "./writer/fallback";
import type { FreeCopy } from "./writer/validate";

/** Minimal chart for <SkyStage> pair scene: positions + the Moon's label facts. No birth moment. */
import { PUBLIC_AYANAMSA, publicSky } from "./sky-privacy";
export type SkyChart = {
  sky: { lst: number; lat: number; bodies: Record<string, [number, number]> };
  planets: { planet: string; sign: string; rashi?: string; degree: number; nakshatra: string }[];
};

export type FreeResult = {
  id: string;
  relationship: Relationship;
  hideNames: boolean;
  people: {
    key: "a" | "b"; label: string; sun: string; moonRashi: string; nakshatra: string;
    yoni: string | null; yoniSanskrit: string | null; gana: string | null; ganaGloss: string | null; timeKnown: boolean;
  }[];
  /** pairType: fixed mapping from the two ganas + relationship (lib/copy/pair-receipt.ts); pairRule says so in one line */
  receipt: { pairType: string; pairRule: string };
  /** AI remarks (ai: true), or each person's most distinctive computed fact in its own words (ai: false) */
  roasts: { key: "a" | "b"; text: string; chips: string[] }[];
  teasers: { id: string; title: string }[];
  timeUnknown: boolean;
  unlocked: TierId | null;
  ai: boolean;
  /** Real-sky data for the pair scene; null for older checks (the page falls back to a live sky). */
  sky: { a: SkyChart; b: SkyChart; ayanamsa: number | null } | null;
  /** The ₹69 bundle ("both years ahead") is only offered when both people have their own Cosmic ID (QA v4 S3). */
  bundleOk: boolean;
  /** Up to three true teasers from cross-chart contacts (pairHooks): no score, no koota, no digits. */
  hooks: { text: string; chapter: string }[];
};

function skyChart(c: ChartV2): SkyChart | null {
  if (!c.sky?.bodies) return null;
  const moon = c.planets.find((p) => p.planet === "Moon");
  return {
    sky: publicSky(c.sky), // pair pages are public: Moon only, coarse (QA v4 B1)
    planets: moon ? [{ planet: "Moon", sign: moon.sign, rashi: moon.rashi, degree: Math.floor(moon.degree), nakshatra: moon.nakshatra }] : [],
  };
}

export function buildFreeResult(o: {
  id: string; relationship: Relationship; hideNames: boolean; labels: Labels; result: MatchV2;
  copy: FreeCopy; facts: Fact[]; unlocked: TierId | null; ai: boolean; bundleOk?: boolean;
}): FreeResult {
  const m = o.result;
  const byId = new Map(o.facts.map((f) => [f.id, f]));
  const person = (key: "a" | "b") => {
    const c = m[key];
    return {
      key, label: o.labels[key], sun: c.sun_sign_vedic, moonRashi: c.moon.rashi, nakshatra: c.moon.nakshatra,
      yoni: c.moon.yoni ?? null, yoniSanskrit: c.moon.yoni ? YONI_SANSKRIT[c.moon.yoni] ?? null : null, gana: c.moon.gana ?? null,
      ganaGloss: c.moon.gana ? GANA_GLOSS[c.moon.gana] ?? null : null,
      timeKnown: c.time_known,
    };
  };
  const people = [person("a"), person("b")];
  const rf = { relationship: o.relationship, a: { gana: m.a.moon.gana, rashi: m.a.moon.rashi }, b: { gana: m.b.moon.gana, rashi: m.b.moon.rashi } };
  const sa = skyChart(m.a), sb = skyChart(m.b);
  return {
    id: o.id,
    relationship: o.relationship,
    hideNames: o.hideNames,
    people,
    receipt: { pairType: pairTypeName(rf), pairRule: pairTypeRule(rf) },
    roasts: o.copy.roasts.map((r) => ({ key: r.key, text: r.text, chips: chipsFor(r.cites, byId, { free: true, text: r.text }) })),
    teasers: o.copy.teasers.map((t) => ({ id: t.id, title: t.title })),
    timeUnknown: !m.a.time_known || !m.b.time_known,
    unlocked: o.unlocked,
    ai: o.ai,
    sky: sa && sb ? { a: sa, b: sb, ayanamsa: PUBLIC_AYANAMSA } : null,
    bundleOk: !!o.bundleOk,
    hooks: pairHooks(m, o.labels),
  };
}

// ---------------------------------------------------------------- free: contact hooks
const GH: Record<string, string> = { Sun: "Surya", Moon: "Chandra", Mars: "Mangal", Venus: "Shukra", Jupiter: "Guru", Saturn: "Shani", Rahu: "Rahu" };
const ROLE: Record<string, string> = { Sun: "their core self", Moon: "their mind and feelings", Mars: "their drive", Venus: "what they love",
  Jupiter: "growth and protection", Saturn: "duty and patience", Rahu: "big wants" };
/**
 * Free teasers for the paid chapters, from the engine's cross-chart contacts (contact.* findings: Shukra-Mangal,
 * Surya-Chandra, and Guru / Shani / Mangal / Rahu falling on the other's Chandra or Shukra). Classical sign-based
 * contacts only: never a guna, koota, dosha or the score (CLAUDE.md 2), no digits (ordinals in words), no outcome
 * claims. Each names the chapter of the paid report that reads it. Strongest first, one per chapter, at most one
 * hard contact, at most three.
 */
export function pairHooks(m: MatchV2, L: Labels): { text: string; chapter: string }[] {
  const who = (k: string) => (k === "a" ? L.a : L.b);
  const rashi = (k: string, g: string) => { const p = m[k as "a" | "b"].planets.find((x) => x.planet === g); return p?.rashi ?? p?.sign ?? ""; };
  const out: { text: string; chapter: string; w: number; hard: boolean }[] = [];
  for (const f of m.compatibility?.findings ?? []) {
    let r: RegExpMatchArray | null, text = "", chapter = "";
    if ((r = f.id.match(/^contact\.(a|b)_venus_(conj|opp|trine|6_8)_(a|b)_mars$/))) {
      const [, x, k, y] = r;
      text = k === "conj" ? `${who(x)}'s Shukra (what they love) and ${who(y)}'s Mangal (their drive) sit in the same rashi, ${rashi(x, "Venus")}: the classic Jyotish spark between two people.`
        : k === "opp" ? `${who(x)}'s Shukra and ${who(y)}'s Mangal sit opposite each other, each in the other's seventh: the classic "opposites attract" pull.`
          : k === "trine" ? `${who(x)}'s Shukra sits in an easy trine to ${who(y)}'s Mangal: attraction that flows without much effort.`
            : `${who(x)}'s Shukra and ${who(y)}'s Mangal sit sixth and eighth from each other: desire and irritation can get mixed up.`;
      chapter = k === "6_8" ? "Fights" : "Chemistry";
    } else if ((r = f.id.match(/^contact\.(b|a)_mars_aspects_(a|b)_venus$/))) {
      text = `${who(r[1])}'s Mangal (their drive) casts its look on ${who(r[2])}'s Shukra (what they love): real heat, with a little friction.`; chapter = "Chemistry";
    } else if ((r = f.id.match(/^contact\.(a|b)_sun_(conj|opp|trine)_(a|b)_moon$/))) {
      const [, x, k, y] = r;
      text = k === "conj" ? `${who(x)}'s Surya sits in the same rashi as ${who(y)}'s Chandra, ${rashi(y, "Moon")}: one of the classic couple signatures in Jyotish.`
        : k === "opp" ? `${who(x)}'s Surya sits opposite ${who(y)}'s Chandra: Jyotish reads this as two people who complete each other.`
          : `${who(x)}'s Surya sits in an easy trine to ${who(y)}'s Chandra: ego and feelings flow together here.`;
      chapter = "Chemistry";
    } else if ((r = f.id.match(/^contact\.(a|b)_(jupiter|saturn|mars|rahu)_(conj|aspect)_(a|b)_(moon|venus)$/))) {
      const [, x, src, k, y, tgt] = r;
      const S = src[0].toUpperCase() + src.slice(1), T = tgt === "moon" ? "Moon" : "Venus";
      const on = `${who(x)}'s ${GH[S]} (${ROLE[S]}) ${k === "conj" ? "sits on" : "casts its look on"} ${who(y)}'s ${GH[T]} (${ROLE[T]})`;
      const tail: Record<string, string> = {
        jupiter_moon: `: in Jyotish, ${who(x)} is the one who steadies ${who(y)}.`, jupiter_venus: `: a classic blessing on ${who(y)}'s love life.`,
        saturn_moon: `: ${who(y)} can feel weighed down by ${who(x)} at times.`, saturn_venus: ": love here runs steady and dutiful, slow to show.",
        mars_moon: `: ${who(x)} can set off ${who(y)}'s temper without trying.`, mars_venus: "",
        rahu_moon: ": a strong, hard-to-quit emotional pull.", rahu_venus: ": a strong, hard-to-quit attraction.",
      };
      const t = tail[`${src}_${tgt}`];
      if (!t) continue;
      text = on + t;
      chapter = src === "jupiter" ? (tgt === "moon" ? "Communication" : "Chemistry") : src === "mars" ? "Fights" : "Red flags + fixes";
    }
    if (text) out.push({ text, chapter, w: f.weight, hard: f.polarity < 0 });
  }
  const pick: typeof out = [];
  for (const h of out.sort((p, q) => Number(p.hard) - Number(q.hard) || q.w - p.w)) {
    if (pick.length >= 3 || pick.some((x) => x.chapter === h.chapter) || (h.hard && pick.some((x) => x.hard))) continue;
    pick.push(h);
  }
  return pick.map(({ text, chapter }) => ({ text, chapter }));
}

// ---------------------------------------------------------------- paid: Guna Marksheet

export type Marksheet = {
  total: number; max: 36; band: MatchV2["guna_milan"]["band"]; result: string; uncertain: boolean;
  subjects: { id: string; subject: string; sanskrit: string; plain: string; score: number; max: number; band: Band; remark: string; detail: string | null }[];
  mangal: { people: { key: "a" | "b"; label: string; flag: boolean; effective: boolean; cancellations: string[] }[]; mutual: boolean; plain: string };
  doshas: { id: "nadi" | "bhakoot"; present: boolean; cancelled: boolean; reason: string | null; plain: string }[];
  timeline: { date: string; label: string; who: "a" | "b"; text: string; approximate: boolean }[];
};

const HI: Record<string, string> = { Sun: "Surya", Moon: "Chandra", Mars: "Mangal", Mercury: "Budh", Jupiter: "Guru", Venus: "Shukra", Saturn: "Shani", Rahu: "Rahu", Ketu: "Ketu" };

/** Safe detail per subject. Varna and Nadi labels are never shown. */
function subjectDetail(name: string, detail: unknown): string | null {
  if (name === "varna" || name === "nadi") return null;
  if (name === "vashya") return null; // classical group names read oddly ("quadruped"); the marks say enough
  if (Array.isArray(detail) && detail.length === 2) {
    const [x, y] = detail.map(String);
    return name === "graha_maitri" ? `${HI[x] ?? x} × ${HI[y] ?? y}` : `${x} × ${y}`;
  }
  if (typeof detail === "string" && name === "bhakoot") return detail === "1/1" ? "same Moon sign" : `Moon signs ${detail} apart`;
  return null;
}

/** Antardasha changes for both people in the 12 months from `today` (ISO date), oldest first. */
export function timeline(m: MatchV2, L: Labels, today: string): Marksheet["timeline"] {
  const end = new Date(Date.parse(today) + 365 * 864e5).toISOString().slice(0, 10);
  const out: Marksheet["timeline"] = [];
  for (const who of ["a", "b"] as const) {
    const d = m[who].dasha;
    if (!d) continue;
    for (const md of d.antardashas ?? []) {
      for (const ad of md.antardashas) {
        if (ad.start <= today || ad.start > end) continue;
        const newMaha = ad.lord === md.maha;
        out.push({
          date: ad.start, label: fmtDate(ad.start), who, approximate: !!d.approximate,
          text: newMaha
            ? `${L[who]} starts a new era: ${HI[md.maha] ?? md.maha} mahadasha`
            : `${L[who]} enters ${HI[md.maha] ?? md.maha}–${HI[ad.lord] ?? ad.lord}`,
        });
      }
    }
  }
  return out.sort((x, y) => x.date.localeCompare(y.date) || x.who.localeCompare(y.who)).slice(0, 8);
}

export function buildMarksheet(o: { id: string; result: MatchV2; labels: Labels; today?: string }): Marksheet {
  const m = o.result, g = m.guna_milan, L = o.labels;
  const byName = new Map(g.kootas.map((k) => [k.name, k]));
  const subjects = SUBJECT_ORDER.filter((k) => byName.has(k)).map((k) => {
    const kv = byName.get(k)!;
    const r = remark(k, kv.score, kv.max);
    return { id: k, ...SUBJECTS[k], score: kv.score, max: kv.max, band: r.band, remark: r.text, detail: subjectDetail(k, kv.detail) };
  });
  const mg = (key: "a" | "b") => {
    const x = m[key].manglik;
    return { key, label: L[key], flag: !!x?.flag, effective: !!x?.effective, cancellations: (x?.cancellations ?? []).map((c) => cancelRule(c.rule)) };
  };
  const mangalPeople = [mg("a"), mg("b")];
  const cm = m.compatibility.manglik as { mutual_cancellation?: boolean } | null;
  const dc = m.compatibility.dosha_cancellations;
  return {
    total: g.total, max: 36, band: g.band, result: resultLine(g.band), uncertain: g.uncertain,
    subjects,
    mangal: { people: mangalPeople, mutual: !!cm?.mutual_cancellation || (mangalPeople[0].flag && mangalPeople[1].flag), plain: DOSHA_PLAIN.mangal },
    doshas: (["nadi", "bhakoot"] as const).map((id) => ({
      id, present: !!dc[id]?.present, cancelled: !!dc[id]?.cancelled, reason: dc[id]?.reason ?? null, plain: DOSHA_PLAIN[id],
    })),
    timeline: timeline(m, L, o.today ?? new Date().toISOString().slice(0, 10)),
  };
}
