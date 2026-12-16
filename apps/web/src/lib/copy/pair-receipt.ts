/**
 * Kundli Milan Rasid (free pair receipt) wording. English; Sanskrit only for the Jyotish names (yoni, gana, rashi).
 * Everything here is a fixed mapping from COMPUTED facts (each person's Chandra yoni, gana and rashi) plus the
 * relationship the user picked: no banks, no random or seeded picks. No koota marks, no score, no digits (rule 2).
 */
import type { Relationship } from "../writer/fallback";

/** Yoni animal → Sanskrit name (display: "Horse · Ashva"). */
export const YONI_SANSKRIT: Record<string, string> = {
  Horse: "Ashva", Elephant: "Gaja", Sheep: "Mesha", Serpent: "Sarpa", Dog: "Shvaan", Cat: "Maarjaar", Rat: "Mooshak",
  Cow: "Gau", Buffalo: "Mahisha", Tiger: "Vyaaghra", Deer: "Mriga", Monkey: "Vaanar", Mongoose: "Nakul", Lion: "Simha",
};
/** Gana = temperament (from the Chandra nakshatra). Classical meaning in plain words. */
export const GANA_GLOSS: Record<string, string> = {
  Deva: "gentle, idealistic", Manushya: "practical, balanced", Rakshasa: "intense, fearless (not evil)",
};

export type ReceiptFacts = {
  relationship: Relationship;
  a: { gana?: string; rashi: string };
  b: { gana?: string; rashi: string };
};

/**
 * Pair type rule (documented, deterministic): "The <temperament word> <relationship word>".
 *  - Temperament word = the two people's ganas, order ignored (the gana pair is already printed on the receipt, so the
 *    name reveals no koota mark): Deva+Deva Soft-Hearted, Manushya+Manushya Practical, Rakshasa+Rakshasa Full-Volume,
 *    Deva+Manushya Slow-Burn, Manushya+Rakshasa Plot-Twist, Deva+Rakshasa Thunder-and-Rain.
 *  - Without a gana (charts stored before the engine returned it): the tattva of the two Chandra rashis instead,
 *    same tattva Same-Wavelength, Agni+Vayu or Prithvi+Jala Easy-Flow, any other pair Opposite-Pull.
 *  - Relationship word = the relationship the user picked.
 */
const GANA_PAIR: Record<string, string> = {
  "Deva+Deva": "Soft-Hearted", "Manushya+Manushya": "Practical", "Rakshasa+Rakshasa": "Full-Volume",
  "Deva+Manushya": "Slow-Burn", "Manushya+Rakshasa": "Plot-Twist", "Deva+Rakshasa": "Thunder-and-Rain",
};
const GANA_ORDER = ["Deva", "Manushya", "Rakshasa"];
const REL_NOUN: Record<Relationship, string> = {
  partner: "Duo", crush: "Situationship", ex: "Throwback", bestie: "Besties", cofounder: "Cofounders", roommate: "Flatmates",
};
const RASHIS = ["Mesha", "Vrishabha", "Mithuna", "Karka", "Simha", "Kanya", "Tula", "Vrishchika", "Dhanu", "Makara", "Kumbha", "Meena"];
const TATTVA = ["agni", "prithvi", "vayu", "jala"]; // Mesha agni, Vrishabha prithvi, Mithuna vayu, Karka jala, repeating
const tattvaOf = (rashi: string) => { const i = RASHIS.indexOf(rashi); return i < 0 ? null : TATTVA[i % 4]; };

export function pairTypeName(f: ReceiptFacts): string {
  const noun = REL_NOUN[f.relationship] ?? REL_NOUN.partner;
  if (f.a.gana && f.b.gana && GANA_ORDER.includes(f.a.gana) && GANA_ORDER.includes(f.b.gana)) {
    const key = [f.a.gana, f.b.gana].sort((x, y) => GANA_ORDER.indexOf(x) - GANA_ORDER.indexOf(y)).join("+");
    return `The ${GANA_PAIR[key]} ${noun}`;
  }
  const ta = tattvaOf(f.a.rashi), tb = tattvaOf(f.b.rashi);
  const friendly = (x: string, y: string) => [x, y].sort().join() === "agni,vayu" || [x, y].sort().join() === "jala,prithvi";
  const adj = !ta || !tb ? "Two-Sky" : ta === tb ? "Same-Wavelength" : friendly(ta, tb) ? "Easy-Flow" : "Opposite-Pull";
  return `The ${adj} ${noun}`;
}

/** How the pair type was named, in one line (shown under it on the receipt). */
export const pairTypeRule = (f: ReceiptFacts) =>
  f.a.gana && f.b.gana ? "Named from your two ganas (temperaments)" : "Named from the tattvas of your two Chandra rashis";
