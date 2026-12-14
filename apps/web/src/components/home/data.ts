/**
 * Home page copy (PRD 00 §3, PRD 01 §3, PRD 02 §3). Every ₹ amount is read from lib/pricing.ts.
 * Roast lines follow CLAUDE.md rule 6: no caste, religion, body, appearance or slur jokes.
 */
import { REFUND_POLICY_ENABLED, TIERS, rupees, tierPrice } from "@/lib/pricing";
import type { IconName } from "@/components/ds/Icon";

export const KICKER = "Real astrology logic. Unreal fun.";
export const SUBHEAD_LINES = [
  "Swiss Ephemeris maths, the classical 36-point Guna Milan, and a roast your group chat will screenshot.",
  "Stars or just DMs? Find out in 30 seconds.",
];
export const HERO_CTA = "Check our match — free";

export const REASSURANCE: { icon: IconName; text: string }[] = [
  { icon: "login-off", text: "No login" },
  { icon: "card-off", text: "No card" },
  { icon: "clock", text: "Result in 30 sec" },
];

/** Desktop speech bubble (PRD 02 §3.2): ≤ 7 words each, cycles every 3.5s. */
export const BUBBLE = ["I can check your crush.", "I can roast your chart.", "I can expose your squad.", "I do real maths. Promise."];

/** Squad per-person price, derived from the squad tier price / 3. */
export const SQUAD_PER_PERSON = `${rupees(Math.round(TIERS.squad.paise / 3))} per person`;

/** The three maths badges (PRD 01 §3.3) + their ≤ 60-word explainers (bottom sheet) and desktop D3 cards. */
export const MATHS: { id: string; icon: IconName; title: string; badge: string; card: string; explainer: string; anchor: string }[] = [
  {
    id: "ephemeris", icon: "sun", anchor: "ephemeris",
    title: "Swiss Ephemeris",
    badge: "the planetary engine pro astrology software uses",
    card: "Planet positions to the arc-second, the engine pro astrology software uses.",
    explainer:
      "Every planet's position at the exact minute and place of birth comes from the Swiss Ephemeris, the same astronomical engine behind professional astrology software. No lookup tables, no sun-sign guessing: Moon, Mars, Venus and the rest are computed to the arc-second before a single joke is written.",
  },
  {
    id: "lahiri", icon: "moon", anchor: "lahiri",
    title: "Sidereal · Lahiri",
    badge: "the ayanamsa Indian astrologers use",
    card: "The ayanamsa Indian astrologers use, not the Western tropical zodiac.",
    explainer:
      "Western horoscopes use the tropical zodiac. Vedic astrology uses the sidereal zodiac, corrected by an ayanamsa. We use Lahiri, the standard adopted in India, so your moon rashi and nakshatra match what a pandit's software would print. That is why your sign here may differ from the one in a magazine.",
  },
  {
    id: "guna", icon: "koota", anchor: "guna-milan",
    title: "36-point Guna Milan",
    badge: "all 8 kootas, scored classically",
    card: "All 8 kootas, Varna to Nadi, scored the classical way.",
    explainer:
      "Guna Milan compares two moon nakshatras across eight kootas worth 36 points: Varna, Vashya, Tara, Yoni, Graha Maitri, Gana, Bhakoot and Nadi. We score each one with the classical tables and check our results against reference tools. The roast is ours. The 36 points are not.",
  },
];

/** Sample share card roast pool (PRD 01 §3.4): 12 lines, never repeat the previous one. */
export const ROASTS_PARTNER = [
  "Karka moon says “I'm fine.” Simha moon hears “please perform.”",
  "One replies in 4 hours. The other has read it in 4 seconds.",
  "Great chemistry. Tragic at picking a restaurant.",
  "One plans the trip. The other plans the caption.",
  "Mars says passion. Saturn says “let's discuss this tomorrow.”",
  "You will fight about who said it first. You will both be wrong.",
  "Venus is thrilled. The group chat is exhausted.",
  "Riya double-texts. Arjun double-taps. Somehow it works.",
  "Karka moon cries at ads. Simha moon wants credit for not crying.",
  "Compatible enough to share fries. Not the last one.",
  "The stars approve. Your Spotify Blend does not.",
  "Strong Graha Maitri. Weak at deciding who calls first.",
];
export const ROASTS_EX = [
  "The stars left you on read too.",
  "Nadi says no. Your 2 a.m. self says maybe. Listen to Nadi.",
  "31 out of 100. The other 69 are in your screenshots folder.",
  "Saturn is not mad. Just disappointed. Again.",
];
export const ROASTS_SQUAD = [
  "The Glue: Riya. The Chaos Agent: Kabir. Arjun brings snacks.",
  "Riya holds the plan. Kabir loses the tickets.",
  "One sends voice notes. Two pretend they didn't get them.",
  "Squad Gana: one deva, one manushya, one pure rakshasa energy.",
];

