/**
 * Words for "Ask one question" and "Big Decisions", every one a fixed mapping from a computed fact (engine v7,
 * services/astro/app/ask.py). Pure (client, server, tests). Three uses:
 *  - fact lines with ids for the AI writer (it only rewrites these; lib/writer/ask.ts),
 *  - the free teaser (the topic's strength label and one true hook line),
 *  - the facts-only answer shown when the AI is unavailable or fails validation (every Jyotish word explained the
 *    first time it appears, through `Explain`).
 * Tendencies only: no health, money-amount or marriage-outcome claims (CLAUDE.md 7).
 */
import type { DashaNow, EngineAsk, EngineDecide, Evidence, Hook, NatalEvidence, Strength, TopicKey, TopicReading } from "./types";

export const G: Record<string, string> = { Sun: "Surya", Moon: "Chandra", Mars: "Mangal", Mercury: "Budh", Jupiter: "Guru", Venus: "Shukra", Saturn: "Shani", Rahu: "Rahu", Ketu: "Ketu" };
const G_ABOUT: Record<string, string> = {
  Sun: "the planet of authority and confidence", Moon: "the planet of the mind and moods", Mars: "the planet of energy and drive",
  Mercury: "the planet of talk, trade and skill", Jupiter: "the planet of growth and teachers", Venus: "the planet of love and comfort",
  Saturn: "the planet of hard work and patience", Rahu: "the planet of big wants and foreign things", Ketu: "the planet of letting go",
};
export const HOUSE_AREA: Record<number, string> = {
  1: "self and confidence", 2: "family, speech and savings", 3: "courage, effort and short trips", 4: "home and peace of mind",
  5: "romance, creativity and study", 6: "daily work and routine", 7: "partners, marriage and trade", 8: "sudden change and research",
  9: "luck, teachers and long journeys", 10: "career and public image", 11: "gains, friends and wishes", 12: "letting go, expenses and foreign lands",
};
export const ORD = (n: number) => `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const idx = (ym: string) => Number(ym.slice(0, 4)) * 12 + Number(ym.slice(5, 7)) - 1;
const nowIdx = () => { const d = new Date(Date.now() + 5.5 * 3600_000); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
/** "YYYY-06" → "June" inside the next twelve months (no year number needed, owner 19 Dec: year-agnostic copy);
 *  further out, "June YYYY" so a 24-month window stays unambiguous. */
export const monthName = (ym: string) => {
  const i = idx(ym), n = nowIdx(), m = MONTHS[Number(ym.slice(5, 7)) - 1];
  // the reading windows start next month, so the next 12 months are n+1 … n+12 (this month says so plainly)
  return i > n && i <= n + 12 ? m : i === n ? `${m} (this month)` : `${m} ${ym.slice(0, 4)}`;
};
/** Month names only ("June"), for checking that a text names a month. */
export const monthWord = (ym: string) => MONTHS[Number(ym.slice(5, 7)) - 1];
/** ["YYYY-02","YYYY-03","YYYY-04","YYYY-09"] → "February to April and September". */
export function span(yms: string[]): string {
  if (!yms.length) return "";
  const s = [...yms].sort((a, b) => idx(a) - idx(b));
  const runs: string[][] = [];
  for (const m of s) { const r = runs[runs.length - 1]; if (r && idx(m) === idx(r[r.length - 1]) + 1) r.push(m); else runs.push([m]); }
  const part = (r: string[]) => {
    if (r.length === 1) return monthName(r[0]);
    const a = r[0], b = r[r.length - 1];
    return a.slice(0, 4) === b.slice(0, 4) || monthName(a) === monthWord(a) ? `${monthWord(a)} to ${monthName(b)}` : `${monthName(a)} to ${monthName(b)}`;
  };
  const parts = runs.map(part);
  return parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

export const STRENGTH_WORD: Record<Strength, string> = { strong: "Strong", good: "Supportive", mixed: "Mixed", demanding: "Demanding", quiet: "Quiet" };
/** What the label means, in one plain line (labels are relative to the topic: "Strong" = the top ~15% of windows). */
export const STRENGTH_MEANS: Record<Strength, string> = {
  strong: "One of the better stretches your chart gets for this.",
  good: "Steady support, with clear good months.",
  mixed: "Real support and slow patches; timing matters.",
  demanding: "Asks for patience and preparation.",
  quiet: "No slow planet or dasha pushes this hard.",
};
const PHRASE: Record<TopicKey, string> = {
  career: "for career moves", study: "for study and exams", love: "for love and relationships", marriage: "for marriage talks and commitment",
  money: "for building better money habits", business: "for starting or growing your own thing", travel: "for travel",
  family: "for home and family", self: "for working on yourself",
};
const LINKS = (l: string[]) => l.join(" and ").replace(/the (\d+)(st|nd|rd|th)/g, "your $1$2 house");
const DIGNITY: Record<string, string> = {
  exalted: "exalted (at its very best)", moolatrikona: "in its favourite working rashi", own: "in its own rashi", "great friend": "in a very friendly rashi",
  friend: "in a friendly rashi", neutral: "in a neutral rashi", enemy: "in an uneasy rashi", "great enemy": "in a very uneasy rashi", debilitated: "debilitated (at its weakest)",
};
const LEVEL: Record<string, string> = { maha: "Mahadasha", antar: "Antardasha", pratyantar: "Pratyantardasha" };
const SHANI: Record<string, string> = {
  sade_sati_rising: "Sade Sati, first phase", sade_sati_peak: "Sade Sati, peak phase", sade_sati_setting: "Sade Sati, last phase",
  kantaka_shani: "Dhaiya (Shani 4th from Chandra)", ashtama_shani: "Dhaiya (Shani 8th from Chandra)",
};

// ------------------------------------------------------------------------------------------ explained words
const GLOSS: Record<string, string> = {
  Gochar: "Gochar (the planets' movement now)",
  Mahadasha: "Mahadasha (the long main chapter of your life right now)",
  Antardasha: "Antardasha (the sub-chapter inside it)",
  Pratyantardasha: "Pratyantardasha (the shorter part inside that)",
  Navamsa: "Navamsa (D9, the chart of partnership and inner strength)",
  Dashamsha: "Dashamsha (D10, the career chart)",
  Ashtakavarga: "Ashtakavarga (your chart's support points)",
  vedha: "vedha (a block from another planet)",
  drishti: "drishti (a planet's look at a house)",
  karaka: "karaka (the planet that naturally stands for this)",
  "double transit": "double transit (Guru and Shani both touching one house, the classic sign it gets busy)",
  lagna: "lagna (the rashi rising when you were born)",
  Chandra: "Chandra (the rashi your mind runs on, from your birth)",
  "Sade Sati": "Sade Sati (about seven and a half years of Shani near your Chandra: slow, serious lessons, not doom)",
  Dhaiya: "Dhaiya (about two and a half years of Shani 4th or 8th from your Chandra)",
  vargottama: "vargottama (in the same rashi in both charts, which makes it steadier)",
  yoga: "yoga (a special combination in your birth chart)",
};
/** Explains each Jyotish word once, the first time it is used. */
export class Explain {
  private seen = new Set<string>();
  w(term: keyof typeof GLOSS | string): string {
    if (this.seen.has(term) || !GLOSS[term]) return term;
    this.seen.add(term);
    return GLOSS[term];
  }
  g(graha: string): string {
    const n = G[graha] ?? graha;
    if (this.seen.has(graha)) return n;
    this.seen.add(graha);
    return `${n}, ${G_ABOUT[graha] ?? "a graha"},`;
  }
}
const ref = (from: string | undefined, x?: Explain) => from === "lagna" ? `from your ${x ? x.w("lagna") : "lagna"}` : `from your ${x ? x.w("Chandra") : "Chandra"}`;
const support = (b?: number) => b == null ? "" : b >= 5 ? "strong Ashtakavarga support" : b === 4 ? "average Ashtakavarga support" : "thin Ashtakavarga support";

/** One evidence item. Without `x` (facts for the AI): one terse line. With `x` (the facts-only answer): two or three
 * short sentences in plain English, every Jyotish word explained the first time. */
export function evidenceText(e: Evidence, x?: Explain): string {
  if (x) return plainEvidence(e, x);
  const g = e.graha ? G[e.graha] : "";
  const when = span(e.months);
  const h = e.house ? `your ${ORD(e.house)} house (${HOUSE_AREA[e.house]})` : "";
  switch (e.kind) {
    case "gochar": {
      const verdict = e.effect === "blocked" ? "a good house for it, but held back by vedha" : e.classically_good ? "a good house for it" : "a testing house for it";
      const sup = support(e.bindus);
      return `In Gochar, ${g} moves through ${h} ${ref(e.from)}${e.rashi ? ` in ${e.rashi}` : ""} in ${when}: ${verdict}${sup ? `, with ${sup}` : ""}.`;
    }
    case "inward":
      return `${g} moves through ${h} ${ref(e.from)} in ${when}: for this topic that turns things toward ${e.house === 12 ? "foreign lands" : "long journeys and learning"}.`;
    case "drishti":
      return `${g} has drishti on ${h} ${ref(e.from)} in ${when}, which protects it.`;
    case "karaka":
      return `${g}, the karaka of this topic, moves through your ${ORD(e.house!)} house ${ref(e.from)} in ${when}: ${e.effect === "supports" ? "a good place for it" : e.effect === "tests" ? "a testing place for it" : "a mixed place for it"}.`;
    case "dasha":
      return `Your ${g} ${LEVEL[e.level ?? "antar"]} runs in ${when}. ${g} ${LINKS(e.links ?? [])} (${ref(e.from)}), and sits ${DIGNITY[e.dignity ?? "neutral"]} in your birth chart, so it ${e.effect === "supports" ? "supports" : e.effect === "tests" ? "tests" : "brings up"} this topic.`;
    case "double":
      return `Guru and Shani both touch ${h} ${ref("lagna")} in ${when}: a double transit, so this part of life gets busy.`;
  }
}

const SUPPORT_PLAIN = (b?: number) => b == null ? "" : b >= 5 ? "strong" : b === 4 ? "average" : "thin";
/** "from January to June", "in June", "in January and July to November". */
export const whenPhrase = (yms: string[]) => { const t = span(yms); return /^[\w ]+ to [\w ]+$/.test(t) && !t.includes(" and ") ? `from ${t}` : `in ${t}`; };
function plainEvidence(e: Evidence, x: Explain): string {
  const g = e.graha ? x.g(e.graha) : "";
  const n = e.graha ? G[e.graha] : "";
  const when = whenPhrase(e.months);
  const h = e.house ? `your ${ORD(e.house)} house of ${HOUSE_AREA[e.house]}` : "";
  const from = e.from === "lagna" ? `counted from your ${x.w("lagna")}` : `counted from your ${x.w("Chandra")}`;
  switch (e.kind) {
    case "gochar": {
      const sup = SUPPORT_PLAIN(e.bindus);
      const verdict = e.effect === "blocked" ? `It is a good house for ${n}, but another planet blocks it, a ${x.w("vedha")}.`
        : e.classically_good ? `That is a good house for ${n}.` : `That is a testing house for ${n}.`;
      return `${g} moves through ${h}. This is ${x.w("Gochar")}, ${from}. It holds ${when}. ${verdict}${sup ? ` Your chart gives it ${sup} ${x.w("Ashtakavarga")} support there.` : ""}`;
    }
    case "inward":
      return `${g} moves through ${h}, ${from}, ${when}. For this question, that points toward ${e.house === 12 ? "foreign lands" : "long journeys and learning"}.`;
    case "drishti":
      return `${g} looks at ${h} (${x.w("drishti")}), ${from}, ${when}. That look protects this part of life.`;
    case "karaka":
      return `${g} is the ${x.w("karaka")} here. It moves through your ${ORD(e.house!)} house ${when}, which is ${e.effect === "supports" ? "a good place for it" : e.effect === "tests" ? "a testing place for it" : "a mixed place for it"}.`;
    case "dasha":
      return `You are in your ${n} ${x.w(LEVEL[e.level ?? "antar"])} ${when}. ${n} ${LINKS(e.links ?? [])}, so this period ${e.effect === "supports" ? "supports" : e.effect === "tests" ? "tests" : "brings up"} this question. In your birth chart ${n} is ${DIGNITY[e.dignity ?? "neutral"]}.`;
    case "double":
      return `Guru and Shani both touch ${h}, ${from}, ${when}. This is a ${x.w("double transit")}, so this part of life gets busy.`;
  }
}

export function natalText(e: NatalEvidence, x?: Explain): string | null {
  switch (e.kind) {
    case "lord":
      if (x) return `In your birth chart, ${x.g(e.graha!)} rules your ${ORD(e.house!)} house. It sits in your ${ORD(e.lord_in!)} house, ${DIGNITY[e.dignity ?? "neutral"]}${e.combust ? ", but combust (drowned out by Surya)" : ""}${e.neecha_bhanga ? ", with its weakness cancelled (Neecha Bhanga)" : ""}. ${e.effect === "supports" ? "That supports this." : e.effect === "tests" ? "That makes this harder work." : "That gives mixed results here."}`;
      return `In your birth chart, the lord of your ${ORD(e.house!)} house is ${G[e.graha!]} and it sits in your ${ORD(e.lord_in!)} house, ${DIGNITY[e.dignity ?? "neutral"]}${e.combust ? " but combust (drowned out by Surya)" : ""}${e.neecha_bhanga ? ", with its weakness cancelled (Neecha Bhanga)" : ""}: it ${e.effect === "supports" ? "supports" : e.effect === "tests" ? "tests" : "gives mixed results for"} this.`;
    case "occupant":
      return `${x ? x.g(e.graha!) : G[e.graha!]} sits in your ${ORD(e.house!)} house in your birth chart, which ${e.effect === "supports" ? "helps" : e.effect === "tests" ? "makes it harder work" : "is mixed"} here.`;
    case "sav":
      return `Your ${ORD(e.house!)} house has ${e.effect === "supports" ? "more" : "fewer"} ${x ? x.w("Ashtakavarga") : "Ashtakavarga"} support points than average (${e.bindus}).`;
    case "karaka_natal":
      return `${x ? x.g(e.graha!) : G[e.graha!]} the ${x ? x.w("karaka") : "karaka"} here, is ${DIGNITY[e.dignity ?? "neutral"]} in your birth chart.`;
    case "yoga":
      return `You have a ${e.name} ${x ? x.w("yoga") : "yoga"} in your birth chart${e.planets?.length ? ` (${e.planets.map((p) => G[p] ?? p).join(" and ")})` : ""}, which supports this.`;
  }
  return null;
}

export function dashaNowText(d: DashaNow[], x?: Explain): string {
  const name = (r: DashaNow) => `${G[r.graha]} ${x ? x.w(LEVEL[r.level]) : LEVEL[r.level]}`;
  const tie = d.filter((r) => r.links.length).map((r) => `${G[r.graha]} ${LINKS(r.links)}`);
  return `Right now you are in your ${d.map(name).join(", inside it your ")}.${tie.length ? ` For this topic: ${tie.join("; ")}.` : " None of these is tied directly to this topic, so the moving planets set the pace."}`;
}

const TILT_SIGNAL: Record<string, string> = {
  lord6: "your 6th lord (service and daily work) is strong or well placed", lords_10_6: "your 10th and 6th lords are linked (career through service)",
  shani_strong: "Shani, the karaka of service, is strong", shani_house: "Shani sits in your 6th or 10th house",
  lord7: "your 7th lord (trade and partners) is strong or in a pillar house", lords_10_7: "your 10th and 7th lords are linked (career through trade)",
  budh_strong: "Budh, the karaka of trade, is strong", rahu_house: "Rahu sits in your 3rd, 7th, 10th or 11th house (appetite for risk)",
  lord3: "your 3rd lord (initiative) is strong or well placed", mangal_house: "Mangal sits in your 3rd, 10th or 11th house (drive)",
  dhana_yoga: "a Dhana yoga links your wealth houses",
};
export function tiltText(t: NonNullable<TopicReading["tilt"]>): string {
  const lead = t.tilt === "business" ? "leans towards business or your own thing" : t.tilt === "job" ? "leans towards a job or service" : "shows both paths, with no strong lean";
  return `Job or business: your chart ${lead} (${t.business.length} classical signs for business, ${t.job.length} for a job). Business: ${t.business.map((s) => TILT_SIGNAL[s.signal]).join("; ") || "none"}. Job: ${t.job.map((s) => TILT_SIGNAL[s.signal]).join("; ") || "none"}.`;
}
const VDIG = (r: { dignity: string | null; vargottama?: boolean }) =>
  `${r.dignity === "exalted" ? "exalted there (very strong)" : r.dignity === "own" ? "in its own rashi there (steady)" : r.dignity === "debilitated" ? "debilitated there (needs effort)" : "average there"}${r.vargottama ? ", and in the same rashi in both charts (vargottama), which makes it steadier" : ""}`;
/** Navamsa in short sentences: one line of what it is, then one sentence per graha. */
function navPlain(rows: { graha: string; role: string; dignity: string | null; vargottama?: boolean }[], x: Explain): string {
  return `Your ${x.w("Navamsa")} shows the strength behind partnership. ${rows.slice(0, 3).map((g) => `${G[g.graha]} (${g.role}) is ${VDIG(g)}.`).join(" ")}`;
}
export function vargaText(kind: "navamsa" | "d10", rows: { graha: string; role: string; rashi: string; dignity: string | null; vargottama?: boolean }[]): string {
  return `${kind === "navamsa" ? "Navamsa (D9)" : "Dashamsha (D10)"}: ${rows.map((r) => `${G[r.graha]} (${r.role}) in ${r.rashi}, ${VDIG(r)}`).join("; ")}.`;
}
export function travelText(t: NonNullable<TopicReading["travel"]>): string {
  const v = t.verdict === "abroad" ? `a real window to go ABROAD in ${span(t.abroad)}`
    : t.verdict === "long" ? `no clear abroad window; a LONG JOURNEY window in ${span(t.long)}`
      : t.verdict === "short" ? `no clear abroad or long-journey window; mostly SHORT TRIPS, best in ${span(t.short)}` : "no clear travel window";
  return `Travel verdict (computed from classical foreign-travel combinations, the dasha and Gochar): ${v}.${t.promise_strong ? " Your birth chart carries the classical promise of foreign travel." : ""}${t.approximate ? " Read from Chandra (birth time unknown)." : ""}`;
}

// ------------------------------------------------------------------------------------------ hook (free teaser)
/** The one true line of the free teaser. Says which planet and house, never which months (the paid part). */
export function hookLine(h: Hook | null, r: TopicReading): string {
  if (!h) return `${STRENGTH_MEANS[r.strength]} The full answer names the planets, the dasha and the months behind it.`;
  if (h.kind === "double") return `Guru and Shani, the two slow planets, both touch your ${ORD(h.house)} house of ${HOUSE_AREA[h.house]} in ${h.count} of the next ${h.of} months: the classic sign that this part of life gets busy.`;
  if (h.kind === "dasha") return `The ${LEVEL[h.level]} you are in now, ${G[h.graha]}'s chapter of your life, ${LINKS(h.links)}: it is tied straight to this question.`;
  const verb = h.kind === "drishti" ? "looks at" : "moves through";
  return `${G[h.graha]}, ${G_ABOUT[h.graha]}, ${verb} your ${ORD(h.house)} house of ${HOUSE_AREA[h.house]} in ${h.count === h.of ? "every one" : h.count} of the next ${h.of} months.`;
}

