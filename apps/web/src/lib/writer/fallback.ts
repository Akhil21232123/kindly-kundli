/**
 * Deterministic RULE-BASED writer, used when ANTHROPIC_API_KEY is absent, the model is slow, or its output
 * fails validation. Same contract as the AI writer: every paragraph cites fact ids from the pool.
 * Pure: picks lines from templates keyed on computed facts. Seeded by check id, so a check always reads the same.
 */
import { rng } from "../copy";
import type { MatchV2 } from "../engine-types";
import type { Fact, Labels, Side } from "./facts";
import { SINGLE_STORY, MATCH_STORY } from "./report";
import type { FreeCopy, Para, PartOut, SectionOut, StorySlide } from "./validate";

export type Relationship = "partner" | "crush" | "ex" | "bestie" | "cofounder" | "roommate";

const pick = <T,>(r: () => number, arr: T[]): T => arr[Math.floor(r() * arr.length)];
const rank = (f: Fact) => f.weight * Math.abs(f.polarity);
const byRank = (a: Fact, b: Fact) => rank(b) - rank(a) || b.weight - a.weight || a.id.localeCompare(b.id);
const sentence = (s: string) => (/[.!?]$/.test(s) ? s : s + ".");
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

// ---------------- roast lines (about the stars, never the person) ----------------
// Several variants per fact so two friends with the same placement don't get the same line.
type T = Record<string, string[]>;
const DEBIL: T = {
  Sun: ["{n}'s Sun is debilitated in {sign}. Confidence loads like a reel on bad WiFi: it gets there, just needs a pep talk first.",
    "{n}'s Sun is debilitated in {sign}. Asks the group chat before ordering. Then orders what you ordered."],
  Moon: ["{n}'s Moon is debilitated in {sign}: feels everything at full volume, shows it on mute. Silent treatment is basically a hobby.",
    "{n}'s Moon is debilitated in {sign}. Says 'I'm over it' while very much not over it."],
  Mars: ["{n}'s Mars is debilitated in {sign}. Anger comes out as 'it's fine'. It is not fine, yaar.",
    "{n}'s Mars is debilitated in {sign}. Fights back exclusively through passive-aggressive reels."],
  Mercury: ["{n}'s Mercury is debilitated in {sign}. Texts arrive as voice notes, voice notes arrive as vibes.",
    "{n}'s Mercury is debilitated in {sign}. Explains a two-line plan in a long voice note. With a sequel."],
  Jupiter: ["{n}'s Jupiter is debilitated in {sign}. Gives advice like a LinkedIn post nobody asked for.",
    "{n}'s Jupiter is debilitated in {sign}. Learns every life lesson the scenic way."],
  Venus: ["{n}'s Venus is debilitated in {sign}. Romance, but with a checklist and tracked changes.",
    "{n}'s Venus is debilitated in {sign}. Plans the perfect date, then critiques it in real time."],
  Saturn: ["{n}'s Saturn is debilitated in {sign}. Discipline starts every Monday. Every single Monday.",
    "{n}'s Saturn is debilitated in {sign}. Patience? Buffering. Please wait."],
};
const EXALT: T = {
  Sun: ["{n}'s Sun is exalted in {sign}. Main character energy, certified by actual planets. Please clap.",
    "{n}'s Sun is exalted in {sign}. Walks in like the background music just started."],
  Moon: ["{n}'s Moon is exalted in {sign}. Emotionally stable? In this economy? Suspicious, but the chart says yes.",
    "{n}'s Moon is exalted in {sign}. The calm friend everyone trauma-dumps on. Charges zero, deserves a salary."],
  Mars: ["{n}'s Mars is exalted in {sign}. Gym at dawn, argument won by breakfast.",
    "{n}'s Mars is exalted in {sign}. Wins arguments before you've finished typing."],
  Mercury: ["{n}'s Mercury is exalted in {sign}. Wins every debate, then sends a summary doc.",
    "{n}'s Mercury is exalted in {sign}. Replies fast, spells correctly, and still finds a typo in yours."],
  Jupiter: ["{n}'s Jupiter is exalted in {sign}. The group chat's unofficial life coach, fees pending.",
    "{n}'s Jupiter is exalted in {sign}. Lucky enough to find a seat in the metro at rush hour."],
  Venus: ["{n}'s Venus is exalted in {sign}. Romantic to a dangerous degree. Has a playlist for every situationship.",
    "{n}'s Venus is exalted in {sign}. Writes the birthday post everyone else screenshots."],
  Saturn: ["{n}'s Saturn is exalted in {sign}. Has a five-year plan and a backup five-year plan.",
    "{n}'s Saturn is exalted in {sign}. Never late, never flaky, slightly judgemental about both."],
};
const OWN: T = {
  Sun: ["{n}'s Sun sits at home in {sign}. Walks into rooms like the playlist changed for them."],
  Moon: ["{n}'s Moon is at home in {sign}. Comfort food, comfort shows, comfort people. Strictly in that order."],
  Mars: ["{n}'s Mars is at home in {sign}. Competitive about Ludo. Very competitive about Ludo."],
  Mercury: ["{n}'s Mercury is at home in {sign}. Could talk their way out of a parking ticket."],
  Jupiter: ["{n}'s Jupiter is at home in {sign}. Annoyingly wise. Still forgets to reply."],
  Venus: ["{n}'s Venus is at home in {sign}. Aesthetic everything; even the grocery list has a theme."],
  Saturn: ["{n}'s Saturn is at home in {sign}. Hard work, early nights, quietly judging your sleep schedule."],
};
const RETRO: T = {
  Mercury: ["{n} was born with Mercury retrograde. Reads your message, drafts a reply, forgets it exists for days.",
    "{n} was born with Mercury retrograde. 'Seen' is a complete reply, apparently."],
  Venus: ["{n} was born with Venus retrograde. Ex-files never fully closed. Nostalgia is a lifestyle.",
    "{n} was born with Venus retrograde. Still rereads old chats for the plot."],
  Mars: ["{n} was born with Mars retrograde. Wins the argument in the shower, hours later."],
  Jupiter: ["{n} was born with Jupiter retrograde. Gives the best advice, follows none of it.",
    "{n} was born with Jupiter retrograde. Wise, but on a slight delay. Like a bad video call."],
  Saturn: ["{n} was born with Saturn retrograde. Deadlines are more like suggestions.",
    "{n} was born with Saturn retrograde. Finishes things. Eventually. Dramatically."],
};
const COMBUST: T = {
  Mercury: ["{n}'s Mercury is combust, sitting too close to the Sun. Thinks it, says it, regrets it. In that order.",
    "{n}'s Mercury is combust. The brain-to-mouth filter is on permanent leave."],
  Venus: ["{n}'s Venus is combust, burnt by the Sun. Love language: overthinking whether to text first."],
  Mars: ["{n}'s Mars is combust. Big energy, zero follow-through, maximum drama in between."],
  Jupiter: ["{n}'s Jupiter is combust. The wisdom is in there somewhere, buffering."],
  Saturn: ["{n}'s Saturn is combust. Rules? Never heard of them, but feels guilty anyway."],
  Moon: ["{n}'s Moon is close to the Sun. Moods change faster than Instagram trends."],
};
const YOGA: T = {
  budhaditya: ["{n} has Budhaditya yoga: Sun and Mercury together. Smart, and absolutely makes sure you know it."],
  gajakesari: ["{n} has Gajakesari yoga: Jupiter backing the Moon. Annoyingly lucky. Finds parking on the first try."],
  chandra_mangal: ["{n} has Chandra-Mangal yoga: Moon and Mars in combo. Feelings with a turbo button."],
  kemadruma: ["{n}'s Moon has no planetary neighbours (Kemadruma). Lone-wolf mode: replies 'I'm good' to everything."],
  hamsa: ["{n} has Hamsa yoga: Jupiter in a power spot. The friend everyone asks for advice. At midnight."],
  malavya: ["{n} has Malavya yoga: Venus in a power spot. Main-character aesthetics, side-character budget."],
  ruchaka: ["{n} has Ruchaka yoga: Mars in a power spot. Turns every board game into a final exam."],
  bhadra: ["{n} has Bhadra yoga: Mercury in a power spot. Could sell sand in Jaisalmer."],
  shasha: ["{n} has Shasha yoga: Saturn in a power spot. Owns a planner and actually uses it."],
  adhi: ["{n} has Adhi yoga: good planets lined up from the Moon. Things just work out for them. Rude."],
  neecha_bhanga: ["{n} has Neecha Bhanga: a weak planet that got rescued. Full comeback-arc energy."],
};
const MANGLIK = ["{n} is Manglik: Mars sits in a fiery house. Passion level: pressure cooker on the final whistle."];
const MOON_SIGN: T = {
  Aries: ["{n}'s Moon in Aries: feelings arrive like a food delivery. Fast, hot, slightly wrong order."],
  Taurus: ["{n}'s Moon in Taurus: comfort is the love language. Comfort and paneer."],
  Gemini: ["{n}'s Moon in Gemini: processes emotions by talking. To everyone. Except you."],
  Cancer: ["{n}'s Moon in Cancer: the Moon is literally home here. So are the mood swings."],
  Leo: ["{n}'s Moon in Leo: needs to feel special. Daily. With proof."],
  Virgo: ["{n}'s Moon in Virgo: shows love by correcting your grammar."],
  Libra: ["{n}'s Moon in Libra: wants peace so badly they'll start a war for it."],
  Scorpio: ["{n}'s Moon in Scorpio: feels everything, shows nothing, remembers forever."],
  Sagittarius: ["{n}'s Moon in Sagittarius: emotional support is a long drive and a bad joke."],
  Capricorn: ["{n}'s Moon in Capricorn: feelings? Scheduled for after the deadline."],
  Aquarius: ["{n}'s Moon in Aquarius: emotionally on airplane mode, intellectually fully online."],
  Pisces: ["{n}'s Moon in Pisces: absorbs everyone's mood like a sponge with WiFi."],
};