export const SAMPLE_SIGNS = "Karka moon × Simha moon";

/** Mobile S5 (PRD 01 §3.6): ≤ 4 per list, line icons. */
export const FREE_LIST: { icon: IconName; text: string }[] = [
  { icon: "moon", text: "Sun, moon & nakshatra" },
  { icon: "flame", text: "A roast each" },
  { icon: "lock", text: "3 chart teasers" },
  { icon: "score", text: "Sealed score (unlock to read)" },
];
export const MATCH_LIST: { icon: IconName; text: string }[] = [
  { icon: "score", text: "Exact score /100" },
  { icon: "koota", text: "All 8 kootas explained" },
  { icon: "flag", text: "Fights, red flags & tips" },
  { icon: "story", text: "Story mode + HD cards" },
];

/** Desktop D5 comparison table (PRD 02 §3.6). true = tick, false = dash, string = text. */
type Cell = boolean | string;
export const COMPARE_COLS = [
  { id: "free", name: "Free check", price: "Free" },
  { id: "single", name: TIERS.single.name, price: tierPrice("single") },
  { id: "match", name: TIERS.match.name, price: tierPrice("match") },
  { id: "squad", name: TIERS.squad.name, price: tierPrice("squad") },
] as const;
export const COMPARE_ROWS: { label: string; cells: [Cell, Cell, Cell, Cell] }[] = [
  { label: "People", cells: ["2", "1", "2", "Up to 3"] },
  { label: "Sun, moon, nakshatra", cells: [true, true, true, true] },
  { label: "A roast each", cells: [true, "Deep roast", true, true] },
  { label: "Score /100", cells: ["Sealed", false, "Exact", "Group map"] },
  { label: "All 8 kootas explained", cells: [false, false, true, "Pairwise"] },
  { label: "Fights, red flags, survival tips", cells: ["Teasers", "Your own patterns", true, true] },
  { label: "Roles (Glue, Drama Starter, Chaos Agent)", cells: [false, false, false, true] },
  { label: "Story mode + HD share cards", cells: [false, true, true, true] },
  { label: "One-time, no auto-renew", cells: [false, true, true, true] },
];

export const PEOPLE_TIER = { "1": "single", "2": "match", "3": "squad" } as const;

const REFUND_ANSWER = REFUND_POLICY_ENABLED
  ? "Yes. Not happy? Email us within 24 hours of buying and we refund the full amount. No forms, no questions. It goes back to your original payment method through Razorpay in 5 to 7 working days."
  : "If you paid and the report didn't unlock, email us and we'll fix it or refund you.";

/** FAQ (PRD 01 §3.7: max 5 on mobile, ≤ 60 words each; PRD 02 §3.9: 5 + 5 on desktop). */
export const FAQ_MAIN = [
  {
    id: "real", q: "Is this real astrology?",
    a: "The maths is real. Planet positions come from the Swiss Ephemeris, in the sidereal zodiac with the Lahiri ayanamsa, and the score is the classical 36-point Guna Milan across all 8 kootas. The jokes are ours. It's for entertainment, not life decisions.",
  },
  {
    id: "time", q: "What if I don't know the birth time?",
    a: "Totally fine, that's the default. Guna Milan only needs the Moon, so we use the Moon-based method and skip anything that needs a rising sign. If the missing time could move the score, we say so on the result, usually by about 2 points.",
  },
  {
    id: "tiers", q: `What do I get for ${tierPrice("single")} / ${tierPrice("match")} / ${tierPrice("squad")}?`,
    a: `${tierPrice("single")} Single Scan: your own chart, fully roasted. ${tierPrice("match")} Full Match: the exact score, all 8 kootas explained, fights, red flags, survival tips, story mode and HD cards. ${tierPrice("squad")} Squad: up to 3 people, who's the glue and who's the chaos agent. One time, no subscription.`,
  },
  { id: "refund", q: "Can I get a refund?", a: REFUND_ANSWER },
  {
    id: "data", q: "What happens to the birth details?",
    a: "They're used only to compute the charts. Birth details auto-delete after 30 days and are never sold. The AI that writes the jokes never sees names or birth details, only computed chart facts. Use nicknames if you like.",
  },
];
export const FAQ_MORE = [
  {
    id: "account", q: "Do I need an account?",
    a: "No. The free check needs no login, no email and no card. After you pay you can save your report with Google or an email code so it's on every phone. That part is optional.",
  },
  {
    id: "names", q: "Can I hide our names on the share card?",
    a: "Yes. Switch on “Hide names” and every public card reads Person A × Person B. Your report still uses the nicknames you typed.",
  },
  {
    id: "pay", q: "How does payment work?",
    a: "One-time payment through Razorpay: UPI, QR or card. No subscription and no auto-renew. We never see your UPI PIN, card or bank details. The price you see is the price you pay.",
  },
  {
    id: "advice", q: "Should I decide things based on this?",
    a: "Please don't. It's real astrology maths with jokes on top, made for fun. It isn't advice about health, money, relationships or marriage.",
  },
  {
    id: "squad", q: "Can I check a whole squad?",
    a: `Yes, up to 3 people for ${tierPrice("squad")} (${SQUAD_PER_PERSON}). You get the pairwise kootas plus the roles: the glue, the drama starter and the chaos agent.`,
  },
];

