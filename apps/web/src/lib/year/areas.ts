/**
 * "Your year ahead" life areas (engine v6 `areas` + `travel`): plain-English wording of the computed facts. Pure, no I/O.
 * Every sentence is a fixed mapping from an engine fact (the graha, the house it moves through counted from Chandra or
 * the lagna, good or testing by classical Gochar, Ashtakavarga support, vedha, the dasha lord's tie, the double transit).
 * The AI (writer/year.ts) writes the reading from the same facts; these lines are what shows when it can't.
 * Very simple English; each Jyotish term is explained once in plain words. No outcome claims (CLAUDE.md 7).
 */
import { GRAHA_HI, HOUSE, MONTH_NAMES, ORD } from "./lines";

export type AreaKey = "career" | "money" | "love" | "study" | "travel" | "home" | "friends" | "self" | "inner";
export type Strength = "strong" | "good" | "mixed" | "demanding" | "quiet";
export type AreaEvidence = {
  kind: "gochar" | "inward" | "drishti" | "karaka" | "dasha" | "double"; graha: string | null; months: number[]; weight: number;
  effect: "supports" | "tests" | "mixed" | "blocked"; house?: number; from?: "chandra" | "lagna"; rashi?: string;
  classically_good?: boolean; bindus?: number; vedha_months?: number[]; level?: "maha" | "antar" | "pratyantar";
  links?: string[]; dignity?: string; rule: string;
};
export type AreaNatal = { kind: "lord" | "occupant" | "sav" | "karaka_natal" | "yoga"; graha?: string; house?: number; lord_in?: number;
  dignity?: string; name?: string; planets?: string[]; effect: string; bindus?: number; neecha_bhanga?: boolean; combust?: boolean; rule: string };
export type EngineArea = {
  key: AreaKey; title: string; houses: number[]; main: number[]; reference: "lagna" | "chandra"; strength: Strength; score: number;
  promise: number; promise_word: "strong" | "steady" | "needs effort"; peak_months: number[]; hard_months: number[];
  monthly: number[]; evidence: AreaEvidence[]; natal: AreaNatal[];
};
type Trig = { level?: string; graha?: string; house?: number; from?: string; double?: number };
export type EngineTravel = {
  verdict: "abroad" | "long" | "short" | "quiet"; abroad_months: number[]; long_months: number[]; short_months: number[];
  promise: { rule: string; graha: string; house?: number }[]; promise_strong: boolean; reference: "lagna" | "chandra";
  lord12: string; lord9: string; approximate: boolean;
  by_month: { month: number; abroad: { dasha: Trig[]; transit: Trig[] }; long: { dasha: Trig[]; transit: Trig[] }; short: string[] }[];
};

/** Display order and plain titles. */
export const AREA_ORDER: AreaKey[] = ["career", "money", "love", "study", "travel", "home", "friends", "self", "inner"];
export const AREA_TITLE: Record<AreaKey, string> = {
  career: "Career & work", money: "Money habits & earning", love: "Love & relationships", study: "Study & exams",
  travel: "Travel & abroad", home: "Home & family", friends: "Friends & network", self: "Confidence & self", inner: "Inner life & spirituality",
};
export const AREA_DEVA: Record<AreaKey, string> = {
  career: "कर्म", money: "धन", love: "प्रेम", study: "विद्या", travel: "यात्रा", home: "गृह", friends: "मित्र", self: "आत्म", inner: "मोक्ष",
};
/** What the area covers, in one line (house meanings). */
export const AREA_ABOUT: Record<AreaKey, string> = {
  career: "Your 10th house (work and name), 6th (daily grind) and 11th (rewards)",
  money: "Your 2nd house (saving habits) and 11th (earning and gains)",
  love: "Your 5th house (romance) and 7th (partnership), with Shukra",
  study: "Your 4th house (schooling), 5th (learning) and 9th (higher study), with Budh and Guru",
  travel: "Your 3rd house (short trips), 9th (long journeys) and 12th (foreign lands), with Rahu",
  home: "Your 4th house (home and peace of mind) and 2nd (family)",
  friends: "Your 11th house (friends and network) and 3rd (siblings and courage)",
  self: "Your 1st house (self and energy), with Surya",
  inner: "Your 9th house (faith and teachers) and 12th (letting go), with Ketu and Guru",
};
export const STRENGTH_WORD: Record<Strength, string> = { strong: "Strong", good: "Good", mixed: "Mixed", demanding: "Demanding", quiet: "Quiet" };
const RANK: Record<Strength, number> = { strong: 4, good: 3, mixed: 2, quiet: 1, demanding: 0 };

