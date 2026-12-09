/**
 * Archetype collectible cards (PRD 5.9). Pure: safe on client and server.
 *
 * Name  = nakshatra-lord prefix (moon nakshatra) + noun from lagna (or moon rashi if no birth time).
 * Set   = element of the sidereal Sun sign (Fire / Earth / Air / Water).
 * Rarity is HONEST: the theoretical probability of the chart's elemental PATTERN, assuming the
 * Sun, Moon and Lagna signs are independent and uniform (close for random birth moments; lagna
 * signs vary a little by latitude). Real user percentages are shown only once there are ≥500
 * profiles (see archetypeStats.ts). We never invent "only 3% of users".
 */
export const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
export const RASHIS = ["Mesha", "Vrishabha", "Mithuna", "Karka", "Simha", "Kanya", "Tula", "Vrishchika", "Dhanu", "Makara", "Kumbha", "Meena"];
export const NAKSHATRAS = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha", "Magha",
  "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula", "Purva Ashadha",
  "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"];
export const ELEMENTS = ["Fire", "Earth", "Air", "Water"] as const;
export type Element = (typeof ELEMENTS)[number];
export const elementOf = (signIdx: number): Element => ELEMENTS[signIdx % 4];

// Vimshottari order: nakshatra i is ruled by LORDS[i % 9]
const LORDS = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"] as const;
const PREFIX: Record<(typeof LORDS)[number], string> = {
  Ketu: "Ketu-Coded", Venus: "Venus-Velvet", Sun: "Sun-Kissed", Moon: "Moon-Moody", Mars: "Mars-in-Mood",
  Rahu: "Rahu-Rizz", Jupiter: "Jupiter-Jolly", Saturn: "Shani-Shift", Mercury: "Mercury-Mouthed",
};
const NOUN = ["Menace", "Snack Hoarder", "Gossip Oracle", "Comfort Captain", "Monarch", "Spreadsheet Saint",
  "Peace Diplomat", "Receipt Keeper", "Road-Trip Nomad", "CEO", "Alien Ambassador", "Dream Merchant"];
const FLAVOUR: Record<(typeof LORDS)[number], string> = {
  Ketu: "Detached, mysterious, leaves the group chat without a word and is somehow still loved.",
  Venus: "Romantic about everything: chai, sunsets, a well-made spreadsheet.",
  Sun: "Walks in like the background music started. Needs a little applause.",
  Moon: "Feels the room before entering it. Mood ring with WiFi.",
  Mars: "Fast replies, faster opinions. Will fight a vending machine and win.",
  Rahu: "Obsessive hyperfocus, 47 tabs open, all of them important.",
  Jupiter: "Unpaid life coach of the friend group. Advice comes with snacks.",
  Saturn: "Slow, steady, disciplined. Their 5-year plan has a 5-year plan.",
  Mercury: "Talks fast, texts faster, has a meme for every crisis.",
};

export type Rarity = "Common" | "Rare" | "Epic" | "Mythic";
export const RARITY_ORDER: Rarity[] = ["Common", "Rare", "Epic", "Mythic"];

/** Minimal chart shape; the full `Chart` from lib/astro.ts satisfies it. */
export type ArchChart = {
  sun_sign_vedic: string;
  moon: { sign_index: number; nakshatra_index: number };
  lagna: { sign_index: number } | null;
};

export type Archetype = {
  key: string; name: string; set: Element; rarity: Rarity;
  pattern: string; probability: number; // theoretical, 0..1
  flavour: string; lord: string; nakshatra: string; nounFrom: "lagna" | "moon";
};

export function rarityFor(sun: number, moon: number, lagna: number | null): { rarity: Rarity; pattern: string; probability: number } {
  const same = elementOf(sun) === elementOf(moon);
  if (lagna === null) {
    if (sun === moon) return { rarity: "Epic", pattern: "Sun and Moon in the same sign", probability: 1 / 12 };
    if (same) return { rarity: "Rare", pattern: `Sun and Moon both ${elementOf(sun)}`, probability: 1 / 4 - 1 / 12 };
    return { rarity: "Common", pattern: "Sun and Moon in different elements", probability: 3 / 4 };
  }
  if (sun === moon && moon === lagna) return { rarity: "Mythic", pattern: "Sun, Moon and Lagna in one sign", probability: 1 / 144 };
  if (same && elementOf(lagna) === elementOf(sun)) return { rarity: "Epic", pattern: `Triple ${elementOf(sun)}: Sun, Moon and Lagna`, probability: 1 / 16 - 1 / 144 };
  if (same) return { rarity: "Rare", pattern: `Sun and Moon both ${elementOf(sun)}`, probability: 3 / 16 };
  return { rarity: "Common", pattern: "Sun and Moon in different elements", probability: 3 / 4 };
}

export function archetypeFor(chart: ArchChart): Archetype {
  const sun = SIGNS.indexOf(chart.sun_sign_vedic);
  const moon = chart.moon.sign_index;
  const lagna = chart.lagna?.sign_index ?? null;
  const lord = LORDS[chart.moon.nakshatra_index % 9];
  const nounIdx = lagna ?? moon;
  const r = rarityFor(sun < 0 ? 0 : sun, moon, lagna);
  return {
    key: `${lord}-${nounIdx}-${r.rarity}`,
    name: `${PREFIX[lord]} ${NOUN[nounIdx]}`,
    set: elementOf(sun < 0 ? 0 : sun),
    lord, nakshatra: NAKSHATRAS[chart.moon.nakshatra_index], nounFrom: lagna === null ? "moon" : "lagna",
    flavour: FLAVOUR[lord],
    ...r,
  };
}

export const pctLabel = (p: number) => (p >= 0.1 ? `${Math.round(p * 100)}%` : `${(p * 100).toFixed(1)}%`);
