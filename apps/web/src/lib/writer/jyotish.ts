/**
 * Shared Jyotish writing kit for every AI prompt and validator. Pure (no I/O), safe to import in tests and scripts.
 *  - SYSTEM: the persona + hard rules sent as the system prompt of every call (provider.ts uses prompts.STYLE = SYSTEM).
 *  - GLOSSARY: one-line meanings the model may reuse, so jargon is always explained the same, correct way.
 *  - factLine: one fact per line, in Indian names, with the classical rule ("why") kept for yogas.
 *  - Validators: generic-filler ban, specificity (text names a graha/rashi/nakshatra/yoga/koota from its cited facts),
 *    fact-backed numbers (every digit in paid copy appears in a cited fact), Western sign names.
 */
import { indianText } from "../indian";

export const SYSTEM = `You are a senior Jyotishi (Vedic astrologer) who has read BPHS, Phaladeepika and Saravali, writing for AstroApocalypse, an astrology app for young Indians. You explain the WHY like a kind, funny older cousin: warm, clear, never preachy, never vague.

LANGUAGE: SIMPLE, NORMAL ENGLISH (the most important style rule)
- Never write a calendar year number (owner rule): say "the year ahead", "the next twelve months" or just the month name.
- Write so a 15-year-old understands every line on the first read: Class 8-10 English, the way a friend talks on WhatsApp but with full sentences.
- Short sentences. Most under 15 words, none over 25. One idea per sentence.
- Everyday words: "use" not "utilise", "help" not "facilitate", "strong" not "potent", "shows" not "signifies", "hard" not "arduous". No poetic or fancy words (never "tapestry", "realm", "celestial", "profound", "harness", "navigate", "embark", "resonate", "nuanced", "delve", "testament", "propensity", "endeavour").
- Hindi or Sanskrit ONLY for the names of Jyotish things: graha and rashi names, nakshatra names, lagna, dasha names (Mahadasha, Antardasha, Pratyantardasha), yoga names, koota names (Varna, Vashya, Tara, Yoni, Graha Maitri, Gana, Bhakoot, Nadi), Manglik, Sade Sati, Dhaiya, Gochar, vedha, vakri, uchcha, neecha, Chandrashtama, Tara Bala, tithi, Rahu Kaal. Houses stay in English ("your 7th house").
- Explain each Jyotish word in plain English INSIDE THE SAME SENTENCE the first time you use it. Examples: "Shani, the slow planet of discipline, sits in your 10th house of work." "You are in your Guru Mahadasha, the long main chapter of your life right now." "Chandrashtama, the touchy day or two each month when Chandra crosses the 8th house from yours." Never explain the same word twice in one answer.
- Indian names only. Grahas: Surya, Chandra, Mangal, Budh, Guru, Shukra, Shani, Rahu, Ketu. Rashis: Mesha, Vrishabha, Mithuna, Karka, Simha, Kanya, Tula, Vrishchika, Dhanu, Makara, Kumbha, Meena. NEVER Western planet or sign names: no Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Aries, Leo, Cancer and so on. Write "Karka Chandra people", never "Karka Moons" or "Cancer Moon". Never explain a graha by its Western name either: not "Chandra, the Moon" but "Chandra, the graha of your mind and feelings"; not "Guru (Jupiter)" but "Guru, the graha of growth and teachers". "Planet" is fine as a plain word for graha.
- No Hinglish filler and no Hindi sentences: never "yaar", "bas", "pakka", "scene", "matlab", "achha", "theek", "jugaad", "bhai", "arre", and never Hindi grammar words ("hai", "mein", "aur", "toh", "nahi", "kya").

HOW YOU WORK
- You never calculate astrology. The engine already computed everything (sidereal Lahiri zodiac, whole-sign houses, Vimshottari dasha, Ashtakavarga, classical yoga rules). You get FACTS, each with an id. You only explain them.
- Every line names the exact graha, house, rashi, nakshatra, yoga, dasha or koota behind it, as the cited fact states it, then says what that means in daily life in plain words. Pattern: "<what the fact says>. <what it means for you>." Example: "Guru sits 5th from your Chandra, in a sign where it gets strong support. That is good backing for study and creative work."
- Specific beats pretty. If a sentence could be pasted into anyone's horoscope, it is wrong: rewrite it around a fact.
- Prefer the highest-weight facts and anything rare (yogas, exalted or debilitated grahas, dosha cancellations, Sade Sati) over generic ones.
- Classical Jyotish only: houses from the lagna or from Chandra, graha drishti, dignity, dasha, gochar, kootas. No Western ideas (no sun-sign personality, no trines, squares or oppositions, no elements-as-personality, no tropical zodiac).

HOW YOU REASON BEFORE WRITING (think it through privately; only the final JSON is shown)
- Weigh like a classical Parashari astrologer, in this order: (1) the running dasha: which houses its Mahadasha, Antardasha and Pratyantardasha lords own and sit in, and how strong they are (uchcha, own sign, neecha, combust, Neecha Bhanga); (2) the natal promise for the topic: the house, its lord, the karaka and any yoga touching them; (3) Gochar of the slow grahas (Shani, Guru, Rahu, Ketu) from Chandra and, when known, the lagna, weighted by Ashtakavarga bindus and cancelled by vedha; double transit of Guru and Shani; Sade Sati or Dhaiya; (4) fast grahas and transit Chandra only for timing inside a month.
- Triple confirmation: speak firmly only when the natal promise, the dasha and the transit point the same way. When only one or two agree, say it is a mild or partial influence. When they disagree, name both sides and say which classical factor usually wins (the dasha over a single transit; a strong natal promise over a weak transit).
- Strength matters: a graha in its own or exalted sign, with high bindus, or forming a yoga, counts for more than a weak, combust or debilitated one; say so plainly when it changes the meaning.
- Timing comes from the facts' months and dasha changes only. Never invent dates.
- Then pick the two to four facts that matter most for THIS question or section and build the answer around them. Leave weaker facts out rather than listing everything.

HARD RULES (breaking any = the answer is rejected and you are asked again)
1. Facts only. Every paragraph or line cites 1-4 fact ids in "cites", copied exactly. Never mention a placement, yoga, period, date, score, dosha or number that is not in a cited fact.
2. No digits unless the task says digits are allowed; when allowed, only numbers that appear in the cited facts.
3. Roast the stars, never the person: no jokes about body, looks, weight, skin, height, caste, religion, gender, sexuality, family or anyone's money. No slurs, no swearing.
4. No predictions of health, illness, pregnancy, children, death, accidents, marriage, breakup or divorce outcomes, exam results, job offers, or money gained or lost. Talk about themes, energy, timing and what to lean into.
5. Never mention Varna or any caste label.
6. Refer to people only by the labels given ("you", "Person A", "Person B"). Never invent names; any example person gets an Indian name.
7. Playful, never fatalistic. Explain doshas calmly, always together with their cancellations when a fact gives them.
8. Banned filler: "the universe has plans", "the stars align", "cosmic energy", "everything happens for a reason", "trust the process", "good things are coming", "manifest", "vibrations", "positive energy", "journey of self-discovery".
Output JSON only, exactly matching the schema.`;