/** Which area matches the reader's chosen focus (and life stage). */
export function focusArea(focus: string, status?: string): AreaKey {
  if (focus === "career") return status === "student" ? "study" : "career";
  return ({ love: "love", self: "self", peace: "home", people: "friends" } as Record<string, AreaKey>)[focus] ?? "self";
}

/** Free view opens two areas in full: the strongest one and the one matching their focus (next strongest if equal). */
export function openAreas(areas: EngineArea[], focus: string, status?: string): AreaKey[] {
  const ranked = [...areas].sort((a, b) => RANK[b.strength] - RANK[a.strength] || b.score - a.score || AREA_ORDER.indexOf(a.key) - AREA_ORDER.indexOf(b.key));
  // no chosen focus: simply the two strongest areas
  if (focus === "whole") return ranked.slice(0, 2).map((a) => a.key);
  const f = focusArea(focus, status);
  const top = ranked.find((a) => a.key !== f)?.key;
  return [f, ...(top ? [top] : [])].filter((k) => areas.some((a) => a.key === k));
}

/** Each graha with a few plain words, used the first time it is named. */
export const GRAHA_PLAIN: Record<string, string> = {
  Sun: "Surya, the planet of confidence and authority", Moon: "Chandra, the planet of the mind",
  Mars: "Mangal, the planet of energy and drive", Mercury: "Budh, the planet of thinking and talking",
  Jupiter: "Guru, the planet of growth and teachers", Venus: "Shukra, the planet of love and comfort",
  Saturn: "Shani, the planet of hard work and patience", Rahu: "Rahu, the shadow planet of big wants and foreign things",
  Ketu: "Ketu, the shadow planet of letting go",
};
const LEVEL: Record<string, string> = { maha: "Mahadasha (main period)", antar: "Antardasha (sub-period)", pratyantar: "Pratyantardasha (short sub-period)" };

/** "February to June", "March and May", "all year". */
export function monthSpan(ms: number[]): string {
  if (!ms.length) return "";
  if (ms.length === 12) return "all year";
  const runs: number[][] = [];
  for (const m of [...ms].sort((a, b) => a - b)) { const r = runs[runs.length - 1]; if (r && m === r[r.length - 1] + 1) r.push(m); else runs.push([m]); }
  const ps = runs.flatMap((r) => r.length >= 3 ? [`${MONTH_NAMES[r[0] - 1]} to ${MONTH_NAMES[r[r.length - 1] - 1]}`] : r.map((m) => MONTH_NAMES[m - 1]));
  return ps.length === 1 ? ps[0] : `${ps.slice(0, -1).join(", ")} and ${ps[ps.length - 1]}`;
}
export const monthNames = (ms: number[]) => ms.map((m) => MONTH_NAMES[m - 1]);

const fromWord = (f?: string) => (f === "lagna" ? "your lagna (rising sign)" : "your Chandra");
const support = (b?: number) => b == null ? "" : b >= 5 ? "with strong support in your chart" : b === 4 ? "with average support in your chart" : "with thin support in your chart";