// ------------------------------------------------------------------------------------------ facts for the writer
export type Fact = { id: string; text: string };
const houseList = (r: TopicReading) => r.houses.map((h) => `${ORD(h)} (${HOUSE_AREA[h]})`).join(", ");

/** One topic as cited facts. `p` = id prefix ("Q" for a question, "D.career" for a report section). */
export function topicFacts(p: string, r: TopicReading, months: number, nEv = 6): Fact[] {
  const F: Fact[] = [];
  F.push({ id: `${p}.summary`, text: `${r.title} over the next ${months} months: ${STRENGTH_WORD[r.strength]} (${STRENGTH_MEANS[r.strength]}). Best months: ${r.peak.length ? span(r.peak) : "no single month stands out"}. Harder months: ${r.hard.length ? span(r.hard) : "none stand out"}. Birth-chart promise: ${r.promise_word}. Houses read: ${houseList(r)}, counted from the ${r.reference === "lagna" ? "lagna" : "Chandra (birth time unknown)"}. Karakas: ${r.karakas.map((k) => G[k]).join(", ") || "none"}.` });
  r.evidence.slice(0, nEv).forEach((e, i) => F.push({ id: `${p}.e${i + 1}`, text: evidenceText(e) }));
  const natal = r.natal.map((e) => natalText(e)).filter(Boolean).slice(0, 4);
  if (natal.length) F.push({ id: `${p}.natal`, text: natal.join(" ") });
  if (r.dasha) {
    const ch = r.dasha.antar_changes.map((c) => `${G[c.antar]} Antardasha starts in ${monthName(c.ym)}${c.links.length ? ` (${G[c.antar]} ${LINKS(c.links)})` : ""}`);
    F.push({ id: `${p}.dasha`, text: `${dashaNowText(r.dasha.now)}${ch.length ? ` Next: ${ch.join("; ")}.` : ""}` });
  }
  if (r.double_transit.length) F.push({ id: `${p}.double`, text: r.double_transit.map((d) => `Double transit (Guru and Shani both touch the house) on your ${ORD(d.house)} house (${HOUSE_AREA[d.house]}) from the lagna in ${span(d.months)}.`).join(" ") });
  if (r.shani_phase.length) F.push({ id: `${p}.shani`, text: r.shani_phase.map((s) => `${SHANI[s.phase] ?? s.phase} in ${span(s.months)}.`).join(" ") });
  if (r.yogas.length) F.push({ id: `${p}.yoga`, text: `Yogas in the birth chart that belong to this topic: ${r.yogas.map((y) => `${y.name}${y.planets.length ? ` (${y.planets.map((g) => G[g] ?? g).join(", ")})` : ""}`).join("; ")}.` });
  if (r.navamsa) F.push({ id: `${p}.d9`, text: vargaText("navamsa", r.navamsa.grahas) });
  if (r.d10) F.push({ id: `${p}.d10`, text: vargaText("d10", r.d10.grahas) });
  if (r.tilt) F.push({ id: `${p}.tilt`, text: tiltText(r.tilt) });
  if (r.travel) F.push({ id: `${p}.travel`, text: travelText(r.travel) });
  return F;
}
export const askFacts = (a: EngineAsk): Fact[] => [
  { id: "Q.chart", text: `Birth Chandra in ${a.moon.rashi}, ${a.moon.nakshatra} nakshatra.${a.lagna ? ` Lagna ${a.lagna}.` : " Birth time unknown: houses counted from Chandra, less exact."} Window: ${span(a.window)}.` },
  ...topicFacts("Q", a.reading, a.months),
];

