/**
 * Daily Kalesh Forecast. Pure + deterministic per (moon rashi, date): the transits are fixed for
 * a date (06:00 IST, sidereal Lahiri). No randomness and no seeded picks.
 * Classical rules used (house counted from the natal Moon, i.e. Chandra lagna):
 *  - Transit Moon in 8th = Chandrashtama (tense day); 4th/12th mildly tense; 1/3/6/7/10/11 good.
 *  - Saturn in 12th/1st/2nd = Sade Sati; 8th = Ashtama Shani; 4th = Kantaka Shani.
 *  - Mars in 1/4/7/8/12 = heated; Rahu/Ketu in 1/7 = confusing.
 *  - Jupiter in 2/5/7/9/11 = protective (Guru bala).
 *  - Retrograde Mercury/Venus/Mars add chaos to texts, romance and tempers.
 *  - Tara Bala (when the birth nakshatra is known): today's Moon nakshatra counted from the janma nakshatra;
 *    Vipat (3), Pratyari (5) and Naidhana (7) are tense, Sampat/Kshema/Sadhaka/Mitra/Parama Mitra supportive.
 *  - Avoid = the Moon sign having Chandrashtama today; Vibe with = the Moon sign for whom today's Moon is 11th (labha).
 * Nothing is random or pre-printed: the fallback line is the day's strongest computed factor (the AI line, when it
 * arrives, words the same facts; lib/writer/daily.ts).
 */
import { indianText } from "../indian";
import { NAKSHATRAS, RASHIS, SIGNS } from "./archetype";

export type TransitPlanet = { sign: string; rashi: string; sign_index: number; retrograde: boolean; nakshatra?: string; degree?: number; pada?: number };
/** Engine v5 panchang (at sunrise, New Delhi) + Rahu Kaal; absent on days cached before it deployed. */
export type Panchang = {
  tithi: { index: number; name: string; paksha: "Shukla" | "Krishna" }; vara: { name: string; lord: string };
  nakshatra: { name: string; index: number; pada: number; lord: string }; yoga: { name: string; inauspicious: boolean }; karana: string;
  city: string; sunrise?: string; sunset?: string; rahu_kaal?: { start: string; end: string };
};
export type Transits = {
  date: string; planets: Record<string, TransitPlanet>;
  panchang?: Panchang; ingress?: { graha: string; from: string; to: string; sign_index: number }[];
  stations?: { graha: string; turns: "retrograde" | "direct" }[];
};

export type Factor = { label: string; weight: number; key: string };

/** The strongest factor in plain words, for the meter's headline (the technical label stays in "why"). */
const TARA_PLAIN = [
  "Today's star is your own birth star. Feelings run high, so pause before you react.",
  "Today's star brings gains. A good day to ask for something or start small things.",
  "Today's star is a tricky one for you. Expect small hold-ups and keep a plan B.",
  "Today's star feels safe and settled. Good for steady work and family time.",
  "Today's star tends to bring friction. Skip arguments and don't push people.",
  "Today's star helps effort. Work you put in today moves forward.",
  "Today's star is the toughest one for you. Keep the day simple and skip big starts.",
  "Today's star is friendly. People are easier to deal with than usual.",
  "Today's star is the friendliest one for you. A good day to begin things.",
];
const PLAIN: Record<string, string> = {
  chandrashtama: "Chandra is in your touchy 8th today. Keep replies short and skip new arguments.",
  moon_bad: "Chandra sits in a tiring spot from yours today. Keep plans light.",
  moon_vedha: "Chandra is on your side today, but part of that help is blocked. Go step by step.",
  moon_good: "Chandra is on your side today. Good for people, plans and asking for things.",
  av_strong: "Your own chart backs Chandra today, so the day feels steadier than it looks.",
  av_weak: "Your own chart gives Chandra little support today. Rest more, react less.",
  ingress: "A slow graha changes sign today. Big shifts start quietly, so watch, don't rush.",
  sadesati: "Shani is pressing on your Chandra (Sade Sati). Slow and steady works best.",
  ashtama_shani: "Shani is in your 8th from Chandra. Expect delays and keep your patience.",
  kantaka: "Shani is in your 4th from Chandra. Home and peace of mind need care.",
  mars: "Mangal is stirring things up for you. Tempers rise fast, so count to ten.",
  nodes: "Rahu and Ketu sit across your Chandra. Things can feel confusing, so double-check.",
  merc_rx: "Budh is moving backwards. Re-read messages before you hit send.",
  venus_rx: "Shukra is moving backwards. Old feelings and old people may come back.",
  mars_rx: "Mangal is moving backwards. Energy feels stuck, so finish old tasks.",
  jupiter: "Guru is protecting you right now, which softens whatever the day brings.",
};