type Line = { text: string; cites: string[]; prio: number; tpl: string };

/** Candidate roast lines from one person's own-chart facts, best first. */
function roastCandidates(m: MatchV2, side: Side, facts: Fact[], L: Labels, seed = ""): Line[] {
  const c = m[side];
  const n = L[side];
  const has = (id: string) => facts.some((f) => f.id === id);
  const fill = (key: string, variants: string[], sign = "") => {
    const t = variants[Math.floor(rng(seed + side + key)() * variants.length)];
    return t.replaceAll("{n}", n).replaceAll("{sign}", sign);
  };
  const out: Line[] = [];
  const add = (key: string, variants: string[] | undefined, cite: string, prio: number, sign = "") => {
    if (variants?.length) out.push({ text: fill(key, variants, sign), cites: [cite], prio, tpl: key });
  };
  for (const p of c.planets) {
    const id = `chart.${side}.placement.${p.planet.toLowerCase()}`;
    if (!has(id)) continue;
    if (p.dignity === "debilitated") add(`debil.${p.planet}`, DEBIL[p.planet], id, 9, p.sign);
    if (p.dignity === "exalted") add(`exalt.${p.planet}`, EXALT[p.planet], id, 8, p.sign);
    if (p.dignity === "own" || p.dignity === "moolatrikona") add(`own.${p.planet}`, OWN[p.planet], id, 5, p.sign);
    const cid = `chart.${side}.combust.${p.planet.toLowerCase()}`;
    if (has(cid)) add(`combust.${p.planet}`, COMBUST[p.planet], cid, 7);
    const rid = `chart.${side}.retro.${p.planet.toLowerCase()}`;
    if (has(rid)) add(`retro.${p.planet}`, RETRO[p.planet], rid, 7);
  }
  for (const f of facts) {
    if (!f.id.startsWith(`chart.${side}.yoga.`)) continue;
    const key = Object.keys(YOGA).find((k) => f.id.slice(`chart.${side}.yoga.`.length).startsWith(k));
    if (key && !(key === "kemadruma" && f.polarity === 0)) add(`yoga.${key}`, YOGA[key], f.id, 6);
  }
  if (c.manglik?.flag && c.manglik.effective && has(`chart.${side}.manglik`)) add("manglik", MANGLIK, `chart.${side}.manglik`, 4);
  add(`moon.${c.moon.sign}`, MOON_SIGN[c.moon.sign] ?? ["{n}'s Moon sign runs the mood board. Proceed with snacks."], `chart.${side}.core`, 3);
  return out.sort((x, y) => y.prio - x.prio);
}