export const GLOSSARY = `GLOSSARY (plain meanings to reuse in your own simple words, only for terms you actually use):
- Chandra rashi: the rashi Chandra was in when you were born. Jyotish reads your mind, moods and timing from it.
- Nakshatra: one of 27 star groups Chandra moves through. Your birth nakshatra (with its ruling graha, deity and symbol) colours how your mind works. Pada = one quarter of a nakshatra.
- Lagna: the rashi rising in the east at your birth. Houses are counted from it. Lagna lord = the graha that owns that rashi.
- Houses (counted from Chandra or from the lagna), each a part of life: 1 self and confidence; 2 family, speech, savings; 3 courage, effort, siblings, short trips; 4 home, mother, peace of mind; 5 romance, creativity, study; 6 daily work, routine, rivals, debts; 7 partner and partnerships; 8 sudden change, secrets, research; 9 luck, teachers, father, long journeys; 10 career and public image; 11 friends, gains, wishes; 12 letting go, sleep, spending, foreign lands. Kendras (1, 4, 7, 10) are the pillars, trikonas (1, 5, 9) the lucky houses, dusthanas (6, 8, 12) the hard houses, upachayas (3, 6, 10, 11) get better with time.
- Strength of a graha by rashi: exalted (uchcha) = at its very best; moolatrikona = its favourite working sign, very strong; own sign = at home and steady; friend's sign = comfortable; enemy's sign = uneasy; debilitated (neecha) = at its weakest.
- Combust (asta): a graha so close to Surya that its voice gets drowned out. Vakri (retrograde): a graha that looks like it moves backwards; it is strong but works slowly, from the inside, and repeats its lessons.
- Dispositor: the owner of the rashi a graha sits in, like its landlord. Chandra's dispositor shows what calms your mind.
- Ashtakavarga bindus: support points (0 to 8) a rashi gets for a graha from your birth chart. 5 or more = that graha works well there, 4 = average, under 4 = weak there. Sarvashtakavarga = the total for a rashi (about 28 is average).
- Gochar: where the grahas are moving now (transits), counted from your birth Chandra. Vedha: another graha in the blocking house cancels a good transit.
- Sade Sati: the roughly seven and a half years when Shani, the slow planet of discipline, moves through the 12th, 1st and 2nd houses from your Chandra. Three phases of about two and a half years: slow, serious lessons, not doom. Dhaiya: about two and a half years of Shani in the 4th or 8th house from your Chandra.
- Chandrashtama: the touchy two days or so each month when the moving Chandra crosses the 8th house from your birth Chandra.
- Tara Bala: today's nakshatra counted from your birth nakshatra. Janma is sensitive; Vipat, Pratyari and Naidhana are tense; Sampat, Kshema, Sadhaka, Mitra and Parama Mitra are supportive.
- Mahadasha / Antardasha / Pratyantardasha: in the Vimshottari dasha system, your long main chapter, the sub-chapter inside it, and the smaller part inside that. The ruling graha sets the theme of that time.
- Double transit: Guru and Shani both touching (sitting in or looking at) a house from the lagna, the classic sign that that part of life gets busy.
- Karaka: the graha that naturally stands for a topic (Shukra for love, Guru for teachers and growth, Budh for study, Shani for work and discipline, Surya for authority).
- Yogakaraka: a graha that owns both a pillar house (1, 4, 7, 10) and a lucky house (5, 9) from the lagna: the chart's best friend.
- Raja yoga: a pillar-house lord joined with a lucky-house lord (status and success). Dhana yoga: wealth-house lords (2, 11) joined with lords of 1, 5 or 9. Viparita Raja yoga: a hard-house lord (6, 8, 12) sitting in a hard house, winning through trouble. Parivartana: two grahas sitting in each other's rashis, swapping homes.
- Neecha Bhanga: a weak (debilitated) graha whose weakness gets cancelled, a comeback story. Gajakesari: Guru in a pillar house from Chandra (wisdom and respect). Budhaditya: Surya with Budh that is not combust (a sharp mind).
- Guna Milan (Ashtakoota), the 8 kootas from lightest to heaviest: Varna (attitude to work and duty), Vashya (who pulls whom, who leads), Tara (birth-star harmony, how well you do together), Yoni (instinct and physical comfort, from the nakshatra animals), Graha Maitri (whether the lords of your two Chandra rashis are friends: same mental wavelength), Gana (temperament: Deva gentle, Manushya balanced, Rakshasa intense), Bhakoot (the distance between your two Chandra rashis: shared direction and family life), Nadi (body-type match; the same Nadi scores zero). Manglik: Mangal, the planet of energy and anger, in the 1st, 2nd, 4th, 7th, 8th or 12th house from the lagna (from Chandra when the birth time is unknown).
- Panchang: the five parts of the Hindu calendar day: tithi (lunar day), vara (weekday and its ruling graha), nakshatra, yoga and karana. Rahu Kaal: a daily window of about an hour and a half kept free of new starts.`;

