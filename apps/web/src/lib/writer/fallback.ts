/**
 * Deterministic STRUCTURED writer, used when no AI provider is configured, the model is slow, or its output fails
 * validation. Same contract as the AI writer (every paragraph cites fact ids from the pool), but it writes no prose
 * of its own: each line is a computed fact in its own plain wording (the fact's title, plus the classical rule or the
 * placement it rests on), with structural labels ("Biggest fight trigger", "Lean on"). No banks, no random or seeded
 * picks: the same chart always gives the same lines, and nothing appears that the engine did not compute (owner, 16 Dec).
 */
import type { MatchV2 } from "../engine-types";
import type { Fact, Labels, Side } from "./facts";
import { noDigits } from "./id-facts";
import { SINGLE_STORY, MATCH_STORY } from "./report";
import type { FreeCopy, Para, PartOut, SectionOut, StorySlide } from "./validate";

export type Relationship = "partner" | "crush" | "ex" | "bestie" | "cofounder" | "roommate";

const rank = (f: Fact) => f.weight * Math.abs(f.polarity);
const byRank = (a: Fact, b: Fact) => rank(b) - rank(a) || b.weight - a.weight || a.id.localeCompare(b.id);
const sentence = (s: string) => (/[.!?]$/.test(s.trim()) ? s.trim() : s.trim() + ".");
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Whole sentences up to ~28 words (story slides), never cut mid-sentence unless one sentence is too long. */
function short(t: string, max = 28): string {
  const parts = t.match(/[^.!?]+[.!?]+['"’]?/g) ?? [t];
  let out = "";
  for (const p of parts) {
    const next = (out + " " + p.trim()).trim();
    if (next.split(/\s+/).length > max) break;
    out = next;
  }
  return out || t.split(/\s+/).slice(0, max).join(" ") + "…";
}

const ruleOf = (f: Fact) => f.evidence.find((e) => e.startsWith("rule:"))?.slice(5).trim();
const plainEv = (f: Fact) => f.evidence.filter((e) => !e.startsWith("rule:") && !e.startsWith("approximate"));
/** A fact as one structured line: its title, then the classical rule it rests on (or its first placement). */
export function factText(f: Fact, prefix = ""): string {
  const rule = ruleOf(f);
  const tail = rule ? `Rule: ${rule}` : plainEv(f)[0] ? cap(plainEv(f)[0]) : "";
  return `${prefix}${sentence(f.title)}${tail ? ` ${sentence(tail)}` : ""}`;
}

// ---------------- free remarks: each person's most distinctive computed fact, in its own words ----------------
/** What a dignity word means classically (the same meanings the AI gets in the GLOSSARY). */
const DIGNITY_MEANS: Record<string, string> = {
  exalted: "exalted (uchcha), at its peak strength",
  debilitated: "debilitated (neecha), in its weakest sign",
  own: "in its own sign (swakshetra), at home and steady",
  moolatrikona: "in its moolatrikona sign, very strong",
};
/** Free copy carries no digits at all: drop bracketed numbers ("(1/4/7/10)"), "pada 2", degrees and house numbers. */


type Pick = { text: string; cites: string[]; prio: number };

/** The most distinctive fact in one person's own chart, by a fixed priority (rarest first), written as a fact line. */
function standout(m: MatchV2, side: Side, facts: Fact[], L: Labels): Pick {
  const c = m[side];
  const n = L[side];
  const get = (id: string) => facts.find((f) => f.id === id);
  const out: Pick[] = [];
  for (const p of c.planets) {
    const id = `chart.${side}.placement.${p.planet.toLowerCase()}`;
    if (!get(id)) continue;
    const prio = p.dignity === "debilitated" ? 9 : p.dignity === "exalted" ? 8 : p.dignity === "own" || p.dignity === "moolatrikona" ? 5 : 0;
    if (prio) out.push({ text: `${n}'s ${p.planet} is in ${p.sign}, ${DIGNITY_MEANS[p.dignity]}.`, cites: [id], prio });
    const cid = `chart.${side}.combust.${p.planet.toLowerCase()}`;
    if (get(cid)) out.push({ text: `${n}'s ${p.planet} in ${p.sign} is combust (asta): so close to Surya that its voice gets drowned out.`, cites: [cid], prio: 6 });
    const rid = `chart.${side}.retro.${p.planet.toLowerCase()}`;
    if (get(rid)) out.push({ text: `${n}'s ${p.planet} in ${p.sign} was vakri (retrograde) at birth: strong, but it works slowly and from the inside.`, cites: [rid], prio: 6 });
  }
  for (const f of facts) {
    if (!f.id.startsWith(`chart.${side}.yoga.`) || f.polarity <= 0) continue;
    const rule = ruleOf(f);
    const r = rule ? noDigits(rule) : "";
    const ok = r && !/\d/.test(r) && r.split(/\s+/).length >= 4;
    out.push({ text: `${noDigits(f.title)}${ok ? `: ${r}` : ""}.`, cites: [f.id], prio: 7 });
  }
  const mg = get(`chart.${side}.manglik`);
  if (mg && c.manglik?.flag && c.manglik.effective) out.push({ text: `${n} is Manglik: Mangal, the planet of energy and temper, sits in one of the six Manglik houses, and no classical rule cancels it.`, cites: [mg.id], prio: 4 });
  const nk = c.moon_nakshatra;
  if (nk && get(`chart.${side}.nakshatra`)) {
    out.push({ text: `${n}'s Chandra is in ${nk.nakshatra} nakshatra, ruled by ${nk.lord}. Its deity is ${nk.deity} and its symbol is ${nk.symbol}.`, cites: [`chart.${side}.nakshatra`], prio: 3 });
  }
  out.push({ text: `${n}: Chandra in ${c.moon.sign} (${c.moon.nakshatra} nakshatra), Surya in ${c.sun_sign_vedic}${c.lagna ? `, lagna (rising rashi) ${c.lagna.sign}` : ""}.`, cites: [`chart.${side}.core`], prio: 1 });
  return out.map((x) => ({ ...x, text: noDigits(x.text) })).sort((x, y) => y.prio - x.prio || x.cites[0].localeCompare(y.cites[0]))[0];
}

export function fallbackFree(m: MatchV2, facts: Fact[], L: Labels): FreeCopy {
  return {
    roasts: (["a", "b"] as const).map((key) => { const s = standout(m, key, facts, L); return { key, text: s.text, cites: s.cites }; }),
    teasers: [
      { id: "fight_trigger", title: "Biggest fight trigger" },
      { id: "red_flag_ranking", title: "Red flag ranking" },
      { id: "survival_tip", title: "Survival tip" },
    ],
  };
}

// ---------------- paid report ----------------
function topBy(facts: Fact[], pred: (f: Fact) => boolean, n: number) {
  const titles = new Set<string>();
  return facts.filter(pred).sort(byRank).filter((f) => !titles.has(f.title) && !!titles.add(f.title)).slice(0, n);
}

/** One engine finding can surface under several fact ids (guna.yoni_low ≈ koota.yoni, guna.nadi_dosha ≈ dosha.nadi). */
function findingKey(id: string) {
  const g = /^guna\.(yoni|maitri|gana|total|nadi|bhakoot)_/.exec(id) ?? /^(?:koota|dosha)\.(yoni|graha_maitri|gana|total|nadi|bhakoot)$/.exec(id);
  return g ? "koota." + (g[1] === "maitri" ? "graha_maitri" : g[1]) : id;
}

/** Where the verdict points (the section that holds the finding), so it never repeats a finding's sentence. */
const AREA: Record<string, string> = {
  chemistry: "chemistry", communication: "communication", emotions: "emotional styles", fights: "fights", money: "plans together",
  long_term: "the long term", family: "the traditional checks", timing: "timing", red_flag: "the red flags", strength: "what already clicks",
};

const until = (f: Fact, i: number) => f.evidence[i]?.split(" to ")[1];

export function fallbackMatch(m: MatchV2, facts: Fact[], L: Labels): PartOut[] {
  const get = (id: string) => facts.find((f) => f.id === id);
  const pair = facts.filter((f) => f.scope === "pair" && !f.id.startsWith("koota.") && !f.id.startsWith("dosha."));
  const sections: SectionOut[] = [];
  // Each finding is used at most once in the report body (the verdict only points back to it).
  const used = new Set<string>();
  // Nadi/Bhakoot doshas are explained in their own section, so no earlier section may spend them.
  for (const id of ["dosha.nadi", "dosha.bhakoot"]) if (get(id)) used.add(findingKey(id));
  const usedTitles = new Set<string>(); // mirrored findings can share a title (A→B and B→A contacts)
  const fresh = (f: Fact) => !used.has(findingKey(f.id)) && !usedTitles.has(f.title);
  const take = <X extends Fact | undefined>(f: X): X => { if (f) { used.add(findingKey(f.id)); usedTitles.add(f.title); } return f; };
  const P = (f: Fact, prefix = ""): Para => ({ text: factText(take(f), prefix), cites: [f.id] });
  const firstOr = (list: Fact[], ...ids: string[]) => (list.length ? list : ids.map(get).filter((x): x is Fact => !!x && fresh(x)).slice(0, 1));
  const kootaPara = (id: string, why: string): Para | null => { const k = get(id); return k ? { text: `${sentence(take(k).title)} ${why}`, cites: [k.id] } : null; };

  sections.push({ id: "chemistry", paragraphs: firstOr(topBy(pair, (f) => f.topic === "chemistry" && fresh(f), 2), "koota.yoni", "koota.total").map((f) => P(f)) });
  const comm = firstOr(topBy(pair, (f) => (f.topic === "communication" || f.topic === "emotions") && fresh(f), 2), "koota.graha_maitri").map((f) => P(f));
  sections.push({ id: "communication", paragraphs: comm.length ? comm : [kootaPara("koota.total", "No separate communication contact fired between the two charts.")!] });

  const fights = topBy(pair, (f) => f.topic === "fights" && fresh(f), 3);
  const trigger = fights.filter((f) => f.polarity < 0)[0] ?? topBy(pair, (f) => f.polarity < 0 && fresh(f), 1)[0];
  const fp: Para[] = [];
  if (trigger) fp.push(P(trigger, "Biggest fight trigger: "));
  else {
    const g = [get("koota.gana"), get("koota.total")].find((x) => x && fresh(x));
    fp.push({ text: `No fight-trigger contact fired between the two charts.${g ? ` ${sentence(take(g).title)}` : ""}`, cites: [g?.id ?? "koota.total"] });
  }
  for (const f of fights) if (f !== trigger && fp.length < 3) fp.push(P(f));
  sections.push({ id: "fights", paragraphs: fp });

  const money = topBy(pair, (f) => f.topic === "money" && fresh(f), 2);
  if (money.length) sections.push({ id: "money", paragraphs: money.map((f) => P(f)) });
  else {
    const cites = ["chart.a.placement.jupiter", "chart.b.placement.jupiter"].filter((id) => get(id));
    const gu = cites.map((id) => get(id)!.title).join("; ");
    sections.push({ id: "money", paragraphs: [{ text: `No 2nd or 11th house contact fired between the two charts.${gu ? ` For reference: ${gu}.` : ""}`, cites: cites.length ? cites : ["koota.total"] }] });
  }

  const tp: Para[] = [];
  const an = get("chart.a.dasha.now"), bn = get("chart.b.dasha.now");
  const da = m.a.dasha?.current, db = m.b.dasha?.current;
  if (an && bn && da && db) {
    take(an); take(bn);
    tp.push({ text: `${L.a} is in a ${da.maha} Mahadasha (the long main chapter) with ${da.antar} Antardasha (the sub-chapter inside it) until ${until(an, 1)}. ${L.b} is in ${db.maha} Mahadasha with ${db.antar} Antardasha until ${until(bn, 1)}.`, cites: [an.id, bn.id] });
  }
  for (const f of topBy(pair, (f) => f.topic === "timing" && fresh(f), 1)) tp.push(P(f));
  const anx = get("chart.a.dasha.next"), bnx = get("chart.b.dasha.next");
  if (anx || bnx) {
    take(anx); take(bnx);
    const bits = [anx && `${L.a} moves to ${anx.evidence[0].replace(" to ", " until ")}`, bnx && `${L.b} moves to ${bnx.evidence[0].replace(" to ", " until ")}`].filter(Boolean);
    tp.push({ text: `Next sub-chapters: ${bits.join("; ")}.`, cites: [anx?.id, bnx?.id].filter((x): x is string => !!x) });
  }
  if (!tp.length) tp.push(kootaPara(get("koota.tara") ? "koota.tara" : "koota.total", "No dasha facts are available for this pair.")!);
  sections.push({ id: "next_12_months", paragraphs: tp.slice(0, 3) });

  // Red flags: the strongest negative findings not already used above; else the weakest unused koota.
  const worstAll = topBy(pair, (f) => f.polarity < 0, 1)[0]; // for the verdict's pointer only
  const neg = topBy(pair, (f) => f.polarity < 0 && fresh(f), 3);
  const flags = neg.length ? neg
    : facts.filter((f) => f.id.startsWith("koota.") && f.id !== "koota.total" && f.polarity <= 0 && fresh(f)).sort((x, y) => x.polarity - y.polarity || byRank(x, y)).slice(0, 1);
  sections.push({ id: "red_flags", paragraphs: flags.length
    ? flags.map((f, i) => ({ text: factText(take(f), `${i + 1}. `), cites: [f.id] }))
    : [{ text: "1. No negative contact fired beyond the ones above. Guna Milan facts are in the marksheet.", cites: ["koota.total"] }] });

  const dp: Para[] = [];
  for (const id of ["dosha.nadi", "dosha.bhakoot"]) {
    const f = get(id);
    if (f) dp.push({ text: `${sentence(f.title)} ${cap(sentence(f.evidence[0]))} ${cap(sentence(f.evidence[1]))}`, cites: [f.id] });
  }
  const ma = get("chart.a.manglik"), mb = get("chart.b.manglik");
  if (ma && mb) {
    take(ma); take(mb);
    const both = !!(m.a.manglik?.flag && m.b.manglik?.flag);
    dp.push({ text: `Manglik check (Mangal, the planet of energy and temper, in one of six touchy houses): ${ma.title}; ${mb.title}.${both ? " Both charts are Manglik, and by the classical rule that cancels the dosha for the pair." : ""}`, cites: [ma.id, mb.id] });
  }
  if (!dp.length) dp.push({ text: "No Nadi or Bhakoot dosha in this match: both kootas scored above zero.", cites: ["koota.nadi", "koota.bhakoot"].filter((id) => get(id)) });
  sections.push({ id: "doshas", paragraphs: dp.slice(0, 2) });

  // Lean on: the strongest supportive facts not used yet (what already works, from the charts).
  const seen = new Set<string>();
  const good = facts.filter((f) => f.scope === "pair" && f.id !== "koota.total" && f.polarity > 0 && fresh(f)).sort(byRank).filter((f) => !seen.has(f.topic) && seen.add(f.topic)).slice(0, 3);
  const tips = good.map((f) => ({ text: factText(take(f), "Lean on this: "), cites: [f.id] }));
  if (tips.length < 2) tips.push({ text: `Lean on the total: ${sentence(get("koota.total")!.title)}`, cites: ["koota.total"] });
  if (tips.length < 2) {
    const k = facts.filter((f) => f.id.startsWith("koota.") && f.id !== "koota.total" && f.polarity > 0).sort(byRank)[0];
    tips.push(k ? { text: `Lean on this koota: ${sentence(k.title)}`, cites: [k.id] } : { text: `Lean on what already works between ${L.a} and ${L.b}: ${sentence(get("koota.total")!.title)}`, cites: ["koota.total"] });
  }
  sections.push({ id: "survival_tips", paragraphs: tips });

  const g = m.guna_milan;
  const best = topBy(pair, (f) => f.polarity > 0, 1)[0];
  const worst = worstAll;
  const verdict: Para = {
    text: `Guna Milan ${g.total}/36 (${g.band}).${best ? ` Strongest area: ${AREA[best.topic] ?? AREA.strength}.` : ""}${worst && (!best || AREA[worst.topic] !== AREA[best.topic]) ? ` Handle with care: ${AREA[worst.topic] ?? AREA.red_flag}.` : ""}`,
    cites: ["koota.total", best?.id, worst?.id].filter((x, i, a): x is string => !!x && a.indexOf(x) === i),
  };

  const s = (id: string) => sections.find((x) => x.id === id)!.paragraphs[0];
  const story: StorySlide[] = [
    { kind: "intro", title: `${L.a} × ${L.b}`, body: `Two birth charts, one Guna Milan, every koota and contact computed.`, cites: ["chart.a.core", "chart.b.core"] },
    { kind: "score", title: `${g.score_100}/100`, body: `Guna Milan ${g.total}/36: ${g.band}.`, cites: ["koota.total"] },
    { kind: "chemistry", title: "Chemistry", body: short(s("chemistry").text), cites: s("chemistry").cites },
    { kind: "communication", title: "Communication", body: short(s("communication").text), cites: s("communication").cites },
    { kind: "fights", title: "Fights", body: short(s("fights").text), cites: s("fights").cites },
    { kind: "red_flag", title: "Top red flag", body: short(s("red_flags").text), cites: s("red_flags").cites },
    { kind: "timing", title: "Next 12 months", body: short(s("next_12_months").text), cites: s("next_12_months").cites },
    { kind: "tip", title: "Lean on this", body: short(s("survival_tips").text), cites: s("survival_tips").cites },
    { kind: "verdict", title: "Verdict", body: short(verdict.text), cites: verdict.cites },
  ];
  if (story.map((x) => x.kind).join() !== MATCH_STORY.join()) throw new Error("story order");
  return [{ sections: sections.slice(0, 5) }, { sections: sections.slice(5), verdict, story }];
}

const ORDER: Record<string, number> = { exalted: 5, moolatrikona: 4, own: 3, "great friend": 2.5, friend: 2, neutral: 1.5, enemy: 1, "great enemy": 0.5, debilitated: 0 };

export function fallbackSingle(m: MatchV2, facts: Fact[], L: Labels): PartOut[] {
  const c = m.a;
  const n = L.a;
  const get = (id: string) => facts.find((f) => f.id === id);
  const core = get("chart.a.core")!;
  const sections: SectionOut[] = [];

  const corePs: Para[] = [{ text: `${n}: Surya in ${c.sun_sign_vedic}, Chandra in ${c.moon.sign} (${c.moon.nakshatra} nakshatra), lagna (rising rashi) ${c.lagna?.sign ?? "unknown without a birth time"}.`, cites: [core.id] }];
  const nk = get("chart.a.nakshatra");
  if (nk) corePs.push({ text: `${sentence(nk.title)} ${cap(plainEv(nk).slice(0, 2).join("; "))}.`, cites: [nk.id] });
  sections.push({ id: "core", paragraphs: corePs });

  const placed = c.planets.filter((p) => get(`chart.a.placement.${p.planet.toLowerCase()}`))
    .sort((x, y) => (ORDER[y.dignity] ?? 1.5) - (ORDER[x.dignity] ?? 1.5) || x.planet.localeCompare(y.planet));
  const strongest = placed[0], weakest = placed[placed.length - 1];
  const pp: Para[] = [];
  const dig = (d: string) => DIGNITY_MEANS[d] ?? `in a ${d} sign`;
  if (strongest) pp.push({ text: `Strongest graha: ${strongest.planet}, ${dig(strongest.dignity)} in ${strongest.sign}.`, cites: [`chart.a.placement.${strongest.planet.toLowerCase()}`] });
  if (weakest && weakest !== strongest) pp.push({ text: `Weakest graha: ${weakest.planet}, ${dig(weakest.dignity)} in ${weakest.sign}.`, cites: [`chart.a.placement.${weakest.planet.toLowerCase()}`] });
  const quirk = facts.find((f) => /^chart\.a\.(combust|retro)\./.test(f.id));
  if (quirk) pp.push({ text: factText(quirk), cites: [quirk.id] });
  sections.push({ id: "power", paragraphs: pp.length ? pp : [{ text: `${n}'s grahas sit in neutral dignities: none exalted, own-sign or debilitated.`, cites: [core.id] }] });

  const yogas = facts.filter((f) => f.id.startsWith("chart.a.yoga.")).sort(byRank).slice(0, 2);
  sections.push({ id: "yogas", paragraphs: yogas.length ? yogas.map((f) => ({ text: factText(f), cites: [f.id] })) : [{ text: `None of the classical yogas the engine checks formed in ${n}'s chart.`, cites: [core.id] }] });

  const now = get("chart.a.dasha.now"), next = get("chart.a.dasha.next");
  const ep: Para[] = [];
  if (now) ep.push({ text: `${sentence(now.title)} ${cap(now.evidence[0])}; ${now.evidence[1]}.`, cites: [now.id] });
  if (next) ep.push({ text: `Next sub-period: ${next.evidence[0].replace(" to ", " until ")}.`, cites: [next.id] });
  sections.push({ id: "era", paragraphs: ep.length ? ep : [{ text: `${n}'s running dasha could not be read from this chart.`, cites: [core.id] }] });

  const mg = get("chart.a.manglik");
  sections.push({ id: "manglik", paragraphs: [mg
    ? { text: `${sentence(mg.title)} ${plainEv(mg).map(cap).join(". ")}.`.replace(/\.\./g, "."), cites: [mg.id] }
    : { text: `${n}'s Manglik status needs the full chart, which this reading does not have.`, cites: [core.id] }] });

  // Each finding is used once: red flags and tips skip anything the sections above already cite.
  const used = new Set(sections.flatMap((x) => x.paragraphs.flatMap((p) => p.cites)).filter((id) => id !== core.id));
  const neg = topBy(facts, (f) => f.polarity < 0 && !used.has(f.id), 2);
  neg.forEach((f) => used.add(f.id));
  sections.push({ id: "red_flags", paragraphs: neg.length
    ? neg.map((f, i) => ({ text: factText(f, `${i + 1}. `), cites: [f.id] }))
    : [{ text: `1. No placement with a negative reading remains beyond the ones above in ${n}'s chart.`, cites: [core.id] }] });

  const seen = new Set<string>();
  const good = [...facts].filter((f) => f.topic !== "identity" && f.polarity > 0 && !used.has(f.id)).sort(byRank).filter((f) => !seen.has(f.topic) && seen.add(f.topic)).slice(0, 3);
  const tips = good.map((f) => ({ text: factText(f, "Lean on this: "), cites: [f.id] }));
  if (tips.length < 2 && nk && !tips.some((t) => t.cites[0] === nk.id)) tips.push({ text: `Lean on your nakshatra: ${sentence(nk.title)}`, cites: [nk.id] });
  if (tips.length < 2) tips.push({ text: `Lean on the core: Chandra in ${c.moon.sign}, ${c.moon.nakshatra} nakshatra.`, cites: [core.id] });
  sections.push({ id: "survival_tips", paragraphs: tips });

  const verdict: Para = { text: `${n}'s chart in one line: ${strongest ? `${strongest.planet} is the strongest graha (${strongest.dignity})` : "no graha stands out by dignity"}${now ? `, running ${c.dasha?.current?.maha} Mahadasha with ${c.dasha?.current?.antar} Antardasha` : ""}.`, cites: [core.id, ...(now ? [now.id] : [])] };

  const s = (id: string) => sections.find((x) => x.id === id)!.paragraphs[0];
  const kinds: Record<string, string> = { core: "core", power: "power", yoga: "yogas", era: "era", manglik: "manglik", red_flag: "red_flags", tip: "survival_tips" };
  const titles: Record<string, string> = { core: "The core trio", power: "Graha strength", yoga: "Yogas", era: "Current dasha", manglik: "Manglik check", red_flag: "Red flag", tip: "Lean on this" };
  const story: StorySlide[] = SINGLE_STORY.map((kind) => {
    if (kind === "intro") return { kind, title: `${n}, decoded`, body: "Your own birth chart: dignities, yogas, dasha and Manglik, all computed.", cites: [core.id] };
    if (kind === "verdict") return { kind, title: "Verdict", body: short(verdict.text), cites: verdict.cites };
    const p = s(kinds[kind]);
    return { kind, title: titles[kind], body: short(p.text), cites: p.cites };
  });
  return [{ sections, verdict, story }];
}