export function fallbackFree(m: MatchV2, facts: Fact[], L: Labels, seed: string, rel: Relationship): FreeCopy {
  // Pick among the two strongest kinds of fact for variety; never give both people the same template.
  let usedTpl = "";
  const roasts = (["a", "b"] as const).map((side) => {
    const cands = roastCandidates(m, side, facts, L, seed);
    const prios = [...new Set(cands.map((x) => x.prio))].slice(0, 2);
    const pool = cands.filter((x) => prios.includes(x.prio) && x.tpl !== usedTpl);
    const line = pick(rng(seed + side), pool.length ? pool : cands);
    usedTpl = line.tpl;
    return { key: side, text: line.text, cites: line.cites };
  });
  const r = rng(seed + "t");
  const fight: Record<Relationship, string[]> = {
    partner: ["Biggest fight trigger", "What starts your fights"], crush: ["What would start your first fight", "Biggest fight trigger"],
    ex: ["What really started the fights", "Biggest fight trigger"], bestie: ["What starts your besties-only fights", "Biggest fight trigger"],
    cofounder: ["Biggest boardroom fight trigger", "Biggest fight trigger"], roommate: ["Biggest flatmate fight trigger", "Biggest fight trigger"],
  };
  return {
    roasts,
    teasers: [
      { id: "fight_trigger", title: pick(r, fight[rel] ?? ["Biggest fight trigger"]) },
      { id: "red_flag_ranking", title: pick(r, ["Red flag ranking", "Who's the red flag, ranked"]) },
      { id: "survival_tip", title: pick(r, ["Survival tip", "How you two survive this"]) },
    ],
  };
}