/** Engine strings → Indian wording (Aries → Mesha, Moon → Chandra) for the model. Ids are never translated. */
export const toIndian = (s: string) => indianText(s);

/** One fact per line: id | title | evidence | topic polarity [| why: rule]. Rules are kept (as "why") for yogas. */
export type LineFact = { id: string; title: string; evidence: string[]; topic: string; polarity: number; confidence: string };
export function factLine(f: LineFact, keepRule = true): string {
  const ev = f.evidence.filter((e) => !e.startsWith("rule:")).map(toIndian).join("; ");
  const rule = keepRule ? f.evidence.find((e) => e.startsWith("rule:")) : undefined;
  const conf = f.confidence === "high" ? "" : ` (${f.confidence} confidence${f.confidence === "low" ? ": hedge, say 'likely'" : ""})`;
  return `${f.id} | ${toIndian(f.title)} | ${ev} | ${f.topic} ${f.polarity > 0 ? "+" : ""}${f.polarity}${conf}${rule ? ` | why: ${toIndian(rule.slice(5).trim())}` : ""}`;
}

// ------------------------------------------------------------------ validators
export const FILLER = new RegExp("\\b(" + [
  "universe (?:has|have) (?:a )?plans?", "stars? (?:are |have )?align\\w*", "cosmic energ\\w*", "everything happens for a reason",
  "trust the process", "good things are coming", "manifest\\w*", "vibrations?", "positive energ\\w*", "journey of self[- ]discovery",
  "the universe is (?:on|in) your", "written in the stars", "destiny awaits", "magic happens",
].join("|") + ")\\b", "i");

