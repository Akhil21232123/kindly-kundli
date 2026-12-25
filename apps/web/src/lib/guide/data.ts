/**
 * Reference data for the public guide pages (/nakshatra/[slug], /rashi/[slug]): fixed classical attributions only,
 * the same tables the engine uses (services/astro/app/deep.py NAK_LORE + GANA, match.py YONI_BY_NAK, chart2 lords).
 * No predictions, no outcome claims, no caste labels (CLAUDE.md 6–7).
 */
import { NAK_DEVA, NAK_TITLE, RASHI_DEVA } from "@/lib/copy/id-lines";

export const NAKS = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha", "Magha",
  "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula", "Purva Ashadha",
  "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"];
const LORE: [string, string, string][] = [
  ["the Ashwini Kumaras", "a horse's head", "quick healing and fast starts"], ["Yama", "a vessel", "carrying things through to the end"],
  ["Agni", "a razor's flame", "cutting through and purifying"], ["Brahma", "an ox-cart", "growth and creation"],
  ["Soma", "a deer's head", "seeking and curiosity"], ["Rudra", "a teardrop", "effort through storms"],
  ["Aditi", "a quiver of arrows", "returning and renewal"], ["Brihaspati", "a cow's udder", "nourishing others"],
  ["the Nagas", "a coiled serpent", "grip and focus"], ["the Pitrs (ancestors)", "a royal throne", "legacy and leadership"],
  ["Bhaga", "the front legs of a bed", "pleasure and rest"], ["Aryaman", "the back legs of a bed", "loyal partnerships and promises"],
  ["Savitr", "an open hand", "skill with the hands"], ["Vishwakarma", "a bright jewel", "design and making things beautiful"],
  ["Vayu", "a young shoot in the wind", "independence and flexibility"], ["Indra-Agni", "a triumphal arch", "single-minded goals"],
  ["Mitra", "a lotus", "friendship and devotion"], ["Indra", "a round amulet", "seniority and protecting others"],
  ["Nirriti", "a bunch of roots", "getting to the root of things"], ["Apas (the waters)", "a winnowing fan", "conviction"],
  ["the Vishvadevas", "an elephant's tusk", "victory that lasts"], ["Vishnu", "an ear", "listening and learning"],
  ["the eight Vasus", "a drum", "rhythm, music and abundance"], ["Varuna", "an empty circle", "healing and privacy"],
  ["Aja Ekapada", "a sword", "intensity and transformation"], ["Ahir Budhnya", "the back legs of a cot", "depth and calm"],
  ["Pushan", "a fish", "safe journeys and nurturing"],
];
const GANA = ["Deva", "Manushya", "Rakshasa", "Manushya", "Deva", "Manushya", "Deva", "Deva", "Rakshasa", "Rakshasa",
  "Manushya", "Manushya", "Deva", "Rakshasa", "Deva", "Rakshasa", "Deva", "Rakshasa", "Rakshasa", "Manushya",
  "Manushya", "Deva", "Rakshasa", "Rakshasa", "Manushya", "Manushya", "Deva"];
const GANA_GLOSS: Record<string, string> = { Deva: "gentle, idealistic", Manushya: "practical, balanced", Rakshasa: "intense, fearless (not evil)" };
const YONI = ["Horse", "Elephant", "Sheep", "Serpent", "Dog", "Cat", "Rat", "Cow", "Buffalo", "Tiger", "Deer", "Monkey", "Mongoose", "Lion"];
const YONI_BY_NAK = [0, 1, 2, 3, 3, 4, 5, 2, 5, 6, 6, 7, 8, 9, 8, 9, 10, 10, 4, 11, 12, 11, 13, 0, 13, 7, 1];
/** Nadi (used in Guna Milan): Adi, Madhya, Antya in the classical zig-zag order. */
const NADI = ["Adi", "Madhya", "Antya", "Antya", "Madhya", "Adi", "Adi", "Madhya", "Antya", "Antya", "Madhya", "Adi", "Adi", "Madhya",
  "Antya", "Antya", "Madhya", "Adi", "Adi", "Madhya", "Antya", "Antya", "Madhya", "Adi", "Adi", "Madhya", "Antya"];
const LORD9 = ["Ketu", "Shukra", "Surya", "Chandra", "Mangal", "Rahu", "Guru", "Shani", "Budh"];

export const RASHIS = ["Mesha", "Vrishabha", "Mithuna", "Karka", "Simha", "Kanya", "Tula", "Vrishchika", "Dhanu", "Makara", "Kumbha", "Meena"];
const RASHI_EN = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const RASHI_LORD = ["Mangal", "Shukra", "Budh", "Chandra", "Surya", "Budh", "Shukra", "Mangal", "Guru", "Shani", "Shani", "Guru"];
const ELEMENT = ["fire", "earth", "air", "water"];
const MODALITY = ["movable (chara)", "fixed (sthira)", "dual (dwiswabhava)"];
const RASHI_SYMBOL = ["a ram", "a bull", "a pair (man and woman)", "a crab", "a lion", "a maiden", "a pair of scales", "a scorpion", "an archer", "a sea-goat (makara)", "a water bearer", "two fish"];

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, "-").replace(/(^-|-$)/g, "");
const deg = (d: number) => { const r = Math.floor(d / 30), x = d - r * 30, m = Math.round((x % 1) * 60); return `${Math.floor(x)}°${String(m === 60 ? 0 : m).padStart(2, "0")}′ ${RASHIS[r]}`; };

export type Nak = {
  i: number; name: string; slug: string; deva: string; title: string; deity: string; symbol: string; theme: string;
  lord: string; gana: string; ganaGloss: string; yoni: string; nadi: string; from: string; to: string; rashis: string[];
  padas: { n: number; rashi: string; navamsa: string }[];
};
export const NAKSHATRAS: Nak[] = NAKS.map((name, i) => {
  const a = i * (360 / 27), b = (i + 1) * (360 / 27);
  const rashis = [...new Set([Math.floor(a / 30), Math.floor((b - 1e-9) / 30)])].map((r) => RASHIS[r]);
  const padas = [0, 1, 2, 3].map((p) => {
    const start = a + p * (360 / 108);
    return { n: p + 1, rashi: RASHIS[Math.floor(start / 30)], navamsa: RASHIS[(i * 4 + p) % 12] };
  });
  return {
    i, name, slug: slug(name), deva: NAK_DEVA[i], title: NAK_TITLE[i], deity: LORE[i][0], symbol: LORE[i][1], theme: LORE[i][2],
    lord: LORD9[i % 9], gana: GANA[i], ganaGloss: GANA_GLOSS[GANA[i]], yoni: YONI[YONI_BY_NAK[i]], nadi: NADI[i],
    from: deg(a), to: deg(b), rashis, padas,
  };
});

export type Rashi = { i: number; name: string; slug: string; deva: string; en: string; lord: string; element: string; modality: string; symbol: string; naks: string[] };
export const RASHI_LIST: Rashi[] = RASHIS.map((name, i) => ({
  i, name, slug: slug(name), deva: RASHI_DEVA[i], en: RASHI_EN[i], lord: RASHI_LORD[i], element: ELEMENT[i % 4], modality: MODALITY[i % 3],
  symbol: RASHI_SYMBOL[i], naks: NAKSHATRAS.filter((n) => n.rashis.includes(name)).map((n) => n.name),
}));