// ---------------- paid report ----------------
const FLAVOR: Record<string, { pos: string[]; neg: string[]; neu: string[] }> = {
  chemistry: { pos: ["The spark is not imaginary; the charts back it up.", "Attraction with receipts. Try not to be smug about it."], neg: ["The spark needs kindling, not a fire extinguisher.", "Some cold-water energy here, so plan dates that aren't on autopilot."], neu: ["Worth knowing, nothing to panic about."] },
  communication: { pos: ["Conversations flow; late-night talks are basically scheduled.", "You get each other's references without a footnote."], neg: ["Say the thing directly; hints get lost in translation here.", "Mind the gap between what's said and what's heard."], neu: ["Talk it out, then send the meme."] },
  emotions: { pos: ["Emotional wavelengths match. Fewer 'what do you mean by ok?' moments.", "You read each other's moods without a manual."], neg: ["Feelings run on different settings. Name the mood before it names you.", "One feels it now, the other feels it next week."], neu: ["Moods matter here; check in often."] },
  fights: { pos: ["Fights cool down faster than Maggi cooks.", "Arguments exist, grudges mostly don't."], neg: ["This is the trigger point. Count to ten before replying in caps.", "Classic kalesh zone. Step away from the keyboard."], neu: ["Pick battles; not every hill is worth it."] },
  money: { pos: ["Shared goals get a quiet push here.", "Plans together actually get done."], neg: ["Talk plans early; vibes don't split bills.", "Keep money talk boring and on paper."], neu: ["Keep it simple and transparent."] },
  long_term: { pos: ["Classic 'this could actually go somewhere' placement.", "Long-haul energy, the steady kind."], neg: ["Long-haul needs intention; don't run this on vibes alone.", "Commitment talks need extra patience here."], neu: ["Time will do the explaining."] },
  family: { pos: ["Traditional checks smile on this one."], neg: ["Old-school checks frown here; read the cancellation notes before panicking."], neu: ["Traditional checks shrug here."] },
  timing: { pos: ["Good season for plans together.", "The calendar is on your side right now."], neg: ["Heavy season; be gentle with schedules.", "Busy, serious phase. Low-pressure plans win."], neu: ["Timing is neutral: you set the pace."] },
  red_flag: { pos: ["Turns out this one's a green flag."], neg: ["Not a dealbreaker, a 'handle with care' sticker.", "A yellow-to-red flag. Laugh about it early."], neu: ["Mild flag, mostly decorative."] },
  strength: { pos: ["A quiet superpower for the two of you.", "This is the glue."], neg: ["A weak spot worth protecting."], neu: ["Worth knowing, nothing to panic about."] },
  identity: { pos: ["Peak main-character placement."], neg: ["Some assembly required."], neu: ["The base layer of the vibe."] },
};
const FIX: Record<string, string> = {
  fights: "Fix: a strict no-texting-while-angry rule.",
  chemistry: "Fix: one brand-new plan together every month.",
  communication: "Fix: say it plainly, then send the meme.",
  emotions: "Fix: check in before assuming.",
  red_flag: "Fix: name it early and laugh about it.",
  long_term: "Fix: talk about plans, not just vibes.",
  family: "Fix: read the cancellation notes, then decide like adults.",
  timing: "Fix: lighter plans during the heavy stretch.",
  money: "Fix: split bills on an app; no mental maths.",
  strength: "Fix: protect what already works.",
  identity: "Fix: give it time and a little grace.",
};
const FIX_SOLO: Record<string, string> = {
  chemistry: "Fix: text first sometimes; nobody is keeping score.",
  long_term: "Fix: write the plan down; future you will thank you.",
  timing: "Fix: lighter plans during the heavy stretch.",
  emotions: "Fix: say the feeling before it says itself.",
};
const TIP: Record<string, string> = {
  fights: "When it heats up, pause before you hit send.",
  chemistry: "Keep dates new; routine is the real villain here.",
  communication: "Say what you mean in one message, not twelve.",
  emotions: "Ask 'how are you actually?' and wait for the real answer.",
  red_flag: "Call out the pattern, not the person.",
  long_term: "Plan something a few months out together.",
  family: "Treat the old-school checks as trivia, not a verdict.",
  timing: "Match plans to the season you're both in.",
  money: "Keep shared money boring and written down.",
  strength: "Double down on what already clicks.",
  identity: "Let each other be exactly who the chart says.",
};
const TIP_SOLO: Record<string, string> = {
  fights: "When it heats up, pause before you hit send.",
  chemistry: "Romance works best when you stop overthinking the first text.",
  communication: "Say what you mean in one message, not twelve.",
  emotions: "Name the mood out loud; it shrinks when you do.",
  red_flag: "Own the pattern and make it a joke before anyone else does.",
  long_term: "Pick one long-term goal and actually calendar it.",
  timing: "Match your plans to the season you're in.",
  strength: "Double down on what already works for you.",
  identity: "Lean into the core trio; it's the most you thing about you.",
};
const SOLO_TIMING = { pos: ["Good season to start things.", "The calendar is on your side right now."], neg: ["Heavy season; go easy on yourself.", "Busy, serious phase. Low-pressure plans win."], neu: ["Timing is neutral: you set the pace."] };
const BAND_VERDICT: Record<string, string> = {
  excellent: "Cosmically synced; the gunas basically RSVP'd yes.",
  good: "Genuinely compatible, with enough spice to keep it interesting.",
  average: "Solid middle: works if you both put in the effort.",
  low: "Low score, high entertainment. Possible, with patience and humour.",
};
const REL_WORD: Record<Relationship, string> = { partner: "Partner", crush: "Crush", ex: "Ex", bestie: "Bestie", cofounder: "Cofounder", roommate: "Roommate" };