// ------------------------------------------------------------------------------------------ facts-only answer
export type AnswerText = { short: string; why: string[]; windows: string; do: string[]; avoid: string[]; caveat: string };

const DO: Record<TopicKey, [string, string]> = {
  career: ["Ask for the bigger role or apply for the switch", "Polish one skill your next role needs"],
  study: ["Lock a study plan and take the important tests", "Ask a teacher or senior to review your plan"],
  love: ["Have the honest conversation you have been putting off", "Plan time together that is not on a screen"],
  marriage: ["Start the serious family conversations", "Talk openly about what you each want from the next few years"],
  money: ["Start a fixed monthly saving habit", "Write down where your money goes for one month"],
  business: ["Test your idea with real customers first", "Talk to people who have built something similar"],
  travel: ["Prepare documents and plans early", "Save towards the trip in small steps"],
  family: ["Spend unhurried time at home", "Sort out one long-pending family matter calmly"],
  self: ["Start one small daily habit and keep it", "Say yes to one thing that stretches you"],
};
const AVOID: Record<TopicKey, string> = {
  career: "quitting on impulse or arguing with seniors", study: "cramming at the last minute", love: "testing people or jumping to conclusions",
  marriage: "deciding under pressure from others", money: "lending big or buying on impulse", business: "putting all your savings in at once",
  travel: "last-minute bookings and missing paperwork", family: "old arguments over small things", self: "comparing yourself with others online",
};

