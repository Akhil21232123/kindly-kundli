/**
 * Kundli Milan Rasid (free pair receipt) copy bank. Hinglish, Roman script, truck-tailboard couplets (setup → turn).
 * Every line is filled from COMPUTED facts only: each person's Moon yoni (animal), gana (temperament) and Moon rashi.
 * No koota marks, no score, no digits: this is the free view (CLAUDE.md rule 2). Picks are seeded by the check id.
 * Banned: caste, religion, body, appearance, slurs; health / money / marriage outcome claims (CLAUDE.md 6–7).
 */
import { rng } from "../copy";
import type { Relationship } from "../writer/fallback";

export type Couplet = [string, string];
type Vars = Record<string, string>;
const fill = (t: string, v: Vars) => t.replace(/\{(\w+)\}/g, (_m, k: string) => v[k] ?? "");
export const pickSeeded = <T,>(seed: string, arr: readonly T[]): T => arr[Math.floor(rng(seed)() * arr.length)];

/** Yoni animal → Sanskrit name (display: "Horse · Ashva"). */
export const YONI_SANSKRIT: Record<string, string> = {
  Horse: "Ashva", Elephant: "Gaja", Sheep: "Mesha", Serpent: "Sarpa", Dog: "Shvaan", Cat: "Maarjaar", Rat: "Mooshak",
  Cow: "Gau", Buffalo: "Mahisha", Tiger: "Vyaaghra", Deer: "Mriga", Monkey: "Vaanar", Mongoose: "Nakul", Lion: "Simha",
};
/** One-word vibe of each yoni animal (kind, specific, no body jokes). */
export const YONI_VIBE: Record<string, string> = {
  Horse: "full speed", Elephant: "never forgets", Sheep: "group-first", Serpent: "quiet observer", Dog: "loyal for life",
  Cat: "pyaar apni terms pe", Rat: "jugaad expert", Cow: "sabka khayal", Buffalo: "ek baar decide, toh decide",
  Tiger: "entry pe mood change", Deer: "double-speed feelings", Monkey: "ek jagah nahi tikta", Mongoose: "drama se seedha muqabla",
  Lion: "apno ke liye full sher",
};
/** Gana = temperament. Jargon translated inline. */
export const GANA_GLOSS: Record<string, string> = {
  Deva: "soft-hearted", Manushya: "practical", Rakshasa: "fierce, not evil",
};

// ---------------------------------------------------------------- yoni (animal × animal)
const YONI_MIXED: Couplet[] = [
  ["{A} ({va}) meets {B} ({vb}).", "Nature ne yeh combo socha tha. Aapne nahi."],
  ["Ek {A}, ek {B}.", "Zoo mein alag enclosure, group chat mein same."],
  ["{A} ka plan, {B} ka mood.", "Dono sahi hain. Bas ek saath nahi."],
  ["{A} bole 'chalo', {B} bole 'ruko'.", "Beech mein Maggi thandi ho gayi."],
  ["{A} energy: {va}.", "{B} energy: {vb}. Popcorn ready rakho."],
  ["{A} aur {B} ek frame mein.", "National Geographic bhi notes le raha hai."],
  ["{A} ne kaha 'trust me'.", "{B} ne screenshot le liya."],
  ["Jungle ka rule simple hai:", "{A} aur {B} ek hi raste pe kam milte hain. Aap mil gaye."],
  ["{A} ki speed, {B} ka style.", "Combo hai ya collab, abhi decide nahi hua."],
  ["{A} ({va}),", "{B} ({vb}). Dono ko lagta hai doosra ajeeb hai."],
  ["Ek {A} ka dil, ek {B} ka dimaag.", "Kaun kiska hai, yeh baad mein dekhenge."],
  ["{A} sunrise wala, {B} midnight wala.", "Overlap: chai ka time."],
  ["{A} aur {B}: jungle ka unlikely duo.", "Spin-off series confirmed."],
  ["{A} ne road trip plan kiya.", "{B} ne playlist bana li. Destination? Pata nahi."],
  ["{A} seedha bolta hai.", "{B} seedha sunta nahi. Classic."],
  ["Animal kingdom ka group project:", "{A} aur {B}. Credit kaun lega?"],
  ["{A} ka 'kal karte hain',", "{B} ka 'abhi karte hain'. Aaj kuch nahi hua."],
  ["{A} ke paas instinct, {B} ke paas backup plan.", "Saath mein? Surprisingly sorted."],
  ["{A} aur {B} ek hi sofa pe.", "Remote ke liye cold war shuru."],
  ["Ek {A}. Ek {B}.", "Dono apne-apne tareeke se right. Yahi toh problem hai."],
  ["{A} ({va}) ki entry,", "{B} ({vb}) ka reaction. Reel ban sakti hai."],
  ["Jungle ne do files bheji:", "{A} aur {B}. Kundli ne dono khol di."],
];
const YONI_SAME: Couplet[] = [
  ["{A} meets {A}.", "Mirror mein dekh ke bhi itna match nahi hota."],
  ["Do {A}, ek hi jungle.", "Territory ka discussion abhi baaki hai."],
  ["Same animal, same instinct ({va}).", "Ab bas same plan bhi chahiye."],
  ["{A} × {A}.", "Ek doosre ki chaal pehle se pata. Spoilers everywhere."],
  ["Do {A} ek saath:", "jungle mein bhi log bolenge 'twinning'."],
  ["Same yoni, same vibe:", "{va}, double dose mein."],
];