/* ---------- design v3 additions ---------- */

/** Hero spec table (design v3 §8). */
export const SPEC_ROWS: { k: string; v: string }[] = [
  { k: "Engine", v: "Swiss Ephemeris" },
  { k: "Matching", v: "36-point Ashtakoota" },
  { k: "Data", v: "Auto-deleted after 30 days" },
];

/** TAB. 02: the eight kootas and their classical maximum points (sum 36). Varna category labels are never shown. */
export const KOOTAS: { name: string; what: string; max: number }[] = [
  { name: "Varna", what: "Work temperament", max: 1 },
  { name: "Vashya", what: "Who leads, who follows", max: 2 },
  { name: "Tara", what: "Birth-star luck cycle", max: 3 },
  { name: "Yoni", what: "Instinct and comfort", max: 4 },
  { name: "Graha Maitri", what: "Friendship of the Moon lords", max: 5 },
  { name: "Gana", what: "Temperament: deva, manushya, rakshasa", max: 6 },
  { name: "Bhakoot", what: "Distance between the Moon signs", max: 7 },
  { name: "Nadi", what: "The pulse; same nadi scores zero", max: 8 },
];

/**
 * § 03 sample report. SAMPLE inputs, REAL maths: every value below was computed by services/astro
 * (compute_chart + guna_milan, Lahiri) for these exact inputs on 11 Dec 2026. Re-run to verify:
 *   Riya  14 Feb 2001 10:30 IST, Jaipur (26.920, 75.788)
 *   Arjun 03 Aug 2000 18:15 IST, Pune   (18.520, 73.855)
 * The score is deliberately shown sealed, as an unpaid result would be.
 */
export const SAMPLE = {
  id: "SAMPLE-01",
  people: [
    { name: "Riya", born: "14 FEB 2001 · 10:30", place: "Jaipur, RJ", geo: "26.92°N 75.79°E" },
    { name: "Arjun", born: "03 AUG 2000 · 18:15", place: "Pune, MH", geo: "18.52°N 73.86°E" },
  ],
  rows: [
    { k: "Sun", a: "Kumbha 01°42′", b: "Karka 17°37′" },
    { k: "Moon", a: "Tula 20°38′", b: "Kanya 04°32′" },
    { k: "Nakshatra", a: "Vishakha · p1", b: "Uttara Phalguni · p3" },
    { k: "Lagna", a: "Mesha 10°06′", b: "Makara 04°20′" },
  ],
  /** Riya's rashi chart (sign index per graha, lagna Mesha). */
  chartA: {
    lagnaSign: 0,
    planets: [
      { id: "SU", signIndex: 10 }, { id: "MO", signIndex: 6 }, { id: "MA", signIndex: 7 }, { id: "ME", signIndex: 9, retrograde: true },
      { id: "JU", signIndex: 1 }, { id: "VE", signIndex: 11 }, { id: "SA", signIndex: 1 }, { id: "RA", signIndex: 2, retrograde: true }, { id: "KE", signIndex: 8 },
    ],
  },
  findings: [
    { id: "F-01", koota: "Graha Maitri", score: "5/5", fact: "Moon lords Venus and Mercury are friends" },
    { id: "F-02", koota: "Yoni", score: "0/4", fact: "Tiger meets cow" },
    { id: "F-03", koota: "Bhakoot", score: "0/7", fact: "Moons sit 2/12 apart" },
    { id: "F-04", koota: "Nadi", score: "8/8", fact: "Different nadis: no nadi dosha" },
  ],
  locked: ["Biggest fight trigger", "Red flag ranking", "Survival tip"],
} as const;