/** The answer, from the facts alone (shown when the AI can't write it). Every Jyotish word is explained once. */
export function fallbackAnswer(a: EngineAsk): AnswerText {
  const r = a.reading, x = new Explain(), topic = PHRASE[r.key];
  const short = {
    strong: `Yes, as a tendency: the next twelve months lean clearly in your favour ${topic}, best in ${span(r.peak) || "the middle of the year"}.`,
    good: `Mostly yes: the next twelve months give steady support ${topic}${r.peak.length ? `, best in ${span(r.peak)}` : ""}.`,
    mixed: `Mixed: there is real support ${topic}, but also slow patches, so timing matters more than usual.`,
    demanding: `Not the easiest stretch ${topic}: it asks for patience and preparation, and works better if you build slowly.`,
    quiet: `A quiet stretch ${topic}: no slow planet or dasha pushes it hard, so it moves at the pace you set.`,
  }[r.strength];
  const why: string[] = [];
  for (const e of r.evidence.slice(0, 3)) why.push(evidenceText(e, x));
  if (r.dasha && !r.evidence.some((e) => e.kind === "dasha")) why.push(dashaNowText(r.dasha.now, x));
  const nat = r.natal.map((e) => natalText(e, x)).find(Boolean);
  if (nat) why.push(nat);
  if (r.navamsa) why.push(navPlain(r.navamsa.grahas, x));
  if (r.tilt) why.push(tiltText(r.tilt));
  if (r.travel) why.push(travelText(r.travel).replace(/ABROAD|LONG JOURNEY|SHORT TRIPS/g, (m) => m.toLowerCase()));
  const windows = r.peak.length
    ? `Your best months for this: ${span(r.peak)}.${r.hard.length ? ` Go slower in ${span(r.hard)}.` : ""}`
    : `No single month stands out, so steady effort through the year works best.${r.hard.length ? ` Go slower in ${span(r.hard)}.` : ""}`;
  const [d1, d2] = DO[r.key];
  const doL = [r.peak.length ? `${d1} in ${monthName(r.peak[0])}.` : `${d1}.`, `${d2}.`];
  const avoid = [`Avoid ${AVOID[r.key]}${r.hard.length ? `, especially in ${span(r.hard)}` : ""}.`];
  const caveat = a.time_known
    ? "This shows the tendency of the time, not a fixed outcome. Your own choices and effort decide the rest."
    : "Your birth time is not known, so the houses are read from your Chandra, which is less exact. Treat this as a tendency.";
  return { short, why: why.slice(0, 5), windows, do: doL, avoid, caveat };
}

