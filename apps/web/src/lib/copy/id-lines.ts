/**
 * Cosmic ID (Rashi Patra) names and labels: Devanagari accents, Sanskrit names of the yoni and gana, nakshatra titles.
 * Everything here is a fixed mapping from a COMPUTED fact (nakshatra, yoni, gana, running mahadasha); the reading
 * itself is written by the AI from the chart (writer/id.ts) or shown as labelled facts (writer/id-facts.ts).
 * Banned: caste, religion, body, appearance, slurs; health / money / marriage outcome claims (CLAUDE.md 6–7).
 */

export const GRAHA_HI: Record<string, string> = {
  Sun: "Surya", Moon: "Chandra", Mars: "Mangal", Mercury: "Budh", Jupiter: "Guru", Venus: "Shukra", Saturn: "Shani", Rahu: "Rahu", Ketu: "Ketu",
};
/** Vimshottari lord of each of the 27 nakshatras. */
export const NAK_LORD = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"];
export const lordOfNak = (i: number) => NAK_LORD[i % 9];

export const YONI_HI: Record<string, string> = {
  Horse: "Ashva", Elephant: "Gaja", Sheep: "Mesha", Serpent: "Sarpa", Dog: "Shvaan", Cat: "Maarjaar", Rat: "Mooshak",
  Cow: "Gau", Buffalo: "Mahisha", Tiger: "Vyaaghra", Deer: "Mriga", Monkey: "Vaanar", Mongoose: "Nakul", Lion: "Simha",
};
export const GANA_HI: Record<string, { name: string; gloss: string }> = {
  Deva: { name: "Deva", gloss: "gentle, idealistic" },
  Manushya: { name: "Manushya", gloss: "practical, balanced" },
  Rakshasa: { name: "Rakshasa", gloss: "intense, fearless (not evil)" },
};

export const NAK_DEVA = ["अश्विनी", "भरणी", "कृत्तिका", "रोहिणी", "मृगशिरा", "आर्द्रा", "पुनर्वसु", "पुष्य", "आश्लेषा", "मघा",
  "पूर्व फाल्गुनी", "उत्तर फाल्गुनी", "हस्त", "चित्रा", "स्वाति", "विशाखा", "अनुराधा", "ज्येष्ठा", "मूल", "पूर्वाषाढ़ा",
  "उत्तराषाढ़ा", "श्रवण", "धनिष्ठा", "शतभिषा", "पूर्व भाद्रपद", "उत्तर भाद्रपद", "रेवती"];
export const RASHI_DEVA = ["मेष", "वृषभ", "मिथुन", "कर्क", "सिंह", "कन्या", "तुला", "वृश्चिक", "धनु", "मकर", "कुंभ", "मीन"];
export const GRAHA_DEVA: Record<string, string> = { Sun: "सूर्य", Moon: "चंद्र", Mars: "मंगल", Mercury: "बुध", Jupiter: "गुरु", Venus: "शुक्र", Saturn: "शनि", Rahu: "राहु", Ketu: "केतु" };

/** The 27 nakshatra titles shown under the nickname, one fixed title per nakshatra from its classical symbol or theme. */
export const NAK_TITLE = [
  "The First Responder", "The Full-Send", "The Sharp Tongue", "The Main Character", "The Forever Searcher",
  "The Storm-Then-Sunshine", "The Comeback Kid", "The Group Parent", "The Mind Reader", "The Throne Warmer",
  "The Vibe Curator", "The Promise Keeper", "The Quick Fixer", "The Aesthetic Architect", "The Free Bird",
  "The Goal Chaser", "The Ride-or-Die", "The Elder Sibling Energy", "The Root Cause Finder", "The Undefeated",
  "The Final Boss", "The Good Listener", "The Rhythm Keeper", "The Secret Healer", "The Two-Sided Coin",
  "The Deep Water", "The Soft Landing",
];

/** Running mahadasha = the "era": its name only (the reading itself is written from the chart). */
export const ERA: Record<string, string> = {
  Ketu: "Ketu era", Venus: "Shukra era", Sun: "Surya era", Moon: "Chandra era", Mars: "Mangal era",
  Rahu: "Rahu era", Jupiter: "Guru era", Saturn: "Shani era", Mercury: "Budh era",
};

/** Words that must never appear in a roast line (checked in tests and on AI output). */
export const BANNED = /\b(caste|jaat|jaati|brahmin|dalit|religion|hindu|muslim|christian|sikh|fat|mota|moti|kaala|kaali|gora|ugly|skinny|dark-skinned|pregnan|divorce|cancer|disease|bimaari|paisa milega|rich|amir ban|shaadi hogi|shaadi pakki)\b/i;