function flavor(f: Fact, r: () => number, solo = false) {
  const fl = solo && f.topic === "timing" ? SOLO_TIMING : FLAVOR[f.topic] ?? FLAVOR.strength;
  return pick(r, f.polarity > 0 ? fl.pos : f.polarity < 0 ? fl.neg : fl.neu);
}
const para = (f: Fact, r: () => number, prefix = ""): Para => ({ text: `${prefix}${sentence(f.title)} ${flavor(f, r)}`, cites: [f.id] });

function topBy(facts: Fact[], pred: (f: Fact) => boolean, n: number) {
  return facts.filter(pred).sort(byRank).slice(0, n);
}

export function fallbackMatch(m: MatchV2, facts: Fact[], L: Labels, seed: string, rel: Relationship): PartOut[] {
  const r = rng(seed + "report");
  const get = (id: string) => facts.find((f) => f.id === id);
  const pair = facts.filter((f) => f.scope === "pair" && !f.id.startsWith("koota.") && !f.id.startsWith("dosha."));
  const sections: SectionOut[] = [];
  const firstOr = (list: Fact[], ...ids: string[]) => (list.length ? list : ids.map(get).filter((x): x is Fact => !!x).slice(0, 1));

  sections.push({ id: "chemistry", paragraphs: firstOr(topBy(pair, (f) => f.topic === "chemistry", 2), "koota.yoni", "koota.total").map((f) => para(f, r)) });
  sections.push({ id: "communication", paragraphs: firstOr(topBy(pair, (f) => f.topic === "communication" || f.topic === "emotions", 2), "koota.graha_maitri", "koota.total").map((f) => para(f, r)) });

  const fights = topBy(pair, (f) => f.topic === "fights", 3);
  const trigger = fights.filter((f) => f.polarity < 0)[0] ?? topBy(pair, (f) => f.polarity < 0, 1)[0];
  const fp: Para[] = [];
  if (trigger) fp.push(para(trigger, r, "Biggest fight trigger: "));
  else {
    const g = get("koota.gana") ?? get("koota.total")!;
    fp.push({ text: `No fight-trigger finding fired between your charts. ${sentence(g.title)} Your fights will be about the AC temperature.`, cites: [g.id] });
  }
  for (const f of fights) if (f !== trigger && fp.length < 3) fp.push(para(f, r));
  sections.push({ id: "fights", paragraphs: fp });

  const money = topBy(pair, (f) => f.topic === "money", 2);
  if (money.length) sections.push({ id: "money", paragraphs: money.map((f) => para(f, r)) });
  else {
    const cites = ["chart.a.placement.jupiter", "chart.b.placement.jupiter"].filter((id) => get(id));
    sections.push({ id: "money", paragraphs: [{ text: `No money-specific contact fired between your charts, so the stars stay neutral here. ${FIX.money.replace("Fix: ", "Keep it simple: ")}`, cites: cites.length ? cites : ["koota.total"] }] });
  }

  const tp: Para[] = [];
  const an = get("chart.a.dasha.now"), bn = get("chart.b.dasha.now");
  const da = m.a.dasha?.current, db = m.b.dasha?.current;
  if (an && bn && da && db) {
    tp.push({ text: `${L.a} is in a ${da.maha}–${da.antar} period until ${an.evidence[1].split(" to ")[1]}; ${L.b} is in ${db.maha}–${db.antar} until ${bn.evidence[1].split(" to ")[1]}. ${flavor(an.polarity + bn.polarity < 0 ? { ...an, polarity: -1 } : { ...an, polarity: an.polarity + bn.polarity > 0 ? 1 : 0 }, r)}`, cites: [an.id, bn.id] });
  }
  for (const f of topBy(pair, (f) => f.topic === "timing", 1)) tp.push(para(f, r));
  const anx = get("chart.a.dasha.next"), bnx = get("chart.b.dasha.next");
  if (anx || bnx) {
    const bits = [anx && `${L.a} shifts to ${anx.evidence[0].replace(" to ", " until ")}`, bnx && `${L.b} shifts to ${bnx.evidence[0].replace(" to ", " until ")}`].filter(Boolean);
    tp.push({ text: `Next up: ${bits.join("; ")}. New chapter, new energy.`, cites: [anx?.id, bnx?.id].filter((x): x is string => !!x) });
  }
  if (!tp.length) tp.push({ text: "Timing reads neutral for the two of you: no heavy or supportive period stands out. You set the pace.", cites: [get("koota.tara") ? "koota.tara" : "koota.total"] });
  sections.push({ id: "next_12_months", paragraphs: tp.slice(0, 3) });

  // Red flags from engine findings only (koota/dosha facts repeat the guna.* findings).
  const neg = topBy(pair, (f) => f.polarity < 0, 3);
  const flags = neg.length ? neg : topBy(facts.filter((f) => f.id.startsWith("koota.") && f.id !== "koota.total"), () => true, 1).sort((x, y) => x.polarity - y.polarity);
  sections.push({ id: "red_flags", paragraphs: flags.map((f, i) => ({ text: `${i + 1}. ${sentence(f.title)} ${FIX[f.topic] ?? FIX.red_flag}`, cites: [f.id] })) });

  const dp: Para[] = [];
  for (const id of ["dosha.nadi", "dosha.bhakoot"]) {
    const f = get(id);
    if (f) dp.push({ text: `${sentence(f.title)} ${cap(sentence(f.evidence[1]))} ${f.polarity === 0 ? "So the classical worry is switched off." : "Traditional checks flag it; plenty of matches live happily with it."}`, cites: [f.id] });
  }
  const ma = get("chart.a.manglik"), mb = get("chart.b.manglik");
  if (ma && mb) dp.push({ text: `Manglik check: ${ma.title}; ${mb.title}.${m.a.manglik?.flag && m.b.manglik?.flag ? " Both Manglik means it cancels out." : ""} Mars just likes a little drama.`, cites: [ma.id, mb.id] });
  if (!dp.length) dp.push({ text: "No Nadi or Bhakoot dosha in this match. Rare W, enjoy it.", cites: ["koota.nadi", "koota.bhakoot"].filter((id) => get(id)) });
  sections.push({ id: "doshas", paragraphs: dp.slice(0, 2) });

  const seen = new Set<string>();
  const tipFacts = [...facts.filter((f) => f.scope === "pair")].sort(byRank).filter((f) => !seen.has(f.topic) && seen.add(f.topic)).slice(0, 3);
  sections.push({ id: "survival_tips", paragraphs: tipFacts.map((f) => ({ text: `${TIP[f.topic] ?? TIP.strength} Why: ${sentence(f.title)}`, cites: [f.id] })) });

  const g = m.guna_milan;
  const best = topBy(pair, (f) => f.polarity > 0, 1)[0];
  const worst = neg[0];
  const verdict: Para = {
    text: `${BAND_VERDICT[g.band] ?? BAND_VERDICT.average}${best ? ` Best part: ${sentence(best.title)}` : ""}${worst ? ` Watch out: ${sentence(worst.title)}` : ""}`,
    cites: ["koota.total", best?.id, worst?.id].filter((x): x is string => !!x),
  };

  const s = (id: string) => sections.find((x) => x.id === id)!.paragraphs[0];
  const story: StorySlide[] = [
    { kind: "intro", title: `${L.a} × ${L.b}`, body: `${REL_WORD[rel]} check, straight from the ephemeris. Tap through.`, cites: ["chart.a.core", "chart.b.core"] },
    { kind: "score", title: `${g.score_100}/100`, body: `Guna Milan ${g.total}/36: ${g.band}. ${BAND_VERDICT[g.band] ?? ""}`.trim(), cites: ["koota.total"] },
    { kind: "chemistry", title: "Chemistry", body: short(s("chemistry").text), cites: s("chemistry").cites },
    { kind: "communication", title: "Communication", body: short(s("communication").text), cites: s("communication").cites },
    { kind: "fights", title: "Fights", body: short(s("fights").text), cites: s("fights").cites },
    { kind: "red_flag", title: "Top red flag", body: short(s("red_flags").text), cites: s("red_flags").cites },
    { kind: "timing", title: "Next 12 months", body: short(s("next_12_months").text), cites: s("next_12_months").cites },
    { kind: "tip", title: "Survival tip", body: short(s("survival_tips").text), cites: s("survival_tips").cites },
    { kind: "verdict", title: "Verdict", body: short(verdict.text), cites: verdict.cites },
  ];
  if (story.map((x) => x.kind).join() !== MATCH_STORY.join()) throw new Error("story order");
  return [{ sections: sections.slice(0, 5) }, { sections: sections.slice(5), verdict, story }];
}