// ------------------------------------------------------------------------------------------ Big Decisions
export const DECIDE_SECTIONS: { key: "career" | "study" | "relationships" | "money" | "place" | "moves" | "remedies"; title: string; deva: string; inside: string }[] = [
  { key: "career", title: "Career path, job or business", deva: "करियर", inside: "10th, 7th and 11th houses, Shani, Budh and Surya, your dasha, the D10 career chart and the job-vs-business tilt" },
  { key: "study", title: "Studies and higher education", deva: "पढ़ाई", inside: "4th, 5th and 9th houses, Budh and Guru, and whether studying abroad shows up" },
  { key: "relationships", title: "Relationships and marriage timing", deva: "विवाह", inside: "5th and 7th houses, Shukra and Guru, Navamsa (D9) and the dasha windows for commitment talks" },
  { key: "money", title: "Money habits and earning windows", deva: "धन", inside: "2nd and 11th houses, Guru, Dhana yogas: when to save, when to build" },
  { key: "place", title: "Where to live, travel abroad", deva: "विदेश", inside: "12th, 9th and 4th houses, Rahu, the foreign-travel verdict and the home house" },
  { key: "moves", title: "Best months for big moves", deva: "मुहूर्त", inside: "All 24 months scored by Gochar and Ashtakavarga, with which part of life peaks when" },
  { key: "remedies", title: "Simple remedies", deva: "उपाय", inside: "Mantra, charity, colour and one habit for the planets your next two years lean on" },
];
/** Which engine topics feed each report section. */
export const SECTION_TOPICS: Record<string, (keyof EngineDecide["sections"])[]> = {
  career: ["career", "business"], study: ["study"], relationships: ["love", "marriage"], money: ["money"], place: ["travel", "family"],
};
const REMEDY_WHY: Record<string, string> = {
  sade_sati: "you are in Sade Sati during this window", dhaiya: "Shani's Dhaiya runs during this window",
  weak_maha: "it rules your Mahadasha and is weak in your birth chart", weak_antar: "it rules your Antardasha and is weak in your birth chart",
  antar: "it rules the Antardasha you are in, which sets the tone of these months",
};
export const remedyWhy = (why: string) => REMEDY_WHY[why] ?? (why.startsWith("karaka_") ? `it is the karaka of ${why.slice(7) === "home" ? "family" : why.slice(7)}, your most demanding area here` : "");

