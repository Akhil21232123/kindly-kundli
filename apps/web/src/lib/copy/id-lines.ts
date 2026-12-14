/**
 * Cosmic ID (Rashi Patra) copy bank: Hinglish, Roman script, truck-tailboard couplets (setup → turn).
 * Every line is keyed to a COMPUTED fact (Moon nakshatra lord, yoni, gana, running mahadasha). Picks are seeded by
 * the ID so two friends with the same nakshatra don't get the same line. Each couplet lands on one real strength.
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
/** One-line read of the yoni (the koota animal). Kind, specific, no body jokes. */
export const YONI_LINE: Record<string, string> = {
  Horse: "Seedha bhaagta hai. Rukna sirf traffic signal pe.",
  Elephant: "Dheere chalta hai, par yaad sab rakhta hai.",
  Sheep: "Group ke saath chalta hai, apni raay bhi rakhta hai.",
  Serpent: "Kam bolta hai, sab notice karta hai.",
  Dog: "Ek baar dost bana liya, toh lifetime subscription.",
  Cat: "Pyaar karta hai, apni terms pe.",
  Rat: "Har problem ka jugaad, har jugaad ka backup.",
  Cow: "Sabka khayal pehle, apna khayal 'baad mein'.",
  Buffalo: "Ek baar decide kiya, toh decide ho gaya.",
  Tiger: "Entry pe hi room ka mood badal deta hai.",
  Deer: "Har cheez feel karta hai, double speed pe.",
  Monkey: "Ek jagah nahi tikta. Mazaa wahi le aata hai.",
  Mongoose: "Drama aaye toh seedha muqabla.",
  Lion: "Pride bhi, protection bhi. Apno ke liye full sher.",
};
export const GANA_HI: Record<string, { name: string; gloss: string }> = {
  Deva: { name: "Deva", gloss: "soft-hearted, rule-follower" },
  Manushya: { name: "Manushya", gloss: "practical, balanced, thoda dramatic" },
  Rakshasa: { name: "Rakshasa", gloss: "intense, fearless, protective" },
};

export const NAK_DEVA = ["अश्विनी", "भरणी", "कृत्तिका", "रोहिणी", "मृगशिरा", "आर्द्रा", "पुनर्वसु", "पुष्य", "आश्लेषा", "मघा",
  "पूर्व फाल्गुनी", "उत्तर फाल्गुनी", "हस्त", "चित्रा", "स्वाति", "विशाखा", "अनुराधा", "ज्येष्ठा", "मूल", "पूर्वाषाढ़ा",
  "उत्तराषाढ़ा", "श्रवण", "धनिष्ठा", "शतभिषा", "पूर्व भाद्रपद", "उत्तर भाद्रपद", "रेवती"];
export const RASHI_DEVA = ["मेष", "वृषभ", "मिथुन", "कर्क", "सिंह", "कन्या", "तुला", "वृश्चिक", "धनु", "मकर", "कुंभ", "मीन"];
export const GRAHA_DEVA: Record<string, string> = { Sun: "सूर्य", Moon: "चंद्र", Mars: "मंगल", Mercury: "बुध", Jupiter: "गुरु", Venus: "शुक्र", Saturn: "शनि", Rahu: "राहु", Ketu: "केतु" };

/** The 27 nakshatra titles shown under the nickname ("born under Uttara Phalguni" → "The Plan Banaane Waala"). */
export const NAK_TITLE = [
  "The First Responder", "The Full-Send", "The Sharp Tongue", "The Main Character", "The Forever Searcher",
  "The Storm-Then-Sunshine", "The Comeback Kid", "The Group Ki Mummy", "The Mind Reader", "The Throne Warmer",
  "The Vibe Curator", "The Plan Banaane Waala", "The Jugaad Engineer", "The Aesthetic Architect", "The Free Bird",
  "The Goal Chaser", "The Loyal Till End", "The Elder Sibling Energy", "The Root Cause Finder", "The Undefeated",
  "The Final Boss", "The Good Listener", "The Rhythm Keeper", "The Secret Healer", "The Two-Sided Coin",
  "The Deep Water", "The Soft Landing",
];