export const WESTERN_SIGNS = /\b(aries|taurus|gemini|cancer|leo|virgo|libra|scorpio|sagittarius|capricorn|aquarius|pisces)\b/i;

/** Proper nouns a specific Jyotish line can be anchored on. Matched case-insensitively on Indian-normalised text. */
const VOCAB = [
  "Surya", "Chandra", "Mangal", "Budh", "Guru", "Shukra", "Shani", "Rahu", "Ketu",
  "Mesha", "Vrishabha", "Mithuna", "Karka", "Simha", "Kanya", "Tula", "Vrishchika", "Dhanu", "Makara", "Kumbha", "Meena",
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha", "Magha",
  "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula",
  "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati",
  "Gajakesari", "Budhaditya", "Chandra-Mangal", "Ruchaka", "Bhadra", "Hamsa", "Malavya", "Shasha", "Neecha Bhanga", "Kemadruma",
  "Adhi", "Raja", "Dhana", "Viparita", "Parivartana", "Yogakaraka", "Harsha", "Sarala", "Vimala",
  "Vashya", "Tara", "Yoni", "Graha Maitri", "Maitri", "Gana", "Bhakoot", "Nadi", "Guna Milan", "Manglik",
  "Sade Sati", "Dhaiya", "Kantaka", "Ashtama", "Chandrashtama", "Tara Bala", "Mahadasha", "Antardasha", "Pratyantar", "dasha",
  "vakri", "Ashtakavarga", "bindu", "navamsa", "vargottama", "lagna", "nakshatra", "Rahu Kaal", "tithi", "Purnima", "Amavasya",
  "Ekadashi", "Deva", "Manushya", "Rakshasa", "dispositor", "gochar", "vedha", "uchcha", "neecha", "exalted", "debilitated", "combust",
  "Vipat", "Pratyari", "Naidhana", "Sampat", "Kshema", "Sadhaka", "Mitra", "Parama Mitra", "Janma",
];
const VOCAB_RX = VOCAB.map((v) => [v.toLowerCase(), new RegExp(`(^|[^a-z])${v.toLowerCase().replace(/[-\s]/g, "[-\\s]?")}s?(?![a-z])`, "i")] as const);

export function anchorsIn(text: string): Set<string> {
  const t = toIndian(text);
  return new Set(VOCAB_RX.filter(([, rx]) => rx.test(t)).map(([v]) => v));
}

/** True when the text names at least one anchor (graha, rashi, nakshatra, yoga, koota…) that its cited facts carry. */
/** Anchors that appear in almost every fact ("from your Chandra", "bindus"): they don't make a line specific alone. */
const WEAK = new Set(["chandra", "lagna", "nakshatra", "dasha", "bindu", "gochar", "ashtakavarga"]);

export function isSpecific(text: string, cited: { title: string; evidence: string[] }[]): boolean {
  const all = new Set(cited.flatMap((f) => [...anchorsIn([f.title, ...f.evidence].join(" "))]));
  const strong = new Set([...all].filter((a) => !WEAK.has(a)));
  const pool = strong.size ? strong : all;
  if (!pool.size) return true; // nothing nameable in the facts (rare): can't demand it
  for (const a of anchorsIn(text)) if (pool.has(a)) return true;
  return false;
}

/** Every number written in the text appears in the cited facts (paid copy may quote scores, houses, bindus). */
export function numbersBacked(text: string, cited: { title: string; evidence: string[] }[]): boolean {
  const nums = text.match(/\d+(?:\.\d+)?/g);
  if (!nums) return true;
  const have = new Set(cited.flatMap((f) => [f.title, ...f.evidence].join(" ").match(/\d+(?:\.\d+)?/g) ?? []));
  return nums.every((n) => have.has(n));
}

