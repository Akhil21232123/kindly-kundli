/**
 * Fact pool for the writer. Pure and deterministic: it only RE-LABELS what the engine computed
 * (findings, chart placements, yogas, dasha, Manglik, kootas). No astrology is computed here.
 * Every fact has a stable id; the writer may only cite these ids, and chips are derived from them.
 */
import type { ChartV2, MatchV2, Topic } from "../engine-types";

export type Side = "a" | "b";
export type Labels = { a: string; b: string };
export type Fact = {
  id: string;
  scope: Side | "pair";
  topic: Topic | "identity";
  polarity: number;     // -2..+2
  weight: number;       // 0..1
  title: string;        // labels already substituted
  evidence: string[];   // labels already substituted
  confidence: "high" | "medium" | "low";
};

/** Replace the engine's "A"/"B" with labels. "A Venus period" (article + capitalised word) is left alone. */
export function subLabels(text: string, L: Labels): string {
  return text.replace(/\b([AB])(?=('s\b)|\s+[a-z]|\s*[,.;:)]|\s*$)/g, (_m, k: Side) => L[k.toLowerCase() as Side]);
}

export const KOOTA_TITLE: Record<string, string> = {
  varna: "Work-ethic vibe",
  vashya: "Who leads (Vashya)",
  tara: "Luck and timing (Tara)",
  yoni: "Physical instincts (Yoni)",
  graha_maitri: "Mind match (Graha Maitri)",
  gana: "Temperament (Gana)",
  bhakoot: "Life direction (Bhakoot)",
  nadi: "Energy type (Nadi)",
};
const KOOTA_TOPIC: Record<string, Topic> = {
  varna: "strength", vashya: "fights", tara: "timing", yoni: "chemistry",
  graha_maitri: "communication", gana: "fights", bhakoot: "long_term", nadi: "family",
};
/** Koota detail that is safe to show. Varna labels are never shown; Nadi labels (Vata/Pitta/Kapha) are health-flavoured, so skipped. */
function kootaDetail(name: string, detail: unknown): string | null {
  if (name === "varna" || name === "nadi") return null;
  if (Array.isArray(detail) && detail.length === 2) return `${detail[0]} × ${detail[1]}`;
  if (typeof detail === "string") return `signs ${detail} apart`;
  return null;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const fmtDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return y && m && d ? `${d} ${MONTHS[m - 1]} ${y}` : iso;
};

const HEAVY = new Set(["Saturn", "Rahu", "Ketu"]);
const SUPPORTIVE = new Set(["Jupiter", "Venus", "Mercury", "Moon"]);
const PLANET_TOPIC: Record<string, Topic> = {
  Sun: "strength", Moon: "emotions", Mars: "fights", Mercury: "communication",
  Jupiter: "strength", Venus: "chemistry", Saturn: "long_term",
};
const DIGNITY_POL: Record<string, number> = { exalted: 2, moolatrikona: 1, own: 1, debilitated: -1 };
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

/** One person's own-chart facts (used for free roasts and the Single Scan). */
export function chartFacts(c: ChartV2, side: Side, L: Labels): Fact[] {
  const n = L[side];
  const out: Fact[] = [];
  const conf = (uncertain = false): Fact["confidence"] => (uncertain ? "low" : c.time_known ? "high" : "medium");
  const moonUnc = c.moon.uncertain?.rashi;
  out.push({
    id: `chart.${side}.core`, scope: side, topic: "identity", polarity: 0, weight: 0.9,
    title: `${n}'s Sun, Moon and rising sign`,
    evidence: [
      // sidereal Sun only: the tropical "sun sign" run through indianText would become a WRONG rashi (audit 15 Dec)
      `Sun in ${c.sun_sign_vedic}`,
      `Moon in ${c.moon.sign}, ${c.moon.nakshatra} nakshatra`,
      c.lagna ? `Rising sign ${c.lagna.sign}` : "Rising sign unknown (no birth time)",
    ],
    confidence: moonUnc ? "low" : "high",
  });

  for (const p of c.planets) {
    if (!(p.planet in PLANET_TOPIC)) continue;
    const pol = DIGNITY_POL[p.dignity] ?? 0;
    const notable = p.dignity in DIGNITY_POL;
    const ev = [`${p.planet} ${Math.floor(p.degree)}° ${p.sign}${p.house ? `, house ${p.house}` : ""}`, `dignity: ${p.dignity}`];
    out.push({
      id: `chart.${side}.placement.${p.planet.toLowerCase()}`, scope: side, topic: PLANET_TOPIC[p.planet], polarity: pol,
      weight: notable ? 0.75 : 0.4,
      title: `${n}'s ${p.planet} in ${p.sign}${notable ? ` (${p.dignity})` : ""}`,
      evidence: ev, confidence: conf(p.planet === "Moon" && moonUnc),
    });
    if (p.retrograde && !["Sun", "Moon"].includes(p.planet)) {
      out.push({
        id: `chart.${side}.retro.${p.planet.toLowerCase()}`, scope: side, topic: PLANET_TOPIC[p.planet], polarity: 0, weight: 0.55,
        title: `${n}'s ${p.planet} was retrograde at birth`, evidence: [`${p.planet} in ${p.sign}`, "retrograde at birth"], confidence: "high",
      });
    }
    if (p.combust) {
      out.push({
        id: `chart.${side}.combust.${p.planet.toLowerCase()}`, scope: side, topic: PLANET_TOPIC[p.planet], polarity: -1, weight: 0.5,
        title: `${n}'s ${p.planet} is combust (too close to the Sun)`, evidence: [`${p.planet} in ${p.sign}`, "combust: within the Sun's orb"], confidence: conf(),
      });
    }
  }

  // Engine v5 depth (absent on charts stored before it deployed): nakshatra lore, the Moon's dispositor, lagna lord,
  // Ashtakavarga extremes. Bindu counts are digits: free copy can't use them, paid copy may (fact-backed numbers).
  const nk = c.moon_nakshatra;
  if (nk) {
    out.push({
      id: `chart.${side}.nakshatra`, scope: side, topic: "identity", polarity: 0, weight: 0.85,
      title: `${n}'s Moon nakshatra ${nk.nakshatra}, pada ${nk.pada}`,
      evidence: [`ruled by ${nk.lord}, deity ${nk.deity}, symbol ${nk.symbol}`, `theme: ${nk.theme}`,
        `${nk.gana} gana${c.moon.yoni ? `, ${c.moon.yoni} yoni` : ""}`, `pada ${nk.pada} falls in ${nk.pada_navamsa} navamsa`],
      confidence: c.moon.uncertain?.nakshatra ? "low" : "high",
    });
  }
  const dp = c.moon_dispositor;
  if (dp && !dp.own_sign) {
    out.push({
      id: `chart.${side}.dispositor`, scope: side, topic: "emotions", polarity: DIGNITY_POL[dp.dignity ?? ""] ?? 0, weight: 0.55,
      title: `${n}'s Moon is hosted by ${dp.lord} (the lord of the Moon's sign)`,
      evidence: [`${dp.lord} in ${dp.sign}, house ${dp.house_from_moon} from the Moon${dp.house ? `, house ${dp.house} from the lagna` : ""}`,
        ...(dp.dignity ? [`${dp.lord} dignity: ${dp.dignity}`] : [])],
      confidence: moonUnc ? "low" : conf(),
    });
  }
  const ll = c.lagna_lord;
  if (c.lagna && ll) {
    out.push({
      id: `chart.${side}.lagna`, scope: side, topic: "identity", polarity: DIGNITY_POL[ll.dignity] ?? 0, weight: 0.7,
      title: `${n}'s lagna ${c.lagna.sign}, lagna lord ${ll.planet} in house ${ll.house}`,
      evidence: [`lagna ${c.lagna.sign}`, `lagna lord ${ll.planet} in ${ll.sign}, house ${ll.house}`, `dignity: ${ll.dignity}`,
        ...(c.lagna_nakshatra ? [`lagna in ${c.lagna_nakshatra.nakshatra} nakshatra`] : [])],
      confidence: "high",
    });
  }
  const av = c.ashtakavarga;
  if (av?.sav?.length === 12) {
    const SIGNS_EN = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
    const ref = c.lagna ? c.lagna.sign_index : c.moon.sign_index, refName = c.lagna ? "lagna" : "Moon";
    const idx = [...av.sav.keys()];
    const hi = idx.reduce((a, b) => (av.sav[b] > av.sav[a] ? b : a)), lo = idx.reduce((a, b) => (av.sav[b] < av.sav[a] ? b : a));
    const h = (s: number) => ((s - ref + 12) % 12) + 1;
    out.push({
      id: `chart.${side}.ashtakavarga`, scope: side, topic: "strength", polarity: 0, weight: 0.5,
      title: `${n}'s strongest and weakest signs by Ashtakavarga`,
      evidence: [`strongest: ${SIGNS_EN[hi]} (house ${h(hi)} from the ${refName}), ${av.sav[hi]} bindus`,
        `weakest: ${SIGNS_EN[lo]} (house ${h(lo)} from the ${refName}), ${av.sav[lo]} bindus`,
        `average ${Math.round(av.sav_par)} bindus per sign`],
      confidence: av.lagna_included ? "high" : "medium",
    });
  }

  for (const y of c.yogas ?? []) {
    if (!y.present || !y.evaluated) continue;
    const kema = y.name.toLowerCase().startsWith("kemadruma");
    const pol = kema ? (y.cancelled ? 0 : -1) : y.strength === "strong" || y.strength === "full" || y.strength === "maha" ? 2 : y.strength === "weak" || y.strength === "dainya" ? 0 : 1;
    const who = y.planets?.length ? y.planets.join(", ") : y.planet && !y.name.includes(y.planet) ? y.planet : "";
    const label = `${y.name}${who ? ` (${who})` : ""}`;
    out.push({
      id: `chart.${side}.yoga.${slug(label)}`, scope: side, topic: kema ? "emotions" : "strength", polarity: pol, weight: 0.65,
      title: `${label} yoga in ${n}'s chart${y.cancelled ? ", but cancelled" : y.strength ? ` (${y.strength})` : ""}`,
      evidence: [...y.evidence.slice(0, 3), `rule: ${y.rule}`].map(jyotishWords), confidence: y.needs_birth_time && !c.time_known ? "medium" : conf(),
    });
  }

  const varg = c.navamsa?.vargottama ?? [];
  if (varg.length) {
    out.push({
      id: `chart.${side}.vargottama`, scope: side, topic: "strength", polarity: 1, weight: 0.45,
      title: `${n} has vargottama ${varg.join(", ")}`, evidence: [`${varg.join(", ")} in the same sign in D1 and D9`], confidence: conf(),
    });
  }

  const d = c.dasha?.current;
  if (d) {
    const pol = HEAVY.has(d.maha) ? -1 : SUPPORTIVE.has(d.maha) ? 1 : 0;
    const approx = d.approximate ? ["approximate: birth time unknown"] : [];
    out.push({
      id: `chart.${side}.dasha.now`, scope: side, topic: "timing", polarity: pol, weight: 0.7,
      title: `${n} is in a ${d.maha}–${d.antar} period`,
      evidence: [`${d.maha} mahadasha ${fmtDate(d.maha_start)} to ${fmtDate(d.maha_end)}`, `${d.antar} antardasha ${fmtDate(d.start)} to ${fmtDate(d.end)}`, ...approx],
      confidence: d.approximate ? "low" : "high",
    });
    const all = (c.dasha?.antardashas ?? []).flatMap((m) => m.antardashas.map((x) => ({ ...x, maha: m.maha })));
    const next = all.find((x) => x.start === d.end);
    if (next) {
      out.push({
        id: `chart.${side}.dasha.next`, scope: side, topic: "timing", polarity: HEAVY.has(next.lord) ? -1 : SUPPORTIVE.has(next.lord) ? 1 : 0, weight: 0.5,
        title: `${n}'s next period: ${next.maha}–${next.lord}`,
        evidence: [`${next.maha}–${next.lord} from ${fmtDate(next.start)} to ${fmtDate(next.end)}`, ...approx],
        confidence: d.approximate ? "low" : "high",
      });
    }
  }

  const m = c.manglik;
  if (m) {
    const houses = m.houses;
    const ev = [
      houses?.lagna != null ? `Mars in house ${houses.lagna} from the rising sign` : null,
      houses ? `Mars in house ${houses.moon} from the Moon` : null,
      ...(m.flag ? m.cancellations.map((x) => `cancelled: ${x.rule.replace(/_/g, " ")}`) : []), // "not Manglik" needs no cancellations
      "rule: Mars in 1, 2, 4, 7, 8 or 12",
    ].filter((x): x is string => !!x);
    out.push({
      id: `chart.${side}.manglik`, scope: side, topic: m.flag && m.effective ? "red_flag" : "strength",
      polarity: m.flag && m.effective ? -1 : 0, weight: m.flag ? 0.6 : 0.3,
      title: m.flag ? (m.effective ? `${n} is Manglik` : `${n} is Manglik, but it's cancelled`) : `${n} is not Manglik`,
      evidence: ev, confidence: c.time_known ? "high" : "medium",
    });
  }
  return out;
}

/**
 * The engine names a few chart contacts with general astronomy words; the product speaks classical Jyotish only
 * (owner, 16 Dec): same-rashi contact = yuti, mutual 7th = samasaptaka, 5th/9th = trikona, 6/8 = shadashtaka,
 * elements = tattva, cardinal/fixed/mutable = chara/sthira/dvisvabhava. Applied to engine strings before anyone sees them.
 */
const JYOTISH_WORDS: [RegExp, string | ((m: string) => string)][] = [
  [/\bgraha_maitri\b/gi, "Graha Maitri"], [/\b(varna|vashya|tara|yoni|gana|bhakoot|nadi) koota\b/g, (m) => m.charAt(0).toUpperCase() + m.slice(1)],
  [/\bconjunction by sign\b/gi, "yuti (same rashi)"],
  [/\bby conjunction, exchange or mutual aspect\b/gi, "by yuti (same rashi), parivartana (sign exchange) or mutual drishti"],
  [/\bconjunct by sign\b/gi, "together in one rashi"],
  [/\bopposition \(7th\)/gi, "samasaptaka (7th from each other)"],
  [/\bSun-Moon opposition\b/g, "Surya-Chandra samasaptaka"],
  [/\btrine \((\d+)th( from \w+)?\)/gi, "trikona ($1th$2)"],
  [/\btrine\b/gi, "trikona"],
  [/\bincompatible elements\b/gi, "unfriendly tattvas"],
  [/\bcompatible elements\b/gi, "friendly tattvas"],
  [/\bMoons in same element\b/gi, "both Chandras in the same tattva"],
  [/\bmovable signs\b/gi, "chara rashis"], [/\bfixed signs\b/gi, "sthira rashis"], [/\bdual signs\b/gi, "dvisvabhava rashis"],
  [/\bascendants\b/gi, "lagnas"], [/\bascendant\b/gi, "lagna"],
  [/\b(?:same|matching) element\b/gi, "same tattva"],
  [/\(fire, /g, "(Agni tattva, "], [/\(earth, /g, "(Prithvi tattva, "], [/\(air, /g, "(Vayu tattva, "], [/\(water, /g, "(Jala tattva, "],
  [/, movable\)/g, ", chara rashi)"], [/, fixed\)/g, ", sthira rashi)"], [/, dual\)/g, ", dvisvabhava rashi)"],
];
export const jyotishWords = (s: string) => JYOTISH_WORDS.reduce((t, [rx, to]) => t.replace(rx, to as string), s);

/** Pair facts: engine findings + koota and dosha facts. Paid content only. */
export function pairFacts(m: MatchV2, L: Labels): Fact[] {
  const out: Fact[] = m.compatibility.findings.map((f) => ({
    id: f.id, scope: "pair" as const, topic: f.topic, polarity: f.polarity, weight: f.weight,
    title: jyotishWords(subLabels(f.title, L)), evidence: f.evidence.map((e) => jyotishWords(subLabels(e, L))), confidence: f.confidence,
  }));
  const g = m.guna_milan;
  out.push({
    id: "koota.total", scope: "pair", topic: "strength", polarity: g.total >= 25 ? 1 : g.total < 18 ? -1 : 0, weight: 0.8,
    title: `Guna Milan ${g.total}/36 (${g.band})`,
    evidence: [`${g.total} of 36 gunas`, `score ${g.score_100}/100`, ...(g.uncertain ? ["birth time missing: score may shift ±2"] : [])],
    confidence: g.uncertain ? "medium" : "high",
  });
  for (const k of g.kootas) {
    const r = k.max ? k.score / k.max : 0;
    const det = kootaDetail(k.name, k.detail);
    out.push({
      id: `koota.${k.name}`, scope: "pair", topic: KOOTA_TOPIC[k.name] ?? "strength", polarity: r >= 0.75 ? 1 : r <= 0.25 ? -1 : 0,
      weight: 0.5, title: `${KOOTA_TITLE[k.name] ?? k.name}: ${k.score}/${k.max}`,
      evidence: [`${KOOTA_TITLE[k.name] ?? k.name} ${k.score} of ${k.max}`, ...(det ? [det] : [])],
      confidence: g.uncertain ? "medium" : "high",
    });
  }
  const dc = m.compatibility.dosha_cancellations;
  for (const name of ["nadi", "bhakoot"] as const) {
    const x = dc[name];
    if (!x?.present) continue;
    out.push({
      id: `dosha.${name}`, scope: "pair", topic: name === "nadi" ? "family" : "red_flag", polarity: x.cancelled ? 0 : -1, weight: 0.6,
      title: `${name === "nadi" ? "Nadi" : "Bhakoot"} dosha${x.cancelled ? ", cancelled" : ""}`,
      evidence: [`${name === "nadi" ? "Nadi" : "Bhakoot"} koota scored 0`, x.cancelled && x.reason ? `cancelled: ${x.reason}` : "no classical cancellation applies"],
      confidence: "high",
    });
  }
  return out;
}

/** Labels used in every AI prompt: the model never sees nicknames. */
export const ANON: Labels = { a: "Person A", b: "Person B" };

/** Put real labels back into model text (server-side, after validation). No-op when names are hidden. */
export function personalize(text: string, L: Labels): string {
  if (L.a === ANON.a && L.b === ANON.b) return text;
  return text.replace(/\bPerson ([AB])\b/g, (_m, k: string) => (k === "A" ? L.a : L.b));
}

export function labelsFor(row: { a_nick: string; b_nick: string; hide_names: boolean }): Labels {
  return row.hide_names ? { a: "Person A", b: "Person B" } : { a: row.a_nick, b: row.b_nick };
}

/** Pools by use. Free: both people's own charts. Single: person A's own chart. Match: everything. */
export function factPool(m: MatchV2, L: Labels, use: "free" | "single" | "match"): Fact[] {
  const a = chartFacts(m.a, "a", L);
  if (use === "single") return a;
  const b = chartFacts(m.b, "b", L);
  if (use === "free") return [...a, ...b];
  return [...pairFacts(m, L), ...a, ...b];
}

/** Short display chips from cited facts' evidence (never from the model). Free chips drop degrees. */
export function chipsFor(cites: string[], byId: Map<string, Fact>, opts: { free?: boolean; max?: number; text?: string } = {}): string[] {
  const out: string[] = [];
  // Prefer the evidence line that shares the most capitalised words (planets, signs) with the paragraph.
  const words = new Set((opts.text ?? "").match(/\b[A-Z][a-z]+\b/g) ?? []);
  const score = (e: string) => (e.match(/\b[A-Z][a-z]+\b/g) ?? []).filter((w) => words.has(w)).length;
  for (const id of cites) {
    const f = byId.get(id);
    if (!f) continue;
    const ev = words.size ? [...f.evidence].sort((x, y) => score(y) - score(x)) : f.evidence;
    for (const raw of ev) {
      if (raw.startsWith("rule:") || raw.startsWith("dignity: neutral") || raw.startsWith("approximate")) continue;
      let c = raw;
      if (opts.free) {
        // Free payloads carry no digits at all (the score's hidden digits can never leak via a chip).
        c = c.replace(/\s*\d+(\.\d+)?°\s*/g, " in ").replace(/,\s*house \d+/, "").replace(/\s+/g, " ").trim();
        if (/\d/.test(c)) continue;
      }
      if (c.length > 40) c = c.slice(0, 39).trimEnd() + "…";
      if (!out.includes(c)) out.push(c);
      break; // one chip per cited fact keeps them scannable
    }
    if (opts.free && !out.length && !/\d/.test(f.title) && f.title.length <= 40) out.push(f.title);
    if (out.length >= (opts.max ?? 3)) break;
  }
  return out;
}
