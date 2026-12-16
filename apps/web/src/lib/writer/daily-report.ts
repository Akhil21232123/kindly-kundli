/**
 * Daily Kalesh paid "Full day report": facts, prompt, schema and validator. Pure (unit-tested in
 * scripts/tests/daily-report.test.mjs, dumped by scripts/prompt-dump.mjs).
 *
 * The engine computed the whole day (services/astro/app/daily.py: panchang at the city's sunrise, Rahu Kaal,
 * Yamaganda, Gulika, Abhijit, day + night choghadiya, Disha Shool, Chandra Bala, Tara Bala, people by Chandra rashi
 * and nakshatra) and the slow-graha gochar from the birth Chandra (lib/engagement/forecast.ts). The model only words
 * those facts. Facts depend ONLY on reportKey = (day, Chandra rashi, janma nakshatra or none, city), so one AI call
 * serves everyone with the same key that day. No birth data, no name, no Ashtakavarga (that is per chart).
 */
import { hm, ORD, span as spanText, type Chog, type DayReport, type Span } from "../engagement/day";
import type { Forecast } from "../engagement/forecast";
import { indianText } from "../indian";
import { anchorsIn, englishProblems, numbersBacked, plainProblems, styleProblems } from "./jyotish";

export type RFact = { id: string; text: string };
export type Item = { text: string; cites: string[] };
export type HourItem = Item & { slot: string };
export type DailyReportCopy = {
  overview?: Item; hours?: HourItem[]; do?: Item[]; avoid?: Item[]; people?: Item;
  work?: Item; love?: Item; money?: Item; mood?: Item; remedy?: Item;
};
export const PARA_KEYS = ["overview", "people", "work", "love", "money", "mood", "remedy"] as const;
export type ParaKey = (typeof PARA_KEYS)[number];

export const reportKey = (day: string, rashi: string, nak: number | null, placeId: number | null) =>
  `${day}:${rashi}:${nak ?? "x"}:${placeId ?? "delhi"}`;

/** Slots the report writes a line for: all 8 daytime choghadiyas + the first 3 of the night (evening). */
export const SLOTS = ["D1", "D2", "D3", "D4", "D5", "D6", "D7", "D8", "N1", "N2", "N3"] as const;