/** Report facts: D.<topic>.* per engine topic, plus D.moves and D.remedies. */
export function decideFacts(d: EngineDecide): Fact[] {
  const F: Fact[] = [{ id: "D.chart", text: `Birth Chandra in ${d.moon.rashi}, ${d.moon.nakshatra} nakshatra.${d.lagna ? ` Lagna ${d.lagna}.` : " Birth time unknown: houses counted from Chandra, less exact."} Window: ${span(d.window)}.` }];
  for (const [k, r] of Object.entries(d.sections)) F.push(...topicFacts(`D.${k}`, r, d.months, 3));
  F.push({ id: "D.moves", text: `Best months for big moves (Gochar score over all grahas): ${d.moves.best.map((m) => `${monthName(m.ym)} (${m.band}${m.peaks.length ? `; peaks for ${m.peaks.join(", ")}` : ""})`).join("; ") || "none stands out"}. Keep light: ${d.moves.light.map((m) => monthName(m.ym)).join(", ") || "none"}.` });
  F.push({ id: "D.remedies", text: d.remedies.map((r) => `${G[r.graha]}: because ${remedyWhy(r.why)}. Mantra "${r.mantra}" on ${r.day}s; give ${r.charity}; wear ${r.colour}; habit: ${r.habit}.`).join(" ") });
  return F;
}