// ---------------------------------------------------------------- gana (temperament × temperament)
const GANA_MIXED: Couplet[] = [
  ["{a} {GA} ({ga}), {b} {GB} ({gb}).", "Gana = temperament. Aur yeh dono alag channel pe hain."],
  ["{GA} wala dil, {GB} wala dimaag.", "Ek sorry bolta hai, doosra sorry ka reason maangta hai."],
  ["{a}: {GA}. {b}: {GB}.", "Ek ka 'chill', doosre ka 'chill kaise?'."],
  ["Temperament check:", "{a} {ga}, {b} {gb}. Mood board pe dono ke stickers."],
  ["{GA} aur {GB} ek room mein.", "AC ka temperature bhi negotiate hoga."],
  ["{a} ka gana {GA},", "{b} ka {GB}. Fight bhi hogi toh style mein."],
  ["Ek {ga}, ek {gb}.", "Balance hai ya tug of war, maths se poochho."],
  ["{GA} bole 'let it go',", "{GB} bole 'kaise jaane doon?'."],
  ["{a} ka temperament: {GA} ({ga}).", "{b} ka: {GB} ({gb}). Sitcom ka setup ready."],
  ["Gana = temperament.", "{GA} × {GB}: same playlist, alag volume."],
  ["{GA} ki patience,", "{GB} ki speed. Beech mein aap dono ka WiFi."],
  ["{a} reply sochke deta hai ({GA}).", "{b} reply pehle, soch baad mein ({GB})."],
  ["{GA} × {GB}:", "ek planner, ek plot twist."],
  ["Temperament mismatch?", "Nahi, temperament collab. {GA} meets {GB}."],
  ["{a} {ga}, {b} {gb}.", "Dono milke ek poora mausam ban jaate ho."],
  ["{GA} aur {GB} ka argument:", "shuru ek baat pe, khatam kisi aur baat pe."],
  ["Ek gana bole 'sab theek hai',", "doosra bole 'theek se batao'. {GA}, {GB}."],
  ["{GA} ka calm,", "{GB} ka storm. Weather app confused hai."],
  ["{a} ka {GA} mode,", "{b} ka {GB} mode. Remote dono ke paas."],
  ["Classical gana list mein", "{GA} aur {GB} alag rows mein. Group photo mein ek saath."],
];
const GANA_SAME: Couplet[] = [
  ["Dono {GA} ({ga}).", "Gana = temperament. Same wavelength, same tantrums."],
  ["{GA} × {GA}.", "Ek doosre ka mood bina bataye samajh aata hai. Scary."],
  ["Same gana, same speed.", "Fight bhi synchronised hogi."],
  ["Dono {ga}.", "Ek doosre ko 'relax' bolne ka haq dono ke paas."],
  ["{GA} plus {GA}:", "temperament ka twin pack."],
  ["Gana match: dono {GA}.", "Ab bas ek doosre ki baat poori sunna seekho."],
];

// ---------------------------------------------------------------- moon (rashi × rashi)
const MOON: Couplet[] = [
  ["{a} ka Chandra {ra} mein, {b} ka {rb} mein.", "Mood ka weather report alag-alag city ka hai."],
  ["Chandra = mann.", "{a}: {ra}. {b}: {rb}. Overthinking dono taraf, alag font mein."],
  ["{ra} wala mann, {rb} wala mann.", "Ek ko space chahiye, doosre ko proof."],
  ["{a} ka Moon {ra},", "{b} ka {rb}. Feelings ka GPS recalculating."],
  ["Moon sign = emotional settings.", "{ra} aur {rb}: default alag, update possible."],
  ["{a} ({ra}) mood share karta hai,", "{b} ({rb}) mood decode karta hai."],
  ["Chandra {ra} mein bole 'baat karo',", "Chandra {rb} mein bole 'kal karte hain'."],
  ["{ra} × {rb}:", "ek hi movie, alag scene pe rona."],
  ["Mann ka match", "{ra} aur {rb} ke beech. Subtitles on rakho."],
  ["{a} ka Chandra {ra} mein baitha hai,", "{b} ka {rb} mein. Dono apni seat chhodne wale nahi."],
  ["Chandra raashi check:", "{ra} meets {rb}. Pehli date pe hi deep talk."],
  ["{ra} ka sukoon,", "{rb} ki bechaini. Saath mein ek poora mood board."],
  ["Mann {ra} mein, mann {rb} mein.", "Ek ko hug chahiye, doosre ko solution."],
  ["{a}: Chandra {ra}.", "{b}: Chandra {rb}. Raat ke 2 baje wali baatein yahin se aati hain."],
  ["Moon ki setting {ra} aur {rb}.", "Feelings ka Bluetooth pair ho raha hai."],
  ["{ra} wale ko sab yaad,", "{rb} wale ko sab maaf. Ya ulta."],
  ["Chandra bola: {a} {ra},", "{b} {rb}. Baaki kahani marksheet mein."],
  ["{ra} aur {rb} ka mann", "ek hi gaana, alag remix."],
  ["Do Chandra, do raashi:", "{ra} aur {rb}. Mood swings ka shared calendar."],
  ["{a} ka mann {ra},", "{b} ka {rb}. Ek bolta hai, doosra feel karta hai."],
];
const MOON_SAME: Couplet[] = [
  ["Dono ka Chandra {ra} mein.", "Same mann, same overthinking, same playlist."],
  ["Chandra raashi same: {ra}.", "Ek doosre ka mood forward karne ki zaroorat nahi."],
  ["{ra} × {ra}.", "Feelings ka photocopy. Ink double."],
];