/**
 * One evidence item as a short, plain fact line (`dates` = false leaves out dasha month spans: public / free copy) ("Guru in Vrishabha, 11th from your Chandra, February to June: a good
 * place for it, with strong support in your chart"). `named` tracks grahas already explained in this block.
 */
export function evidenceLine(e: AreaEvidence, named = new Set<string>(), dates = true): string {
  // first mention: "Shani, the planet of hard work and patience," (the appositive closes before the verb)
  const g = e.graha ? (named.has(e.graha) ? GRAHA_HI[e.graha] : `${GRAHA_PLAIN[e.graha]},`) : "";
  if (e.graha) named.add(e.graha);
  const when = monthSpan(e.months);
  const h = e.house ? `${ORD(e.house)} house from ${fromWord(e.from)} (${HOUSE[e.house].short})` : "";
  switch (e.kind) {
    case "gochar": {
      const verdict = e.effect === "blocked" ? "a good place for it, but blocked by another planet (vedha)" : e.classically_good ? "a good place for it" : "a testing place for it";
      const sup = support(e.bindus);
      return `${g} moves through your ${h}${e.rashi ? ` in ${e.rashi}` : ""}, ${when}: ${verdict}${sup ? `, ${sup}` : ""}.`;
    }
    case "inward": return `${g} moves through your ${h}, ${when}. ${e.house === 12 ? "The 12th is the house of faraway places and letting go" : "The 9th is the house of long journeys, teachers and faith"}, so here it opens doors.`;
    case "drishti": return `${g} looks at your ${h}, ${when}. Guru's look protects what it sees.`;
    case "karaka": return `${g} guides this area: it sits in your ${h}, a ${e.classically_good ? "good" : "testing"} place for it, ${when}.`;
    // dasha month spans only when `dates` (owner's paid view): with the nakshatra they would pin the birth Chandra
    case "dasha": return `Your ${GRAHA_HI[e.graha!]} ${LEVEL[e.level!]} ${dates ? `runs ${when}` : "is running in the year ahead"}. ${GRAHA_HI[e.graha!]} ${andList((e.links ?? []).map(linkWords))}, so this area stays switched on.`;
    case "double": return `Guru and Shani both touch your ${h}, ${when}. When both do that, the area becomes active (the "double transit").`;
  }
}