/** Couplets by Moon nakshatra lord: [setup, turn]. ≥4 each; with yoni/gana/era lines the combinations exceed 20/slot. */
export const LORD_COUPLETS: Record<string, [string, string][]> = {
  Ketu: [
    ["Group chat mein seen karke gaayab,", "par crisis mein sabse pehle haazir."],
    ["Sab kuch chhod dene ka mood daily,", "phir bhi kaam sabse saaf tumhara."],
    ["Duniya ko lagta hai tum lost ho,", "asal mein tum bas aage dekh rahe ho."],
    ["Attachment se allergy hai, bolte ho,", "par dost ka birthday kabhi miss nahi."],
    ["Bina bataye plan cancel, bina bataye wapas,", "aur aate hi sabka mood theek."],
  ],
  Venus: [
    ["Chai bhi aesthetic chahiye, playlist bhi,", "par dil sabse zyada saaf tumhara."],
    ["Har sunset pe photo, har photo pe caption,", "par yaadein sambhaalna tumhe hi aata hai."],
    ["Pyaar mein full filmi, budget mein full Excel,", "dono mein dil se kaam."],
    ["Room ki lighting pe 20 minute,", "dost ki problem pe poori raat."],
    ["Shopping cart mein 40 items,", "par gift hamesha perfect."],
  ],
  Sun: [
    ["Entry aise jaise background music shuru ho,", "aur kaam bhi utna hi dhamakedaar."],
    ["Thodi taareef chahiye, roz,", "badle mein poori team ko roshni."],
    ["Leader banne ka mann har group project mein,", "aur sach mein, tumhi kar lete ho."],
    ["Ego ko lagta hai sab dekh rahe hain,", "dil ko pata hai sab tumhare saath hain."],
  ],
  Moon: [
    ["Room mein ghusne se pehle mood padh lete ho,", "WiFi waali mood ring ho tum."],
    ["Har feeling ka double-tap, har yaad ka backup,", "par dost ke aansu tum hi pochte ho."],
    ["Mood din mein teen baar badalta hai,", "par loyalty ek baar bhi nahi."],
    ["Overthinking pe PhD, raat 2 baje tak,", "subah sabse samajhdaar salah bhi tumhari."],
    ["Ghar ka khaana miss karte ho har hafte,", "kyunki ghar banaana tumhe aata hai."],
  ],
  Mars: [
    ["Reply fast, opinion usse bhi fast,", "par jo bola woh kar ke dikhaya."],
    ["Vending machine se bhi ladh jaate ho,", "aur dost ke liye usse zyada."],
    ["Patience ka charger hamesha 5% pe,", "par mehnat ka battery full."],
    ["Bahas mein haar maanna syllabus mein nahi,", "par sorry bolna seekh liya hai."],
  ],
  Rahu: [
    ["47 tabs khule, sab important,", "aur ek din sab ka jawab tumhare paas."],
    ["Obsession ka season har mahine naya,", "par jo pakda, use master kar liya."],
    ["Normal raasta boring lagta hai,", "isliye shortcut bhi tumne hi banaya."],
    ["Raat 3 baje naya business idea,", "subah 9 baje uska pitch deck ready."],
    ["Duniya kehti hai 'itna kyun?',", "tum kehte ho 'kyun nahi?' aur ho jaata hai."],
  ],
  Jupiter: [
    ["Friend group ke unpaid life coach,", "salah ke saath snacks bhi free."],
    ["Har baat pe gyaan, har gyaan pe example,", "aur aksar, sahi bhi nikalta hai."],
    ["Sabko lagta hai tum sab jaante ho,", "tum bas sunna jaante ho."],
    ["Optimism itna ki forecast bhi sharmaaye,", "aur usi se sabka mood bach jaata hai."],
  ],
  Saturn: [
    ["Tumhara 5-saal ka plan, uska bhi 5-saal ka plan,", "aur dono time pe complete."],
    ["Dheere chalte ho, par rukte nahi,", "isliye finish line pe tum hi milte ho."],
    ["Fun bhi schedule karke karte ho,", "par jo karte ho, poora karte ho."],
    ["Mehnat ka receipt sambhaal ke rakhte ho,", "aur waqt aane pe sab clear."],
  ],
  Mercury: [
    ["Bolte fast, type usse bhi fast,", "har crisis ke liye ek meme ready."],
    ["Ek saath teen conversation, chaaron mein sahi,", "dimaag ka multitasking mode on."],
    ["Har group mein translator tum,", "jo sab ko ek page pe le aaye."],
    ["Argument jeetne ke liye research bhi,", "aur haar ke bhi pyaar se 'okay fine'."],
  ],
};

/** Running mahadasha = the "era". [name, one line]. */
export const ERA: Record<string, [string, string]> = {
  Ketu: ["Ketu era", "Purana chhodne ka season. Halka mehsoos hoga."],
  Venus: ["Shukra era", "Sundar cheezon ka season. Taste upgrade hoga."],
  Sun: ["Surya era", "Dikhne ka season. Spotlight tumhari taraf."],
  Moon: ["Chandra era", "Dil ka season. Apnon ke paas rehna."],
  Mars: ["Mangal era", "Action ka season. Shuru karo, sochna baad mein."],
  Rahu: ["Rahu era", "Bade sapno ka season. Focus hi superpower."],
  Jupiter: ["Guru era", "Seekhne ka season. Sahi log milte hain."],
  Saturn: ["Shani era", "Mehnat ka season. Jo banaoge, tikega."],
  Mercury: ["Budh era", "Dimaag ka season. Baat karo, deal karo."],
};

/** Deterministic pick from a list, seeded by an ID and a salt. */
export function seeded<T>(list: T[], id: string, salt = ""): T {
  let h = 2166136261;
  for (const ch of id + "|" + salt) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return list[(h >>> 0) % list.length];
}

/** Words that must never appear in a roast line (checked in tests and on AI output). */
export const BANNED = /\b(caste|jaat|jaati|brahmin|dalit|religion|hindu|muslim|christian|sikh|fat|mota|moti|kaala|kaali|gora|ugly|skinny|dark-skinned|pregnan|divorce|cancer|disease|bimaari|paisa milega|rich|amir ban|shaadi hogi|shaadi pakki)\b/i;

/** The bank couplet for an ID (deterministic): keyed to the Moon nakshatra's Vimshottari lord. */
export function coupletFor(id: string, nakshatraIndex: number): [string, string] {
  return seeded(LORD_COUPLETS[lordOfNak(nakshatraIndex)], id, "couplet");
}