export function fallbackSingle(m: MatchV2, facts: Fact[], L: Labels, seed: string): PartOut[] {
  const r = rng(seed + "single");
  const c = m.a;
  const n = L.a;
  const get = (id: string) => facts.find((f) => f.id === id);
  const core = get("chart.a.core")!;
  const cands = roastCandidates(m, "a", facts, L, seed);
  const sections: SectionOut[] = [];

  sections.push({ id: "core", paragraphs: [
    { text: `${n}: Sun sign ${c.sun_sign_western}, Moon in ${c.moon.sign} (${c.moon.nakshatra} nakshatra), rising sign ${c.lagna?.sign ?? "unknown without a birth time"}. That's the base layer of the whole vibe.`, cites: [core.id] },
    { text: (cands.find((x) => x.cites[0] === core.id) ?? cands[cands.length - 1]).text, cites: [core.id] },
  ] });

  const ORDER: Record<string, number> = { exalted: 5, moolatrikona: 4, own: 3, "great friend": 2.5, friend: 2, neutral: 1.5, enemy: 1, "great enemy": 0.5, debilitated: 0 };
  const placed = c.planets.filter((p) => get(`chart.a.placement.${p.planet.toLowerCase()}`))
    .sort((x, y) => (ORDER[y.dignity] ?? 1.5) - (ORDER[x.dignity] ?? 1.5) || x.planet.localeCompare(y.planet));
  const strongest = placed[0], weakest = placed[placed.length - 1];
  const pp: Para[] = [];
  if (strongest) {
    const id = `chart.a.placement.${strongest.planet.toLowerCase()}`;
    const line = cands.find((x) => x.cites[0] === id);
    pp.push({ text: `Strongest planet: ${strongest.planet} (${strongest.dignity} in ${strongest.sign}). ${line ? line.text : "Quietly carrying the team."}`, cites: [id] });
  }
  if (weakest && weakest !== strongest) {
    const id = `chart.a.placement.${weakest.planet.toLowerCase()}`;
    const line = cands.find((x) => x.cites[0] === id);
    pp.push({ text: `Weakest link: ${weakest.planet} (${weakest.dignity} in ${weakest.sign}). ${line ? line.text : "Not broken, just on power-saving mode."}`, cites: [id] });
  }
  const quirk = cands.find((x) => /\.(retro|combust)\./.test(x.cites[0]));
  if (quirk) pp.push({ text: quirk.text, cites: quirk.cites });
  sections.push({ id: "power", paragraphs: pp.length ? pp : [{ text: `${n}'s planets sit in mostly neutral spots. Balanced, no drama, slightly suspicious.`, cites: [core.id] }] });

  const yogaLines = cands.filter((x) => x.cites[0].startsWith("chart.a.yoga.")).slice(0, 2);
  sections.push({ id: "yogas", paragraphs: yogaLines.length ? yogaLines.map((x) => ({ text: x.text, cites: x.cites })) : [{ text: `No classic yogas fired in ${n}'s chart. Self-made, no cheat codes.`, cites: [core.id] }] });

  const now = get("chart.a.dasha.now"), next = get("chart.a.dasha.next");
  const ep: Para[] = [];
  if (now) ep.push({ text: `${sentence(now.title)} It runs until ${now.evidence[1].split(" to ")[1]}. ${flavor(now, r, true)}`, cites: [now.id] });
  if (next) ep.push({ text: `Next chapter: ${next.evidence[0].replace(" to ", " until ")}. ${flavor(next, r, true)}`, cites: [next.id] });
  sections.push({ id: "era", paragraphs: ep.length ? ep : [{ text: `${n}'s current period could not be read. Main-character era by default.`, cites: [core.id] }] });

  const mg = get("chart.a.manglik");
  sections.push({ id: "manglik", paragraphs: [mg
    ? { text: `${sentence(mg.title)} ${c.manglik?.flag ? (c.manglik.effective ? "Mars brings the heat; channel it into the gym, not the group chat." : "The chart cancels it, so relax.") : "No Mars drama on this front."}`, cites: [mg.id] }
    : { text: `${n}'s Manglik status needs the full chart. For now, Mars stays mysterious.`, cites: [core.id] }] });

  const neg = topBy(facts, (f) => f.polarity < 0, 2);
  sections.push({ id: "red_flags", paragraphs: neg.length
    ? neg.map((f, i) => ({ text: `${i + 1}. ${sentence(f.title)} ${FIX_SOLO[f.topic] ?? FIX[f.topic] ?? FIX.red_flag}`, cites: [f.id] }))
    : [{ text: `1. No red-flag placements fired in ${n}'s chart. Clean chart, suspiciously so.`, cites: [core.id] }] });

  const seen = new Set<string>();
  const tipFacts = [...facts].filter((f) => f.topic !== "identity").sort(byRank).filter((f) => !seen.has(f.topic) && seen.add(f.topic)).slice(0, 3);
  const tips = tipFacts.map((f) => ({ text: `${TIP_SOLO[f.topic] ?? TIP_SOLO.strength} Why: ${sentence(f.title)}`, cites: [f.id] }));
  while (tips.length < 2) tips.push({ text: "Drink water, reply to texts, and let the Moon sign do its thing.", cites: [core.id] });
  sections.push({ id: "survival_tips", paragraphs: tips });

  const verdict: Para = { text: `${n}'s chart in one line: ${(strongest ? `${strongest.planet} carries the team` : "balanced")}${now ? `, ${now.title.replace(`${n} is in`, "running")}` : ""}. Entertaining, slightly chaotic, fully legit.`, cites: [core.id, ...(now ? [now.id] : [])] };

  const s = (id: string) => sections.find((x) => x.id === id)!.paragraphs[0];
  const kinds: Record<string, string> = { core: "core", power: "power", yoga: "yogas", era: "era", manglik: "manglik", red_flag: "red_flags", tip: "survival_tips" };
  const titles: Record<string, string> = { core: "The core trio", power: "Power ranking", yoga: "Yogas", era: "Current era", manglik: "Manglik check", red_flag: "Red flag", tip: "Survival tip" };
  const story: StorySlide[] = SINGLE_STORY.map((kind) => {
    if (kind === "intro") return { kind, title: `${n}, decoded`, body: "Your own chart, straight from the ephemeris. Tap through.", cites: [core.id] };
    if (kind === "verdict") return { kind, title: "Verdict", body: short(verdict.text), cites: verdict.cites };
    const p = s(kinds[kind]);
    return { kind, title: titles[kind], body: short(p.text), cites: p.cites };
  });
  return [{ sections, verdict, story }];
}
