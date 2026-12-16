/**
 * Guna Marksheet wording (PAID view only). English; Sanskrit only for koota and dosha names.
 * The marks come from the engine (guna_milan.kootas); this file names the subjects, explains them plainly and gives
 * each mark its CLASSICAL meaning (fixed per koota and score band: no banks, no random or seeded picks).
 * Varna's labels are never shown (CLAUDE.md 6). Nadi's Vata/Pitta/Kapha labels are skipped (health-flavoured).
 * No outcome claims (CLAUDE.md 7): these say what the classical table reads, never what will happen.
 */

export const SUBJECTS: Record<string, { subject: string; sanskrit: string; plain: string }> = {
  varna: { subject: "Work Ethic", sanskrit: "Varna", plain: "Compares the work-and-duty groups of your two Chandra rashis. The lightest koota." },
  vashya: { subject: "Who Leads", sanskrit: "Vashya", plain: "Whether each Chandra rashi's group naturally draws the other: who pulls, who follows." },
  tara: { subject: "Luck & Timing", sanskrit: "Tara", plain: "Counted from one birth nakshatra to the other, both ways, in cycles of nine taras." },
  yoni: { subject: "Instincts", sanskrit: "Yoni", plain: "Each birth nakshatra has an animal; the classical table says how naturally those instincts get along." },
  graha_maitri: { subject: "Mind Match", sanskrit: "Graha Maitri", plain: "Whether the lords of your two Chandra rashis are friends: how easily you think alike." },
  gana: { subject: "Temperament", sanskrit: "Gana", plain: "Deva (gentle), Manushya (practical) or Rakshasa (intense, not evil): how your tempers mix." },
  bhakoot: { subject: "Life Direction", sanskrit: "Bhakoot", plain: "How far apart your two Chandra rashis sit: whether your plans pull the same way." },
  nadi: { subject: "Energy Type", sanskrit: "Nadi", plain: "Which of three Nadis each birth nakshatra falls in. The heaviest koota: tradition wants them different." },
};
export const SUBJECT_ORDER = ["varna", "vashya", "tara", "yoni", "graha_maitri", "gana", "bhakoot", "nadi"] as const;

export type Band = "full" | "good" | "half" | "zero";
export const bandOf = (score: number, max: number): Band => {
  const r = max ? score / max : 0;
  return r >= 0.99 ? "full" : r >= 0.6 ? "good" : r > 0 ? "half" : "zero";
};

/** What each koota's mark means in the classical tables, by band. Fixed text: the mark alone decides the line. */
const MEANING: Record<string, Record<Band, string>> = {
  varna: {
    full: "Full point: your work-and-duty groups sit in the classically approved order.",
    good: "Most of the point: the groups sit in the approved order one way.",
    half: "Half the point: approved one way round, not the other.",
    zero: "No point here, but it is the lightest koota in the table.",
  },
  vashya: {
    full: "Full marks: each Chandra rashi naturally draws the other, so neither has to fight to lead.",
    good: "Good pull: one draws, the other mostly follows.",
    half: "One-sided pull: one Chandra rashi sways the other, but not back.",
    zero: "Neither rashi group sways the other: expect a tug-of-war over who leads.",
  },
  tara: {
    full: "Counted both ways, each birth nakshatra lands on a supportive tara for the other.",
    good: "Mostly supportive taras between your two birth nakshatras.",
    half: "Supportive one way, tense the other way.",
    zero: "Both ways the count lands on tense taras: timing together needs more care.",
  },
  yoni: {
    full: "Same or very friendly yoni animals: instincts and intimacy sync easily.",
    good: "Friendly yoni animals: instincts mostly sync.",
    half: "Neutral to unfriendly animals: instincts need patience.",
    zero: "Sworn-enemy animals in the classical yoni table: instincts clash, so go slow and laugh about it.",
  },
  graha_maitri: {
    full: "Your Chandra rashi lords are mutual friends (or the same graha): you think alike.",
    good: "One lord is friendly, the other neutral: mostly on the same wavelength.",
    half: "A mixed relationship between the lords (neutral, or friendly one way and hostile the other): you think differently and need to explain more.",
    zero: "The two Chandra rashi lords are mutual enemies: very different mental wavelengths.",
  },
  gana: {
    full: "Matching temperaments in the classical table: tempers sit easily together.",
    good: "Close temperaments, with a little friction.",
    half: "Different temperaments: one of you runs hotter than the other.",
    zero: "A classical temperament clash: one gana runs much hotter than the other.",
  },
  bhakoot: {
    full: "Your Chandra rashis sit at a favourable distance (same rashi, 3/11, 4/10 or 7/7 apart): shared direction.",
    good: "Your Chandra rashis sit at a workable distance.",
    half: "Your Chandra rashis sit at a workable distance.",
    zero: "Your Chandra rashis sit 2/12, 5/9 or 6/8 apart: Bhakoot dosha unless a cancellation applies (see Doshas).",
  },
  nadi: {
    full: "Different Nadis: the heaviest classical check is clear.",
    good: "Different Nadis: the heaviest classical check is clear.",
    half: "Nadi partly clear.",
    zero: "Same Nadi: Nadi dosha, the heaviest flag, unless a classical cancellation applies (see Doshas).",
  },
};

export function remark(koota: string, score: number, max: number): { band: Band; text: string } {
  const band = bandOf(score, max);
  return { band, text: MEANING[koota]?.[band] ?? "" };
}

/** Overall result by the engine's band (classical reading: under 18 not recommended, 18-24 average, 25-32 good, 33+ excellent). */
const RESULT: Record<"low" | "average" | "good" | "excellent", string> = {
  excellent: "Excellent: 33 or more of 36, the top band of the classical scale.",
  good: "Good: between 25 and 32 of 36, comfortably above the traditional 18-point mark.",
  average: "Average: between 18 and 24 of 36, at or above the traditional 18-point mark. The kootas above show where the effort goes.",
  low: "Below the traditional 18-point mark. A classical rule of thumb, not a verdict on two real people.",
};
export const resultLine = (band: keyof typeof RESULT): string => RESULT[band] ?? RESULT.average;

/** Plain explanations (no outcome claims). */
export const DOSHA_PLAIN = {
  nadi: "Nadi dosha means both birth nakshatras fall in the same of the three Nadis, so the Energy Type koota scores zero. Traditional matchmakers treat it as the heaviest flag. It is a rule from the classical texts, not a prediction.",
  bhakoot: "Bhakoot dosha means your Chandra rashis sit at one of the classically awkward distances (2/12, 5/9 or 6/8 apart), so Life Direction scores zero. The texts read it as plans pulling different ways.",
  mangal: "Mangal Dosh (Manglik) is checked per person: Mangal in the 1st, 2nd, 4th, 7th, 8th or 12th house, counted from the lagna (from Chandra when the birth time is unknown). Classical cancellations switch it off, and two Manglik charts cancel each other.",
  cancelled: "Cancelled: a classical exception applies, so traditional checks set this flag aside.",
  notCancelled: "No classical cancellation applies. It stays a traditional flag, not a verdict.",
};

export const CANCEL_RULE: Record<string, string> = {
  mars_own_or_exalted_sign: "Mangal sits in its own or exaltation sign (Mesha, Vrishchika or Makara)",
  mars_conjunct_jupiter: "Mangal sits with Guru",
  mars_aspected_by_jupiter: "Guru aspects Mangal",
};
export const cancelRule = (r: string) => CANCEL_RULE[r] ?? r.replace(/_/g, " ");

export const MEANINGS = MEANING;