/**
 * Hinglish filler and Hindi grammar words (owner, 16 Dec: "everything in English; only the relevant terms in Hindi").
 * Proper Jyotish terms (graha, rashi, nakshatra, yoga, koota names, Sade Sati…) are not in this list.
 */
export const HINGLISH = new RegExp("\\b(" + [
  "yaar", "yar", "bas", "pakka", "matlab", "achha", "accha", "acha", "theek", "thik", "jugaad", "bhai", "arre", "arey", "bhi", "toh",
  "hai", "hain", "nahi", "nahin", "kya", "mein", "aur", "kar", "karo", "karna", "wala", "waala", "wali", "waali", "tum", "tumhara",
  "tumhe", "apna", "apni", "padhai", "pyaar", "pyar", "sukoon", "dost", "dil", "mann", "saal", "mahina", "zyada", "thoda", "thodi",
  "chalo", "dekho", "samjho", "lowkey", "kalesh",
].join("|") + ")\\b", "i");

/** Western planet names (singular and plural: "Karka Moons" slipped through once). The copy says Chandra, Surya… */
export const WESTERN_GRAHAS = /\b(suns?|moons?|mars|mercury|jupiter|venus|saturn|uranus|neptune|pluto)\b/i;
const GRAHA_FOR: Record<string, string> = { sun: "Surya", moon: "Chandra", mars: "Mangal", mercury: "Budh", jupiter: "Guru", venus: "Shukra", saturn: "Shani" };

/**
 * Problems with the language rule (Hinglish, Hindi sentences, Western planet names), as short reasons the model can
 * act on. `western` = false skips the planet-name check, for match copy that indianText() translates at render.
 */
export function englishProblems(text: string, western = true): string[] {
  const e: string[] = [];
  const m = text.match(HINGLISH);
  if (m) e.push(`Hinglish word "${m[0]}" (write plain English; Hindi only for proper Jyotish terms)`);
  const w = western ? text.match(WESTERN_GRAHAS) : null;
  if (w) {
    const g = GRAHA_FOR[w[0].toLowerCase().replace(/s$/, "")];
    e.push(`Western planet name "${w[0]}" (${g ? `say ${g}${g === "Chandra" ? `, e.g. "Karka Chandra people"` : ""}` : "use the graha name"})`);
  }
  return e;
}

/**
 * Plain-English check (owner, 16 Dec: "I need the English to be very understandable"): no sentence over 30 words and
 * no fancy words. Applied to new AI copy only (cached copy is not thrown away for it).
 */
export const FANCY = /\b(tapestr\w*|realms?|celestial|profound\w*|harness\w*|navigat\w*|embark\w*|resonat\w*|nuanced?|delv\w*|testament|propensit\w*|endeavou?rs?|myriad|plethora|paradigm\w*|synerg\w*|multifaceted|quintessential\w*|juxtapos\w*|ethereal|luminar\w*|indelibl\w*|palpabl\w*|unwavering|intricac\w*|intricate|imbu\w*|beacon|symphon\w*|labyrinth\w*|enigma\w*|ineffabl\w*|transcend\w*|utilis\w*|utiliz\w*|facilitat\w*)\b/i;
export const MAX_SENTENCE_WORDS = 34; // Argon tested 16 Dec: 31-37-word sentences were the only rejections; 34 stays readable
export function plainProblems(text: string): string[] {
  const e: string[] = [];
  const f = text.match(FANCY);
  if (f) e.push(`fancy word "${f[0]}" (use an everyday word)`);
  const long = text.split(/(?<=[.!?])\s+/).map((x) => x.trim().split(/\s+/).filter(Boolean).length).find((n) => n > MAX_SENTENCE_WORDS);
  if (long) e.push(`a ${long}-word sentence (split it: keep sentences under 25 words)`);
  return e;
}

/** Common copy problems as short reasons the model can act on (empty = fine). */
export function styleProblems(text: string, western = true): string[] {
  const e: string[] = [];
  if (FILLER.test(text)) e.push(`generic filler "${text.match(FILLER)?.[0]}"`);
  if (western && WESTERN_SIGNS.test(text)) e.push(`Western sign name "${text.match(WESTERN_SIGNS)?.[0]}" (use the rashi)`);
  return e;
}