const andList = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}` : xs[0] ?? "");

/** Engine dasha link → plain words: "owns the 10th and 11th" → "rules your 10th and 11th houses". */
function linkWords(l: string): string {
  if (l === "is the karaka") return "is the natural guide of this area";
  const own = l.match(/^owns the (.+)$/), sit = l.match(/^sits in the (.+)$/);
  if (own) return `rules your ${own[1]} ${own[1].includes(" and ") ? "houses" : "house"}`;
  if (sit) return `sits in your ${sit[1]} house at birth`;
  return l;
}

/** Natal promise as one plain line. */
export function natalLine(n: AreaNatal): string | null {
  const dig: Record<string, string> = { exalted: "at its strongest (exalted)", moolatrikona: "very strong", own: "at home in its own sign",
    "great friend": "in a friendly sign", friend: "in a friendly sign", neutral: "in a neutral sign", enemy: "in an uneasy sign",
    "great enemy": "in an uneasy sign", debilitated: "at its weakest (debilitated)" };
  if (n.kind === "lord" && n.graha && n.house) {
    const nb = n.neecha_bhanga ? ", with the weakness cancelled (Neecha Bhanga)" : "";
    return `The ruler of your ${ORD(n.house)} house is ${GRAHA_HI[n.graha]}, ${dig[n.dignity ?? "neutral"] ?? "in a neutral sign"}${nb}, sitting in your ${ORD(n.lord_in ?? 1)} house.`;
  }
  if (n.kind === "occupant" && n.graha && n.house) return `${GRAHA_HI[n.graha]} sits in your ${ORD(n.house)} house at birth.`;
  if (n.kind === "sav" && n.house) return `Your ${ORD(n.house)} house has ${n.effect === "supports" ? "more" : "fewer"} Ashtakavarga points (chart support) than average.`;
  if (n.kind === "karaka_natal" && n.graha) return `${GRAHA_HI[n.graha]}, the natural guide of this area, is ${dig[n.dignity ?? "neutral"] ?? "in a neutral sign"} in your birth chart.`;
  if (n.kind === "yoga" && n.name) return `You have ${n.name} yoga, a classical combination that helps this area.`;
  return null;
}

/** Where success shows, by house, in everyday words. */
const PLACE: Record<number, string> = {
  1: "your own confidence and energy", 2: "family matters and saving habits", 3: "bold moves, short trips and siblings",
  4: "home and peace of mind", 5: "romance, creative work and study", 6: "daily work and competition", 7: "partnerships",
  8: "research and deep change", 9: "higher study, teachers and long trips", 10: "work and how people see you",
  11: "your network and gains", 12: "rest, faraway places and letting go",
};

const OPEN: Record<Strength, (t: string) => string> = {
  strong: (t) => `${t} is one of your strongest areas in the year ahead.`,
  good: (t) => `${t} looks good in the year ahead.`,
  mixed: (t) => `${t} is mixed in the year ahead: real chances, with some slow stretches.`,
  demanding: (t) => `${t} asks for patience in the year ahead.`,
  quiet: (t) => `${t} is quiet in the year ahead: no big planet moves through it, so it runs on your own effort.`,
};

/** Facts-only reading of one area: "What's possible" (2-4 sentences) and "Where you can succeed" (1-2). */
export function areaFallback(a: EngineArea, travelLine?: string, dates = true): { possible: string; succeed: string } {
  const named = new Set<string>();
  const pos = a.evidence.filter((e) => e.effect === "supports");
  const neg = a.evidence.filter((e) => e.effect === "tests" || e.effect === "blocked");
  const s = [OPEN[a.strength](AREA_TITLE[a.key])];
  if (pos[0]) s.push(evidenceLine(pos[0], named, dates));
  if (neg[0]) s.push(evidenceLine(neg[0], named, dates));
  else if (pos[1]) s.push(evidenceLine(pos[1], named, dates));
  if (travelLine) s.push(travelLine);
  const best = pos.map((e) => e.house).filter((h): h is number => !!h && a.houses.includes(h));
  const where = [...new Set(best)].slice(0, 2).map((h) => PLACE[h]);
  const succeed = [
    where.length ? `You can do best in ${where.join(" and in ")}.` : a.strength === "quiet" ? "Steady effort works best here; nothing big pushes or blocks it." : "Small, steady steps work better here than big jumps.",
    a.peak_months.length ? `Your strongest months here: ${monthSpan(a.peak_months)}.` : "",
    a.hard_months.length ? `Go slow in ${monthSpan(a.hard_months)}.` : "",
  ].filter(Boolean).join(" ");
  return { possible: s.join(" "), succeed };
}

/** The travel verdict in one plain sentence (fact wording). */
export function travelLine(t: EngineTravel): string {
  const w = (ms: number[]) => monthSpan(ms);
  const approx = t.approximate ? " (birth time unknown, so this is read from your Chandra and is less exact)" : "";
  if (t.verdict === "abroad") return `Travel abroad: the year ahead shows a real window, ${w(t.abroad_months)}${approx}.`;
  if (t.verdict === "long") return `Long journeys: the year ahead shows a window for a long trip, ${w(t.long_months)}. No clear window for going abroad this year${approx}.`;
  if (t.verdict === "short") return `Mostly short trips in the year ahead, best ${w(t.short_months)}. No clear window for a long journey or going abroad${approx}.`;
  return `Travel is quiet in the year ahead: no clear travel window shows up${approx}.`;
}
export const TRAVEL_WORD: Record<EngineTravel["verdict"], string> = { abroad: "Abroad window", long: "Long-trip window", short: "Short trips", quiet: "Quiet" };

/** The travel triggers of the window months as plain lines (for the evidence list and the AI facts). */
export function travelEvidence(t: EngineTravel): string[] {
  const P: Record<string, (p: EngineTravel["promise"][number]) => string> = {
    lord12_chara: (p) => `the ruler of your 12th house (foreign lands), ${GRAHA_HI[p.graha]}, sits in a movable rashi`,
    lord9_chara: (p) => `the ruler of your 9th house (long journeys), ${GRAHA_HI[p.graha]}, sits in a movable rashi`,
    lords_9_12_linked: () => "the rulers of your 9th and 12th houses are linked",
    rahu_house: (p) => `Rahu, the planet of foreign things, sits in your ${ORD(p.house ?? 12)} house`,
    lagna_lord_12: (p) => `your lagna ruler ${GRAHA_HI[p.graha]} sits in the 12th house (foreign lands)`,
    chandra_chara: () => "your Chandra is in a movable rashi (a mind that likes to move)",
  };
  const out: string[] = [];
  if (t.promise.length) out.push(`Birth chart: ${t.promise.map((p) => P[p.rule]?.(p) ?? p.rule).join("; ")}.`);
  const ms = t.verdict === "abroad" ? t.abroad_months : t.verdict === "long" ? t.long_months : [];
  const row = t.by_month.find((r) => r.month === ms[0]);
  if (row && t.verdict !== "short") {
    const part = t.verdict === "abroad" ? row.abroad : row.long;
    const d = part.dasha.map((x) => `${GRAHA_HI[x.graha!]} ${LEVEL[x.level!]}`);
    const tr = part.transit.map((x) => x.double ? `Guru and Shani both touch your ${ORD(x.double)} house` : `${GRAHA_HI[x.graha!]} in your ${ORD(x.house!)} house from ${fromWord(x.from)}`);
    out.push(`In ${monthSpan(ms)}: ${[...d, ...tr].join("; ")}.`);
  }
  return out;
}

// ------------------------------------------------------------------------------------------ months: do / avoid
/** What to do and avoid when a month's lead graha is in a house: a fixed mapping by house and good / testing. */
const DO: Record<number, [string, string]> = {
  1: ["Start the habit you keep postponing, and show up in person.", "Keep your plans light and your sleep on time."],
  2: ["Talk things through at home and start a small saving habit.", "Choose your words with care and note what you spend."],
  3: ["Take the short trip, send the message, start the bold thing.", "Finish what you started before you add more."],
  4: ["Fix up your room or study corner and spend time with family.", "Protect your quiet time and your sleep at home."],
  5: ["Study, create and put your name on your work.", "Study in short, focused blocks and take breaks."],
  6: ["Clear pending work and set a simple daily routine.", "Keep a simple routine and rest well."],
  7: ["Team up, and have the honest talk you have been avoiding.", "Put plans with others in writing."],
  8: ["Go deep: research, learn a hidden skill.", "Keep a plan B and leave buffer time."],
  9: ["Meet mentors, sign up for a course, plan the long trip.", "Listen to elders and teachers, even when you disagree."],
  10: ["Ask for responsibility and make your work visible.", "Do the work quietly and keep a record of it."],
  11: ["Meet people, ask friends for intros, say yes to events.", "Spend time with a few close friends, not a crowd."],
  12: ["Rest, travel far, and close what is already ending.", "Sleep on time and watch where your money goes."],
};
const AVOID: Record<number, [string, string]> = {
  1: ["Don't shrink yourself in a group.", "Avoid fights just to prove a point."],
  2: ["Avoid impulse buys.", "Avoid harsh words with family and casual lending."],
  3: ["Don't wait for perfect timing.", "Avoid rushed travel and risky stunts."],
  4: ["Don't overbook your evenings.", "Avoid home arguments and big moves made in a hurry."],
  5: ["Don't hide your work.", "Avoid overthinking texts and risky bets."],
  6: ["Don't let small tasks pile up.", "Avoid office or college politics."],
  7: ["Don't go solo on shared plans.", "Avoid ultimatums with people close to you."],
  8: ["Don't overshare secrets.", "Avoid risky shortcuts."],
  9: ["Don't skip good advice.", "Avoid arguments about beliefs."],
  10: ["Don't let others take credit.", "Avoid clashes with seniors."],
  11: ["Don't skip the invite.", "Avoid group drama and lending to friends."],
  12: ["Don't hold on to what is over.", "Avoid late nights and needless spending."],
};
export function monthAdvice(house: number, good: boolean): { do: string; avoid: string } {
  const i = good ? 0 : 1;
  return { do: DO[house][i], avoid: AVOID[house][i] };
}

/** "4, 12 and 31 January" from ISO dates in one month. */
export function goodDaysLine(days: string[]): string {
  if (!days.length) return "";
  const n = days.map((d) => String(Number(d.slice(8, 10))));
  const m = MONTH_NAMES[Number(days[0].slice(5, 7)) - 1];
  return `${n.length > 1 ? `${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}` : n[0]} ${m}`;
}

// ------------------------------------------------------------------------------------------ hooks (free teasers)
/** Classical Gochar: the houses from Chandra where each graha is counted good. */
const GOOD_HOUSES: Record<string, number[]> = { Sun: [3, 6, 10, 11], Moon: [1, 3, 6, 7, 10, 11], Mars: [3, 6, 11], Mercury: [2, 4, 6, 8, 10, 11],
  Jupiter: [2, 5, 7, 9, 11], Venus: [1, 2, 3, 4, 5, 8, 9, 11, 12], Saturn: [3, 6, 11], Rahu: [3, 6, 11], Ketu: [3, 6, 11] };
const SHORT_PLAIN: Record<string, string> = {
  Sun: "Surya, the planet of confidence", Moon: "Chandra, the planet of the mind", Mars: "Mangal, the planet of drive",
  Mercury: "Budh, the planet of thinking", Jupiter: "Guru, the planet of growth", Venus: "Shukra, the planet of love",
  Saturn: "Shani, the planet of hard work", Rahu: "Rahu, the planet of big wants", Ketu: "Ketu, the planet of letting go",
};
const fromShort = (f?: string) => (f === "lagna" ? "your lagna" : "your Chandra");
const when = (ms: number[]) => (ms.length === 12 ? "all through the year ahead" : `in ${monthSpan(ms)}`);

/** Evidence a hook can be built from, best first: pointing the area's way, time-bound moves before the dasha. */
function hookEvidence(a: EngineArea): AreaEvidence[] {
  const want = a.strength === "demanding" ? "tests" : a.strength === "mixed" ? null : "supports";
  const fits = a.evidence.filter((e) => !want || e.effect === want || (want === "tests" && e.effect === "blocked"));
  const rest = a.evidence.filter((e) => !fits.includes(e));
  const order = (xs: AreaEvidence[]) => [...xs.filter((e) => e.kind !== "dasha" && e.house), ...xs.filter((e) => !(e.kind !== "dasha" && e.house))];
  return [...order(fits), ...order(rest)];
}

/**
 * One true, curious sentence for a LOCKED area, from its strongest evidence (engine facts only). It names the graha,
 * the house and the months of a transit (or the dasha lord, never its dates: public view) and stops there: what it
 * means for them, the other evidence and the advice stay in the paid reading. No outcome claims.
 */
export function areaHook(a: EngineArea, used: Set<string> = new Set()): string | null {
  // two areas often share their strongest planet: each locked card gets a different line where the facts allow
  const all = hookEvidence(a).map(hookLine);
  const pick = all.find((t) => !used.has(t)) ?? all[0] ?? null;
  if (pick) used.add(pick);
  return pick;
}
function hookLine(e: AreaEvidence): string {
  const g = e.graha ? SHORT_PLAIN[e.graha] : "";
  const h = e.house ? `your ${ORD(e.house)} house from ${fromShort(e.from)} (${HOUSE[e.house].area})` : "";
  const sup = e.bindus == null ? "" : e.bindus >= 5 ? ", with strong support in your chart" : e.bindus <= 3 ? ", with thin support in your chart" : "";
  switch (e.kind) {
    case "gochar":
      if (e.effect === "blocked") return `${cap(when(e.months))}, ${g}, crosses ${h}: a good spot for it, but another planet blocks it (vedha).`;
      if (e.classically_good && e.graha && GOOD_HOUSES[e.graha]?.length <= 4) return `${cap(when(e.months))}, ${g}, crosses ${h}, one of the few spots classical astrology counts as good for it${sup}.`;
      if (e.classically_good) return `${cap(when(e.months))}, ${g}, crosses ${h}, a spot classical astrology counts as good for it${sup}.`;
      return `${cap(when(e.months))}, ${g}, sits on ${h}${sup}: a stretch that asks for patience and a clear plan.`;
    case "inward": return `${cap(when(e.months))}, ${g}, moves through ${h}, the classic sign of ${e.house === 12 ? "ties to faraway places" : "long journeys and new teachers"}.`;
    case "drishti": return `${cap(when(e.months))}, Guru, the planet of growth, turns its protective look on ${h}.`;
    case "karaka": return `${cap(when(e.months))}, ${g} and the natural guide of this area, sits in ${h}, ${e.classically_good ? "a good place for it" : "a place that tests it"}.`;
    case "dasha": return `Your ${GRAHA_HI[e.graha!]} ${LEVEL[e.level!]} is running in the year ahead, and ${GRAHA_HI[e.graha!]} ${andList((e.links ?? []).map(linkWords))}, so this area stays switched on.`;
    case "double": return `${cap(when(e.months))}, Guru and Shani both touch ${h}: the "double transit", the classic signal that an area switches on.`;
  }
}
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Travel teaser: only a real abroad or long-journey window is named (with what drives it); months stay paid. */
export function travelHook(t: EngineTravel): string | null {
  if (t.verdict !== "abroad" && t.verdict !== "long") return null;
  const ms = t.verdict === "abroad" ? t.abroad_months : t.long_months;
  const row = t.by_month.find((r) => r.month === ms[0]);
  const part = row ? (t.verdict === "abroad" ? row.abroad : row.long) : null;
  const d = part?.dasha[0], tr = part?.transit[0];
  const why = d?.graha ? `your ${GRAHA_HI[d.graha]} ${LEVEL[d.level!] ?? "period"}`
    : tr?.double ? `Guru and Shani both touching your ${ORD(tr.double)} house`
      : tr?.graha ? `${GRAHA_HI[tr.graha]} moving through your ${ORD(tr.house!)} house from ${fromShort(tr.from)}` : "";
  const what = t.verdict === "abroad" ? "a real window to travel abroad" : "a window for a long journey";
  return `Your year ahead does show ${what}${why ? `, and ${why} is what opens it` : ""}${t.approximate ? " (read from your Chandra, as the birth time is unknown)" : ""}.`;
}

/** Month teaser: the band and the graha that leads the month, with its house from Chandra (fact only). */
export function monthHook(name: string, word: string, lead: string, house: number, good: boolean, bindus?: number): string {
  const sup = bindus == null ? "" : bindus >= 5 ? " with strong chart support" : bindus <= 3 ? " with thin chart support" : "";
  return `${name} is a ${word.toLowerCase()} month. ${SHORT_PLAIN[lead] ? `${SHORT_PLAIN[lead]},` : lead} leads it from your ${ORD(house)} house from Chandra (${HOUSE[house].area}), ${good ? "a good place for it" : "a testing place for it"}${sup}.`;
}