// ---------------------------------------------------------------- pair type name
const TYPE_ADJ: Record<"calm" | "mixed" | "fiery", string[]> = {
  calm: ["Slow-Burn", "Chai-Break", "Soft-Launch", "Long-Walk", "Low-Drama", "Sunday-Morning", "Window-Seat", "Lo-Fi"],
  mixed: ["Plot-Twist", "Group-Project", "Voice-Note", "Last-Minute", "Two-Speed", "Remix", "Overthinking", "Jugaad"],
  fiery: ["Full-Volume", "Thunderstorm", "Main-Character", "Spicy-Maggi", "Caps-Lock", "Firecracker", "No-Chill", "Headline"],
};
const TYPE_NOUN: Record<Relationship, string[]> = {
  partner: ["Duo", "Pair", "Couple", "Combo", "Team"],
  crush: ["Situationship", "Almost-Duo", "Maybe-Pair", "Crush File", "Soft-Launch Pair"],
  ex: ["Former Duo", "Archived Pair", "Plot Recap", "Throwback", "Closed File"],
  bestie: ["Besties", "Partners-in-Crime", "Duo", "Gang of Two", "Squad Core"],
  cofounder: ["Cofounders", "Startup Duo", "Pitch Pair", "Founder Combo", "Boardroom Duo"],
  roommate: ["Flatmates", "Roomies", "Fridge-Sharing Duo", "Rent Pair", "Hostel Duo"],
};

export type ReceiptFacts = {
  id: string; relationship: Relationship;
  a: { label: string; yoni?: string; gana?: string; rashi: string };
  b: { label: string; yoni?: string; gana?: string; rashi: string };
};

const temperature = (ga?: string, gb?: string): "calm" | "mixed" | "fiery" => {
  const r = [ga, gb].filter((g) => g === "Rakshasa").length;
  if (r === 2 || (r === 1 && (ga === "Deva" || gb === "Deva"))) return "fiery";
  if (ga && ga === gb) return "calm";
  return "mixed";
};

/** "The Slow-Burn Situationship". From gana temperature (computed) + relationship. */
export function pairTypeName(f: ReceiptFacts): string {
  const adj = pickSeeded(f.id + ":type.adj", TYPE_ADJ[temperature(f.a.gana, f.b.gana)]);
  const noun = pickSeeded(f.id + ":type.noun", TYPE_NOUN[f.relationship] ?? TYPE_NOUN.partner);
  return `The ${adj} ${noun}`;
}

/** 2–3 receipt couplets from computed facts: yoni × yoni, gana × gana, Moon rashi × rashi. No digits ever. */
export function receiptLines(f: ReceiptFacts): { key: "yoni" | "gana" | "moon"; text: Couplet }[] {
  const out: { key: "yoni" | "gana" | "moon"; text: Couplet }[] = [];
  const v: Vars = {
    a: f.a.label, b: f.b.label, ra: f.a.rashi, rb: f.b.rashi,
    A: f.a.yoni ?? "", B: f.b.yoni ?? "", va: YONI_VIBE[f.a.yoni ?? ""] ?? "", vb: YONI_VIBE[f.b.yoni ?? ""] ?? "",
    GA: f.a.gana ?? "", GB: f.b.gana ?? "", ga: GANA_GLOSS[f.a.gana ?? ""] ?? "", gb: GANA_GLOSS[f.b.gana ?? ""] ?? "",
  };
  const take = (key: "yoni" | "gana" | "moon", bank: Couplet[]) => {
    const c = pickSeeded(`${f.id}:${key}`, bank);
    out.push({ key, text: [fill(c[0], v), fill(c[1], v)] });
  };
  if (f.a.yoni && f.b.yoni) take("yoni", f.a.yoni === f.b.yoni ? YONI_SAME : YONI_MIXED);
  if (f.a.gana && f.b.gana) take("gana", f.a.gana === f.b.gana ? GANA_SAME : GANA_MIXED);
  take("moon", f.a.rashi === f.b.rashi ? MOON_SAME : MOON);
  return out;
}

/** For tests: every slot's bank (variant counts and banned-word checks). */
export const RECEIPT_BANKS = { YONI_MIXED, YONI_SAME, GANA_MIXED, GANA_SAME, MOON, MOON_SAME, TYPE_ADJ, TYPE_NOUN };