const NIGHT_NOTE = (s: Span) => (s.next_day ? " (after midnight)" : "");
const sp = (s: Span) => `${spanText(s)}${NIGHT_NOTE(s)}`;
const list = (a: string[]) => (a.length <= 1 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a.at(-1)}`);
const QUAL = { best: "best", good: "good", fine: "fine for travel and errands", avoid: "avoid for new starts" } as const;

function chogFact(id: string, label: string, c: Chog): RFact {
  return { id, text: `${label}: ${c.name} choghadiya (ruled by ${indianText(c.lord)}; ${QUAL[c.quality]}: ${c.use}), ${sp(c)}${c.overlaps?.length ? `; overlaps ${list(c.overlaps)}, so no new starts inside that overlap` : ""}.` };
}

export function reportFacts(d: DayReport, f: Forecast): RFact[] {
  const F: RFact[] = [];
  const v = d.vara, t = d.tithi, n = d.nakshatra, me = d.personal;
  F.push({ id: "P.day", text: `${v.name} (weekday ruled by ${indianText(v.lord)}; ${v.nature} nature; the lord favours ${v.focus}). Sunrise ${hm(d.sunrise)}, sunset ${hm(d.sunset)}.` });
  F.push({ id: "P.tithi", text: `Tithi at sunrise: ${t.paksha} ${t.name} (${t.class} tithi, "${t.meaning}": good for ${list(t.good_for)}; avoid ${list(t.avoid)})${t.ends ? ` until ${hm(t.ends.time)}${t.ends.next_day ? " (after midnight)" : ""}, then ${t.next?.paksha} ${t.next?.name} (${t.next?.class} tithi)` : " all day"}. ${t.paksha === "Shukla" ? "Shukla paksha: Chandra is waxing, better for starting and growing things" : "Krishna paksha: Chandra is waning, better for finishing, clearing and reviewing"}.${t.name === "Amavasya" ? " Amavasya: traditionally a day for rest and remembering elders, not for new beginnings." : t.name === "Purnima" ? " Purnima: the full Chandra, a day of completion and gratitude." : t.name === "Ekadashi" ? " Ekadashi: traditionally a day of restraint (many keep a fast) and Vishnu worship." : ""}` });
  F.push({ id: "P.nakshatra", text: `Nakshatra: Chandra in ${n.name} pada ${n.pada} (lord ${indianText(n.lord)}; ${n.label} nakshatra: good for ${list(n.good_for)}; avoid ${list(n.avoid)})${n.ends && n.next ? ` until ${hm(n.ends.time)}${n.ends.next_day ? " (after midnight)" : ""}, then ${n.next.name} (lord ${indianText(n.next.lord)}; ${n.next.label}: good for ${list(n.next.good_for)}; avoid ${list(n.next.avoid)})` : " all day"}.` });
  F.push({ id: "P.yoga", text: `Yoga: ${d.yoga.name}${d.yoga.inauspicious ? " (traditionally inauspicious for new starts)" : " (favourable)"}${d.yoga.ends && d.yoga.next ? ` until ${hm(d.yoga.ends.time)}, then ${d.yoga.next.name}${d.yoga.next.inauspicious ? " (traditionally inauspicious)" : " (favourable)"}` : ""}.` });
  const bh = d.bhadra.filter((b) => !b.starts_next_day);
  F.push({ id: "P.karana", text: `Karana at sunrise: ${d.karana.name}${d.karana.vishti ? " (Vishti, also called Bhadra: avoid starting anything)" : d.karana.fixed ? " (a fixed karana: fine for routine, weak for new starts)" : ""}. ${bh.length ? `Bhadra (Vishti karana, no new starts) runs ${bh.map(sp).join(" and ")}.` : "No Bhadra (Vishti karana) before tonight's midnight."}` });
  const ms = d.moon_sign;
  F.push({ id: "P.chandra", text: ms.next && ms.changes ? `Chandra transits ${ms.rashi} until ${hm(ms.changes.time)}${ms.changes.next_day ? " (after midnight)" : ""}, then moves into ${ms.next.rashi}.` : `Chandra transits ${ms.rashi} all day.` });

  F.push({ id: "M.rahu", text: `Rahu Kaal ${sp(d.kaal.rahu_kaal)}: avoid starting anything new, signing or sending big asks in this window.` });
  F.push({ id: "M.yama", text: `Yamaganda ${sp(d.kaal.yamaganda)}: another window to keep free of new starts.` });
  F.push({ id: "M.gulika", text: `Gulika Kaal ${sp(d.kaal.gulika)}: what starts here tends to repeat, so start only what you want more of; skip new commitments.` });
  F.push({ id: "M.abhijit", text: d.abhijit.valid ? `Abhijit Muhurta ${sp(d.abhijit)}: the strong midday window for important starts.` : `Abhijit Muhurta (${sp(d.abhijit)}) is not used today: by tradition it is skipped on Budhavara.` });
  if (d.best_window) F.push({ id: "M.best", text: `Best clean window to start something today: ${d.best_window.name} choghadiya ${sp(d.best_window)} (outside Rahu Kaal, Yamaganda, Gulika Kaal and Bhadra).` });
  d.choghadiya.day.forEach((c, i) => F.push(chogFact(`C.D${i + 1}`, `Day choghadiya ${i + 1} of 8`, c)));
  d.choghadiya.night.slice(0, 3).forEach((c, i) => F.push(chogFact(`C.N${i + 1}`, `Night choghadiya ${i + 1} of 8`, c)));

  if (me) {
    const cb = me.chandra_bala;
    const q = { good: "good Chandra Bala: mood and support are on your side", neutral: "neutral Chandra Bala", weak: "weak Chandra Bala: a heavier mood day", chandrashtama: "Chandrashtama: the touchiest window of the month for this Chandra" }[cb.quality];
    let txt = `Reader's birth Chandra: ${me.moon_rashi}. Transit Chandra in ${ms.rashi} is ${ORD(cb.house)} from it (${q}).`;
    if (me.chandra_bala_later) txt += ` From ${hm(me.chandra_bala_later.from.time)}${me.chandra_bala_later.from.next_day ? " (after midnight)" : ""} Chandra in ${me.chandra_bala_later.transit_rashi} is ${ORD(me.chandra_bala_later.house)} from it (${{ good: "good Chandra Bala", neutral: "neutral Chandra Bala", weak: "weak Chandra Bala", chandrashtama: "Chandrashtama begins" }[me.chandra_bala_later.quality]}).`;
    F.push({ id: "Me.chandra", text: txt });
    if (me.chandrashtama.today) F.push({ id: "Me.chandrashtama", text: `Chandrashtama for the reader today${me.chandrashtama.ends ? `, ending at ${hm(me.chandrashtama.ends.time)}` : me.chandrashtama.starts ? `, starting at ${hm(me.chandrashtama.starts.time)}` : ""}: transit Chandra 8th from the birth Chandra; keep replies short, plans light and avoid fresh conflicts.` });
    if (me.tara_bala && me.janma_nakshatra) {
      const tb = me.tara_bala;
      let tx = `Tara Bala: today's ${n.name} is the ${ORD(tb.count)} nakshatra from the reader's janma nakshatra ${me.janma_nakshatra}: ${tb.tara} tara (${tb.meaning}).`;
      if (me.tara_bala_later) tx += ` From ${hm(me.tara_bala_later.from.time)}${me.tara_bala_later.from.next_day ? " (after midnight)" : ""} it becomes ${me.tara_bala_later.tara} tara (${me.tara_bala_later.meaning}).`;
      F.push({ id: "Me.tara", text: tx });
    }
  }
  // slow-graha gochar from the birth Chandra (same rules as the Kalesh meter; no Ashtakavarga: that is per chart)
  const by = (k: string) => f.factors.find((x) => x.key === k);
  for (const [k, id] of [["sadesati", "G.shani"], ["ashtama_shani", "G.shani"], ["kantaka", "G.shani"], ["jupiter", "G.guru"], ["mars", "G.mangal"], ["nodes", "G.rahu_ketu"]] as const) {
    const x = by(k);
    if (x && !F.some((y) => y.id === id)) F.push({ id, text: indianText(x.label) + "." });
  }
  const vakri = f.factors.filter((x) => ["merc_rx", "venus_rx", "mars_rx"].includes(x.key)).map((x) => indianText(x.label));
  if (vakri.length) F.push({ id: "G.vakri", text: `${vakri.join("; ")}: words, plans and old matters come back for review.` });
  const ing = [...f.factors.filter((x) => x.key === "ingress").map((x) => indianText(x.label)),
    ...d.stations.map((s) => `${indianText(s.graha)} turns ${s.turns === "retrograde" ? "vakri (retrograde)" : "direct (margi)"} today`)];
  if (ing.length) F.push({ id: "G.change", text: `${ing.join("; ")}.` });

  const pr = d.people.by_rashi;
  F.push({ id: "Pe.rashi", text: pr.map((p, i) => `${i ? `From ${hm(p.from!.time)} (Chandra in ${p.moon_rashi})` : `Today (Chandra in ${p.moon_rashi})`}: people with a ${p.chandrashtama} Chandra are in Chandrashtama (touchy; avoid friction, don't push them); people with a ${p.allies} Chandra have Chandra in their 11th (generous, good allies to ask for help); also easy today: ${list(p.easy.map((r) => `${r}`))} Chandras; heavier today: ${list(p.weak)} Chandras (Chandra 4th or 12th from theirs).`).join(" ") });
  const pn = d.people.by_nakshatra;
  F.push({ id: "Pe.nakshatra", text: `By birth nakshatra (their Tara Bala with today's ${pn.today}): tense for people born in ${list(pn.tense.Naidhana)} (Naidhana, the toughest tara), ${list(pn.tense.Vipat)} (Vipat) and ${list(pn.tense.Pratyari)} (Pratyari); best for ${list(pn.supportive["Parama Mitra"])} (Parama Mitra) and ${list(pn.supportive.Mitra)} (Mitra).` });
  F.push({ id: "R.kit", text: `Remedy kit for ${v.name}, ruled by ${indianText(v.lord)}: wear ${v.colour}; naam mantra "${v.mantra}" (108 times is traditional, a few minutes is fine); daana (charity) of ${v.daana}.` });
  const ds = d.disha_shool;
  F.push({ id: "R.shool", text: `Disha Shool today: ${ds.direction} (avoid starting a journey towards the ${ds.direction.toLowerCase()}; folk remedy if you must go: ${ds.remedy}). Free directions: ${list(ds.free)}.${ds.lord_direction ? ` The vara lord's own direction is ${ds.lord_direction}.` : ""}` });
  return F.map((x) => ({ ...x, text: indianText(x.text) }));
}

const ITEM = { type: "object", additionalProperties: false, required: ["text", "cites"], properties: { text: { type: "string" }, cites: { type: "array", items: { type: "string" } } } } as const;
export const REPORT_SCHEMA = {
  type: "object", additionalProperties: false,
  required: ["overview", "hours", "do", "avoid", "people", "work", "love", "money", "mood", "remedy"],
  properties: {
    overview: ITEM,
    hours: { type: "array", items: { type: "object", additionalProperties: false, required: ["slot", "text", "cites"], properties: { slot: { type: "string", enum: [...SLOTS] }, text: { type: "string" }, cites: { type: "array", items: { type: "string" } } } } },
    do: { type: "array", items: ITEM }, avoid: { type: "array", items: ITEM },
    people: ITEM, work: ITEM, love: ITEM, money: ITEM, mood: ITEM, remedy: ITEM,
  },
} as const;

/** Word ranges per section. Generous on purpose: the owner wants it elaborate. */
export const WORDS: Record<ParaKey | "hour" | "list", [number, number]> = {
  overview: [70, 150], people: [70, 160], work: [45, 120], love: [45, 120], money: [35, 100], mood: [35, 100], remedy: [35, 110],
  hour: [10, 40], list: [8, 35],
};

export function reportPrompt(d: DayReport, f: Forecast, facts: RFact[]): string {
  const who = d.personal?.janma_nakshatra ? `a ${f.rashi} birth Chandra with janma nakshatra ${d.personal.janma_nakshatra}` : `a ${f.rashi} birth Chandra (janma nakshatra unknown: skip Tara Bala for them)`;
  return `TASK: the paid Daily Kalesh "Full day report" for ${who}, for ${d.date} in their city (not named here; every time below is already local to it). They paid for this one day: make it the most specific, useful day plan they have ever read, grounded in the classical panchang and gochar below. It should feel like a sharp Jyotishi friend walked them through the day hour by hour.

LANGUAGE (this overrides any style note above): very simple, normal English, warm and a little funny, that a 15-year-old understands on the first read. Short sentences (most under 15 words, none over 25), everyday words, no fancy or poetic words. Use Hindi or Sanskrit ONLY for proper astrology terms (graha, rashi, nakshatra, tithi, yoga, karana, vara, choghadiya names, Rahu Kaal, Yamaganda, Gulika Kaal, Abhijit, Bhadra, Disha Shool, Chandrashtama, Tara Bala, the tara names, mantra and daana), and explain each in a few plain words in the same sentence the first time (for example "Rahu Kaal, the window kept free of new starts"; "Chandrashtama, the touchy day or two each month when Chandra crosses the 8th house from yours"). No Hinglish filler: never "yaar", "aur", "bas", "pakka", "matlab", "accha", "arre", "hai", "kya", "nahi", "bhai", and don't use the word "kalesh" (say friction, drama or tension). Indian names only: Surya, Chandra, Mangal, Budh, Guru, Shukra, Shani, Rahu, Ketu and the rashi names. Never Western planet or sign names: no Sun, Moon, Moons, Mars, Leo and so on; write "Karka Chandra people", never "Karka Moons".

HOW TO WRITE
- Every text names the exact tithi, nakshatra, yoga, karana, vara, choghadiya, graha, rashi or tara behind it, as its cited fact states it, then says what to DO about it in concrete everyday terms (classes, office, texts, calls, meetings, errands, workouts, family, friends, dates, purchases). Pattern: "<what the fact says>. <what it means for you>. <the move>." Example shape (times come from the fact): "Labh choghadiya, a window for gains, runs <time> to <time>. Send the pitch or fill that form now."
- Times: copy clock times exactly as the facts write them (for example "7:06 am"). Every number you write must appear in a fact you cite.
- Classical rules to apply, all already computed in the facts: tithi class (Nanda joy, Bhadra wellbeing, Jaya victory, Rikta empty: no new starts, Purna full), paksha (Shukla start and grow, Krishna finish and clear), nakshatra nature (Dhruva fixed, Chara movable, Ugra fierce, Mishra mixed, Kshipra swift, Mridu soft, Tikshna sharp), inauspicious yogas, Bhadra (Vishti karana), Rahu Kaal / Yamaganda / Gulika Kaal, Abhijit (skipped on Budhavara), choghadiya quality, Chandra Bala and Chandrashtama, Tara Bala, Disha Shool, and the slow grahas from the birth Chandra. When two facts pull in different directions (a good choghadiya inside Rahu Kaal, a favourable tithi with a fierce nakshatra), say which wins for which kind of task.
- When something changes during the day (tithi, nakshatra, yoga, Chandra's rashi, Tara Bala), say when and how the plan shifts.
- Be funny in the turn of phrase, never in the facts. Roast the sky, never the reader.

HARD LIMITS: no predictions of health, illness, money gained or lost, exam results, job offers, marriage, breakup or any outcome. "Money habits" is about behaviour only (what to buy or delay, how to talk about money, budgeting), never gain or loss. "Mood and energy" is about mood, focus and pacing only, never health, illness, cures or medicine. The remedy is simple and classical (the vara lord's colour, the naam mantra, the daana item, the Disha Shool folk remedy), never fear-based ("or else", curses, evil eye) and never medical. Never mention caste or religion labels.

WRITE JSON with these keys (each text cites 1-5 fact ids, copied exactly):
- overview {text, cites}: ${WORDS.overview[0]}-${WORDS.overview[1]} words. The day in one breath: the vara, the tithi and its class, the nakshatra and its nature, the yoga, the reader's Chandra Bala${d.personal?.tara_bala ? " and Tara Bala" : ""}, and the slow graha that matters most. End with the one-sentence game plan.
- hours: exactly ${SLOTS.length} items, one per slot ${SLOTS.join(", ")} in that order, {slot, text, cites}. Each ${WORDS.hour[0]}-${WORDS.hour[1]} words: what to do in that choghadiya (with its time window), citing its own C.<slot> fact plus any Rahu Kaal / Yamaganda / Gulika / Bhadra / Abhijit / tithi or nakshatra change that touches it. Name the best window of the day and the windows to keep empty.
- do: 5-7 items {text, cites}, ${WORDS.list[0]}-${WORDS.list[1]} words each: specific things to do today, each tied to a tithi class, nakshatra nature, vara, yoga, good choghadiya or Chandra/Tara Bala fact.
- avoid: 5-7 items {text, cites}, same length: specific things NOT to do today and when, each tied to its fact (Rahu Kaal, Bhadra, Rikta tithi, Ugra/Tikshna nakshatra, inauspicious yoga, Chandrashtama, Disha Shool, vakri graha).
- people {text, cites}: ${WORDS.people[0]}-${WORDS.people[1]} words. Who to avoid and who to seek today by Chandra rashi (Pe.rashi)${d.personal?.tara_bala ? " and by birth nakshatra (Pe.nakshatra)" : ""}, and exactly how to handle each: what to say, what not to push, who to ask for a favour, when in the day.
- work {text, cites}: ${WORDS.work[0]}-${WORDS.work[1]} words. Work and study: what kind of task fits which window and why.
- love {text, cites}: ${WORDS.love[0]}-${WORDS.love[1]} words. Love and friends: texts, plans, conversations, and when.
- money {text, cites}: ${WORDS.money[0]}-${WORDS.money[1]} words. Money habits only (behaviour, timing of purchases or payments, never gain or loss).
- mood {text, cites}: ${WORDS.mood[0]}-${WORDS.mood[1]} words. Mood and energy: how the mind runs today and how to pace it.
- remedy {text, cites}: ${WORDS.remedy[0]}-${WORDS.remedy[1]} words. Remedy and ritual of the day from R.kit and R.shool: colour, mantra, daana, and the Disha Shool remedy, in a light, doable way.

FACTS (id | fact):
${facts.map((x) => `${x.id} | ${x.text}`).join("\n")}`;
}

// ------------------------------------------------------------------ validation
/** Panchang words a daily line can be anchored on, on top of jyotish.ts VOCAB (grahas, rashis, nakshatras, taras…). */
const DAY_VOCAB = [
  "Amrit", "Shubh", "Labh", "Char", "Udveg", "Kaal", "Rog", "choghadiya", "Abhijit", "Yamaganda", "Gulika", "Bhadra", "Vishti",
  "Disha Shool", "Nanda", "Jaya", "Rikta", "Purna", "Shukla", "Krishna", "Dhruva", "Chara", "Ugra", "Mishra", "Kshipra", "Mridu", "Tikshna",
  "Ravivara", "Somavara", "Mangalavara", "Budhavara", "Guruvara", "Shukravara", "Shanivara", "vara", "karana", "yoga", "paksha",
  "Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi", "Saptami", "Ashtami", "Navami", "Dashami", "Dwadashi", "Trayodashi", "Chaturdashi",
  "Bava", "Balava", "Kaulava", "Taitila", "Gara", "Vanija", "Shakuni", "Chatushpada", "Naga", "Kimstughna",
  "Vishkambha", "Priti", "Ayushman", "Saubhagya", "Shobhana", "Atiganda", "Sukarma", "Dhriti", "Shula", "Ganda", "Vriddhi", "Dhruva",
  "Vyaghata", "Harshana", "Vajra", "Siddhi", "Vyatipata", "Variyana", "Parigha", "Shiva", "Siddha", "Sadhya", "Shubha", "Brahma", "Indra", "Vaidhriti",
  "mantra", "daana",
];
const DAY_RX = DAY_VOCAB.map((v) => [v.toLowerCase(), new RegExp(`(^|[^a-z])${v.toLowerCase().replace(/\s/g, "\\s")}(?![a-z])`, "i")] as const);
/** Weak anchors: present in most facts, so naming them alone doesn't make a line specific. */
const WEAK = new Set(["chandra", "lagna", "nakshatra", "dasha", "bindu", "gochar", "ashtakavarga", "vara", "karana", "yoga", "paksha", "choghadiya", "mantra", "daana"]);

export function dayAnchors(text: string): Set<string> {
  const t = indianText(text);
  const out = anchorsIn(t);
  for (const [v, rx] of DAY_RX) if (rx.test(t)) out.add(v);
  return out;
}
export function daySpecific(text: string, cited: string[]): boolean {
  const all = new Set(cited.flatMap((c) => [...dayAnchors(c)]));
  const strong = new Set([...all].filter((a) => !WEAK.has(a)));
  const pool = strong.size ? strong : all;
  if (!pool.size) return true;
  for (const a of dayAnchors(text)) if (pool.has(a)) return true;
  return false;
}

export const HINGLISH = /\b(yaar|aur|bas|pakka|matlab|accha|acha|arre|arey|hai|kya|nahi|nahin|bhai|bhaiya|toh|abhi|bilkul|ekdum|jhakaas|haan|chal|chalo)\b/i;
const HEALTH = /\b(ill|illness|disease|sick|sickness|fever|injur\w*|surgery|hospital|medicine|medication|cure[sd]?|healing|heal|diagnos\w*|depression|anxiety disorder|blood pressure)\b/i;
const MONEY_OUTCOME = /\b(windfall|jackpot|lottery|profit|losses?|you will (?:gain|lose|earn|win|get rich)|money (?:is|will be) coming|financial (?:gain|loss)|get rich|bonus is coming)\b/i;
const FEAR = /\b(curse[sd]?|evil eye|black magic|nazar|or else|bad luck will|doom\w*)\b/i;

export type ReportCheck = { copy: DailyReportCopy; errors: string[]; bad: Set<string> };

/**
 * Validates the model's JSON section by section. Returns the sections that passed (`copy`), the reasons the others
 * failed (`errors`, phrased for the retry note) and which keys failed (`bad`). The page shows passed sections in
 * the AI's words and the computed facts for the rest, so one weak paragraph never blanks the whole report.
 */
export function validateReport(d: unknown, facts: RFact[], banned: RegExp): ReportCheck {
  const byId = new Map(facts.map((x) => [x.id, x.text]));
  const errors: string[] = [];
  const bad = new Set<string>();
  const copy: DailyReportCopy = {};
  const o = (d ?? {}) as Record<string, unknown>;

  const check = (key: string, raw: unknown, [min, max]: [number, number], must?: string): Item | null => {
    const it = raw as { text?: unknown; cites?: unknown } | null;
    const err = (m: string) => { errors.push(`${key}: ${m}`); bad.add(key.split("[")[0]); return null; };
    if (!it || typeof it.text !== "string" || !Array.isArray(it.cites) || !it.cites.length || it.cites.length > 5) return err("text and 1-5 cites required");
    const text = it.text.trim().replace(/\s+/g, " ");
    const cites = it.cites.map(String);
    const unknown = cites.filter((c) => !byId.has(c));
    if (unknown.length) return err(`unknown cite ${unknown.join(", ")}`);
    if (must && !cites.includes(must)) return err(`must cite ${must}`);
    const n = text.split(" ").length;
    if (n < min || n > max) return err(`${n} words (want ${min}-${max})`);
    const cited = cites.map((c) => byId.get(c)!);
    if (!numbersBacked(text, cited.map((title) => ({ title, evidence: [] })))) return err("a number that is not in the cited facts (copy times exactly)");
    if (banned.test(text)) return err(`banned topic "${text.match(banned)?.[0]}"`);
    if (HEALTH.test(text)) return err(`health wording "${text.match(HEALTH)?.[0]}" (mood and energy only)`);
    if (MONEY_OUTCOME.test(text)) return err(`money outcome "${text.match(MONEY_OUTCOME)?.[0]}" (habits only)`);
    if (FEAR.test(text)) return err(`fear-based wording "${text.match(FEAR)?.[0]}"`);
    const eng = englishProblems(text);
    if (eng.length) return err(eng.join("; "));
    if (HINGLISH.test(text)) return err(`Hinglish filler "${text.match(HINGLISH)?.[0]}" (plain English)`);
    const style = styleProblems(text);
    if (style.length) return err(style.join("; "));
    if (!daySpecific(text, cited)) return err("too generic: name the tithi / nakshatra / choghadiya / graha / rashi from the cited fact");
    const plain = plainProblems(text);
    if (plain.length) return err(plain.join("; "));
    return { text, cites };
  };

  for (const k of PARA_KEYS) {
    const it = check(k, o[k], WORDS[k]);
    if (it) copy[k] = it;
  }
  // hours: one per slot, in order, each citing its own choghadiya
  const hours = Array.isArray(o.hours) ? (o.hours as { slot?: unknown }[]) : [];
  const got: HourItem[] = [];
  for (const slot of SLOTS) {
    const h = hours.find((x) => x?.slot === slot);
    if (!h) { errors.push(`hours: missing slot ${slot}`); bad.add("hours"); continue; }
    const it = check(`hours[${slot}]`, h, WORDS.hour, `C.${slot}`);
    if (it) got.push({ slot, ...it });
  }
  if (got.length >= 8) copy.hours = got;
  for (const k of ["do", "avoid"] as const) {
    const arr = Array.isArray(o[k]) ? (o[k] as unknown[]) : [];
    if (arr.length < 4 || arr.length > 8) { errors.push(`${k}: ${arr.length} items (want 5-7)`); bad.add(k); }
    const ok = arr.slice(0, 8).map((x, i) => check(`${k}[${i}]`, x, WORDS.list)).filter((x): x is Item => !!x);
    if (ok.length >= 3) copy[k] = ok;
  }
  return { copy, errors, bad };
}

/** Sections that are complete enough to show in the AI's words. */
export const reportComplete = (c: DailyReportCopy) => PARA_KEYS.every((k) => c[k]) && !!c.hours && !!c.do && !!c.avoid;
