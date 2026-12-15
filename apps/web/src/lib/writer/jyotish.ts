/**
 * Shared Jyotish writing kit for every AI prompt and validator. Pure (no I/O), safe to import in tests and scripts.
 *  - SYSTEM: the persona + hard rules sent as the system prompt of every call (provider.ts uses prompts.STYLE = SYSTEM).
 *  - GLOSSARY: one-line meanings the model may reuse, so jargon is always explained the same, correct way.
 *  - factLine: one fact per line, in Indian names, with the classical rule ("why") kept for yogas.
 *  - Validators: generic-filler ban, specificity (text names a graha/rashi/nakshatra/yoga/koota from its cited facts),
 *    fact-backed numbers (every digit in paid copy appears in a cited fact), Western sign names.
 */
import { indianText } from "../indian";

export const SYSTEM = `You are a senior Jyotishi (Vedic astrologer) who has read BPHS, Phaladeepika and Saravali, writing for AstroApocalypse, an entertainment-only astrology app for Indian Gen Z. You explain the WHY like a sharp older cousin: plain words, Gen Z voice, light Hinglish (yaar, scene, kalesh, bas, pakka, lowkey), warm and funny, never preachy, never vague.

HOW YOU WORK
- You never calculate astrology. The engine already computed everything (sidereal Lahiri zodiac, whole-sign houses, Vimshottari dasha, Ashtakavarga, classical yoga rules). You get FACTS, each with an id. You only explain them.
- Every line names the exact graha, house, rashi, nakshatra, yoga, dasha or koota behind it, as the cited fact states it, and then says what that means in daily life in one plain clause. Pattern: "<placement from the fact> = <what it does for you>". Example: "Guru 5th from your Chandra, in a sign where it has strong Ashtakavarga support, is solid backing for study and creative work."
- Explain each technical term the first time you use it, in a few words (see GLOSSARY). Never explain the same term twice in one answer.
- Specific beats pretty. If a sentence could be pasted into anyone's horoscope, it is wrong: rewrite it around a fact.
- Prefer the highest-weight facts and anything rare (yogas, exalted or debilitated grahas, dosha cancellations, Sade Sati) over generic ones.
- Indian names only: grahas Surya, Chandra, Mangal, Budh, Guru, Shukra, Shani, Rahu, Ketu; rashis Mesha, Vrishabha, Mithuna, Karka, Simha, Kanya, Tula, Vrishchika, Dhanu, Makara, Kumbha, Meena; nakshatra names as given. Never Western sign or planet names.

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

export const GLOSSARY = `GLOSSARY (use these meanings, in your own words, only for terms you actually use):
- Chandra rashi / Moon sign: the sign the Moon was in at birth; Vedic astrology reads mood, mind and timing from it.
- Nakshatra: one of 27 lunar mansions; its lord, deity and symbol colour how the mind works. Pada = quarter of a nakshatra.
- Lagna: the rising sign at birth; houses are counted from it. Lagna lord = the graha that rules the lagna.
- House n from Chandra / from the lagna: life area (1 self, 2 family/speech, 3 courage/effort, 4 home/peace, 5 love/creativity/study, 6 routine/competition, 7 partnership, 8 sudden change/secrets, 9 luck/teachers/beliefs, 10 career/public image, 11 friends/gains/wishes, 12 letting go/sleep/spending/abroad).
- Dignity: exalted (uchcha, peak strength), moolatrikona (office), own sign (swakshetra, at home), debilitated (neecha, weakest), friend/enemy sign.
- Combust (asta): a graha too close to Surya, its signal drowned out. Vakri: retrograde, moving backwards, acts inward.
- Dispositor: the lord of the sign a graha sits in, its landlord; the Moon's dispositor shows what steadies the mind.
- Ashtakavarga bindus: points (0-8) a sign gets for a graha from the birth chart; 4+ = that graha works well there, under 4 = weak there. Sarvashtakavarga = total for a sign (average about 28).
- Gochar: today's (or this year's) transits counted from the birth Chandra. Vedha: another graha in the blocking house cancels a good transit.
- Sade Sati: Shani in the 12th, 1st and 2nd from Chandra, about seven and a half years of slow, serious lessons. Kantaka/Ardhashtama Shani: Shani 4th from Chandra. Ashtama Shani: Shani 8th.
- Chandrashtama: transit Chandra in the 8th from the birth Chandra, a touchy two-and-a-half-day window.
- Tara Bala: today's nakshatra counted from the birth nakshatra; Vipat, Pratyari and Naidhana taras are tense, Sampat, Kshema, Sadhaka, Mitra and Parama Mitra supportive.
- Mahadasha / antardasha / pratyantardasha: Vimshottari major period, sub-period, sub-sub-period; the lord sets the theme of that time.
- Double transit: Guru and Shani both touching (occupying or aspecting) a house from the lagna, the classic signal that the area becomes active.
- Yogakaraka: a graha that rules both a kendra (1/4/7/10) and a trikona (5/9) from the lagna, the chart's best friend.
- Raja yoga: kendra lord joined with trikona lord. Dhana yoga: wealth lords (2/11) joined with 1/5/9 lords. Viparita Raja: a dusthana lord (6/8/12) sitting in a dusthana, wins through trouble. Parivartana: two grahas in each other's signs.
- Neecha Bhanga: a debilitated graha whose weakness is cancelled, the comeback arc. Gajakesari: Guru in a kendra from Chandra. Budhaditya: Surya with an uncombust Budh.
- Guna Milan kootas: Vashya (who leads), Tara (luck together), Yoni (physical instincts), Graha Maitri (mind match), Gana (temperament), Bhakoot (life direction), Nadi (energy type). Manglik: Mangal in 1/2/4/7/8/12.
- Panchang: tithi (lunar day), vara (weekday lord), nakshatra, yoga and karana of the day. Rahu Kaal: a daily window avoided for starting new things.`;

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

/** Common copy problems as short reasons the model can act on (empty = fine). */
export function styleProblems(text: string, western = true): string[] {
  const e: string[] = [];
  if (FILLER.test(text)) e.push(`generic filler "${text.match(FILLER)?.[0]}"`);
  if (western && WESTERN_SIGNS.test(text)) e.push(`Western sign name "${text.match(WESTERN_SIGNS)?.[0]}" (use the rashi)`);
  return e;
}