export type SectionText = { summary: string; points: string[]; windows: string };
/** Facts-only report sections (the AI's words replace these when they pass validation). */
export function fallbackDecide(d: EngineDecide): Record<string, SectionText> {
  const out: Record<string, SectionText> = {};
  const x = new Explain();
  const seen = new Set<string>(); // a fact shows once in the report (the travel verdict lives in "where to live")
  for (const [key, topics] of Object.entries(SECTION_TOPICS)) {
    const rs = topics.map((t) => d.sections[t]);
    const main = rs[0];
    const summary = rs.map((r) => `${r.title}: ${STRENGTH_WORD[r.strength]}. ${STRENGTH_MEANS[r.strength]}`).join(" ");
    const points: string[] = [];
    for (const r of rs) {
      const e = r.evidence[0];
      if (e) points.push(evidenceText(e, x));
      if (r.tilt && !rs.slice(0, rs.indexOf(r)).some((o) => o.tilt)) points.push(tiltText(r.tilt));
      if (r.navamsa && !rs.slice(0, rs.indexOf(r)).some((o) => o.navamsa)) points.push(navPlain(r.navamsa.grahas, x));
      if (r.travel && key === "place") points.push(travelText(r.travel).replace(/ABROAD|LONG JOURNEY|SHORT TRIPS/g, (m) => m.toLowerCase()));
      if (r.travel && key === "study" && r.travel.verdict === "abroad") points.push(`Studying abroad: your chart shows a real window to go abroad in ${span(r.travel.abroad)}.`);
      if (r.key === "marriage" && r.dasha) points.push(dashaNowText(r.dasha.now, x));
    }
    if (main.d10) points.push(vargaText("d10", main.d10.grahas));
    const windows = rs.map((r) => `${r.title}: ${r.peak.length ? `best in ${span(r.peak)}` : "no single month stands out"}${r.hard.length ? `; go slower in ${span(r.hard)}` : ""}.`).join(" ");
    const fresh = points.filter((t) => { const k = t.replace(/\([^)]*\)/g, "").replace(/\s+/g, " ").slice(0, 70); if (seen.has(k)) return false; seen.add(k); return true; });
    out[key] = { summary, points: fresh.slice(0, 5), windows };
  }
  out.moves = {
    summary: d.moves.best.length ? `Your strongest months for big moves are ${span(d.moves.best.map((m) => m.ym))}.` : "No month stands far above the rest: steady moves work better than one big leap.",
    points: d.moves.best.map((m) => `${monthName(m.ym)}: ${m.band === "strong" ? "a strong" : "a good"} month overall${m.peaks.length ? `, and a peak for ${m.peaks.join(", ")}` : ""}.`),
    windows: d.moves.light.length ? `Keep ${span(d.moves.light.map((m) => m.ym))} light: finish work, don't start big things.` : "",
  };
  out.remedies = {
    summary: "Simple, classical and free or nearly free. Do them for calm and focus. They support you; they do not decide anything for you.",
    points: d.remedies.map((r) => `${G[r.graha]}: ${remedyWhy(r.why)}. Chant "${r.mantra}" on ${r.day}s, give ${r.charity}, wear a touch of ${r.colour}, and ${r.habit}.`),
    windows: "",
  };
  return out;
}

/** Two true hooks for the report's free preview: the job-vs-business tilt and the strongest section. No months. */
export function decideHooks(d: EngineDecide): string[] {
  const t = d.sections.career.tilt;
  const out: string[] = [];
  if (t) out.push(t.tilt === "both" ? `Job or business: your chart shows both paths (${t.business.length} classical signs for business, ${t.job.length} for a job). The report says which way to lean, and when.`
    : `Job or business: your chart leans towards ${t.tilt === "business" ? "business or your own thing" : "a job or service"} (${t[t.tilt].length} classical signs against ${t[t.tilt === "job" ? "business" : "job"].length}).`);
  const order: Strength[] = ["strong", "good", "mixed", "demanding", "quiet"];
  const best = Object.values(d.sections).sort((a, b) => order.indexOf(a.strength) - order.indexOf(b.strength) || b.score - a.score)[0];
  if (best) out.push(`Your strongest area over the next ${d.months} months: ${best.title.toLowerCase()} (${STRENGTH_WORD[best.strength]}). ${hookLine(best.hook, best)}`);
  return out;
}