const METER = [
  { max: 25, label: "Zen Mode", emoji: "🧘" },
  { max: 50, label: "Mild Masala", emoji: "🌶️" },
  { max: 75, label: "Spicy Kalesh", emoji: "🔥" },
  { max: 101, label: "Full Daily Soap", emoji: "📺" },
];

const house = (from: number, to: number) => ((to - from + 12) % 12) + 1;

const TARA = ["Janma", "Sampat", "Vipat", "Kshema", "Pratyari", "Sadhaka", "Naidhana", "Mitra", "Parama Mitra"];
const TARA_W = [6, -6, 10, -6, 10, -6, 14, -6, -8];

// Classical Moon gochar vedha pairs (good house -> blocking house); Budh never blocks Chandra (Phaladeepika 26).
const MOON_VEDHA: Record<number, number> = { 1: 5, 3: 9, 6: 12, 7: 2, 10: 4, 11: 8 };

/**
 * `moonBav`: the person's natal Bhinnashtakavarga row for Chandra (12 bindu counts by sign) when their chart has it
 * (engine v5). Today's Chandra in a sign with 5+ bindus calms the day, 0-2 bindus adds strain (4 = par).
 */
export function kaleshFactors(moon: number, t: Transits, janmaNak: number | null = null, moonBav: number[] | null = null): Factor[] {
  const p = t.planets, f: Factor[] = [];
  const tn = p.Moon.nakshatra ? NAKSHATRAS.indexOf(p.Moon.nakshatra) : -1;
  if (janmaNak != null && janmaNak >= 0 && tn >= 0) {
    const n = (tn - janmaNak + 27) % 27, k = n % 9;
    const ord = (x: number) => x + (x % 10 === 1 && x !== 11 ? "st" : x % 10 === 2 && x !== 12 ? "nd" : x % 10 === 3 && x !== 13 ? "rd" : "th");
    f.push({ key: TARA_W[k] > 0 ? "tara_bad" : "tara_good", weight: TARA_W[k], label: `Tara Bala: ${TARA[k]}, the ${ord(k + 1)} tara (Chandra in ${p.Moon.nakshatra}, ${ord(n + 1)} nakshatra from your janma nakshatra)` });
  }
  const hm = house(moon, p.Moon.sign_index), hs = house(moon, p.Saturn.sign_index), hma = house(moon, p.Mars.sign_index);
  const hj = house(moon, p.Jupiter.sign_index), hr = house(moon, p.Rahu.sign_index), hk = house(moon, p.Ketu.sign_index);
  if (hm === 8) f.push({ key: "chandrashtama", weight: 25, label: "Chandrashtama: transit Chandra is 8th from your Chandra" });
  else if (hm === 4 || hm === 12) f.push({ key: "moon_bad", weight: 10, label: `Transit Chandra is ${ord(hm)} from your Chandra` });
  else if ([1, 3, 6, 7, 10, 11].includes(hm)) {
    const vh = MOON_VEDHA[hm];
    const blocker = Object.entries(p).find(([g, x]) => g !== "Moon" && g !== "Mercury" && house(moon, x.sign_index) === vh)?.[0];
    if (blocker) f.push({ key: "moon_vedha", weight: 0, label: `Transit Chandra is ${ord(hm)} from your Chandra (supportive), but ${indianText(blocker)} in your ${ord(vh)} blocks it (vedha)` });
    else f.push({ key: "moon_good", weight: -6, label: `Transit Chandra is ${ord(hm)} from your Chandra (supportive)` });
  }
  if (moonBav?.length === 12) {
    const b = moonBav[p.Moon.sign_index];
    if (b >= 5) f.push({ key: "av_strong", weight: -6, label: `Ashtakavarga: your chart gives Chandra ${b} bindus in ${p.Moon.rashi} (strong)` });
    else if (b <= 2) f.push({ key: "av_weak", weight: 6, label: `Ashtakavarga: your chart gives Chandra only ${b} bindus in ${p.Moon.rashi} (weak)` });
  }
  for (const x of t.ingress ?? []) if (["Saturn", "Jupiter", "Rahu"].includes(x.graha))
    f.push({ key: "ingress", weight: 4, label: `${indianText(x.graha)} moves into ${x.to} today, your ${ord(house(moon, x.sign_index))} from Chandra` });
  if ([12, 1, 2].includes(hs)) f.push({ key: "sadesati", weight: 12, label: `Sade Sati: Shani is ${ord(hs)} from your Chandra` });
  else if (hs === 8) f.push({ key: "ashtama_shani", weight: 12, label: "Ashtama Shani: Shani is 8th from your Chandra" });
  else if (hs === 4) f.push({ key: "kantaka", weight: 8, label: "Kantaka Shani: Shani is 4th from your Chandra" });
  if ([1, 4, 7, 8, 12].includes(hma)) f.push({ key: "mars", weight: 8, label: `Mangal is ${ord(hma)} from your Chandra` });
  if ([1, 7].includes(hr) || [1, 7].includes(hk)) f.push({ key: "nodes", weight: 6, label: "Rahu/Ketu on your 1st–7th axis from the Chandra" });
  if (p.Mercury.retrograde) f.push({ key: "merc_rx", weight: 10, label: "Budh is vakri (retrograde)" });
  if (p.Venus.retrograde) f.push({ key: "venus_rx", weight: 8, label: "Shukra is vakri (retrograde)" });
  if (p.Mars.retrograde) f.push({ key: "mars_rx", weight: 8, label: "Mangal is vakri (retrograde)" });
  if ([2, 5, 7, 9, 11].includes(hj)) f.push({ key: "jupiter", weight: -10, label: `Guru is ${ord(hj)} from your Chandra (protective)` });
  return f;
}

export function ord(n: number) {
  return n + (n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th");
}

export function forecast(moon: number, day: string, t: Transits, janmaNak: number | null = null, moonBav: number[] | null = null) {
  const factors = kaleshFactors(moon, t, janmaNak, moonBav);
  const kalesh = Math.max(3, Math.min(97, 30 + factors.reduce((s, x) => s + x.weight, 0)));
  const meter = METER.find((m) => kalesh < m.max)!;
  const top = [...factors].sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight))[0];
  const hm = house(moon, t.planets.Moon.sign_index);
  // computed, never canned: the strongest factor in words (shown until / unless the AI line arrives)
  const tk = janmaNak != null && t.planets.Moon.nakshatra ? (((NAKSHATRAS.indexOf(t.planets.Moon.nakshatra) - janmaNak + 27) % 27) % 9) : -1;
  const oneLiner = top ? (top.key.startsWith("tara") && tk >= 0 ? TARA_PLAIN[tk] : PLAIN[top.key] ?? `${indianText(top.label)}.`) : "A quiet day in the sky for you. No graha is pressing on your Chandra.";
  // Avoid: people whose Moon sign is in Chandrashtama today (today's Moon is 8th from theirs): touchy all day.
  // Vibe with: people for whom today's Moon is 11th (labha bhava): generous and easy today.
  const tm = t.planets.Moon.sign_index;
  const avoidIdx = (tm - 7 + 12) % 12;
  const vibeIdx = (tm - 10 + 12) % 12;
  return {
    day, rashi: RASHIS[moon], sign: SIGNS[moon], kalesh, meter, oneLiner,
    avoid: { rashi: RASHIS[avoidIdx], sign: SIGNS[avoidIdx] },
    vibe: { rashi: RASHIS[vibeIdx], sign: SIGNS[vibeIdx] },
    factors: factors.sort((a, b) => b.weight - a.weight),
    moonTransit: { rashi: t.planets.Moon.rashi, nakshatra: t.planets.Moon.nakshatra ?? null, house: house(moon, t.planets.Moon.sign_index) },
    panchang: t.panchang ?? null,
    // which bucket of the AI-copy cache this reading belongs to (lib/writer/daily.ts): same facts → same copy
    taraIdx: janmaNak != null && t.planets.Moon.nakshatra ? (((NAKSHATRAS.indexOf(t.planets.Moon.nakshatra) - janmaNak + 27) % 27) % 9) : null,
    avBucket: moonBav?.length === 12 ? (moonBav[t.planets.Moon.sign_index] >= 5 ? "s" : moonBav[t.planets.Moon.sign_index] <= 2 ? "w" : "p") : null,
    // Rahu and Ketu always move backwards, so they are not news. Names go out as grahas (QA L3).
    retro: Object.entries(t.planets).filter(([k, v]) => v.retrograde && k !== "Rahu" && k !== "Ketu").map(([k]) => indianText(k)),
  };
}
export type Forecast = ReturnType<typeof forecast>;
