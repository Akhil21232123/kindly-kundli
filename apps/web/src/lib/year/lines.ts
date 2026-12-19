/**
 * "Your year ahead" names and fixed wordings. English; Sanskrit only for Jyotish terms. Every string is a fixed mapping from a
 * computed fact (the house a graha transits counted from the natal Chandra, whether classical Gochar calls it good,
 * Ashtakavarga support, vedha, Sade Sati / Dhaiya, retrogrades): no banks, no random or seeded picks. The reading
 * itself is written by the AI from these facts (writer/year.ts); without it, these fact lines are what shows.
 * No health, money or marriage OUTCOME claims (CLAUDE.md 7): focus, energy and timing only.
 */

/** Life area of each house (bhava) counted from the Chandra, in plain words (classical significations). */
export const HOUSE: Record<number, { area: string; short: string }> = {
  1: { area: "self, energy and confidence", short: "self" },
  2: { area: "family, speech and savings habits", short: "family and speech" },
  3: { area: "courage, effort, siblings and short trips", short: "courage and effort" },
  4: { area: "home, mother and peace of mind", short: "home and peace" },
  5: { area: "romance, creativity and study", short: "romance and study" },
  6: { area: "daily routine, work grind and rivals", short: "routine and rivals" },
  7: { area: "partnerships and relationships", short: "partnerships" },
  8: { area: "sudden change, secrets and deep research", short: "sudden change" },
  9: { area: "luck, teachers, beliefs and long journeys", short: "luck and learning" },
  10: { area: "career, status and public image", short: "career" },
  11: { area: "friends, network, gains and wishes", short: "friends and gains" },
  12: { area: "letting go, sleep, expenses and foreign lands", short: "letting go" },
};

/** What each focus answer cares about (houses from the Chandra). */
export const FOCUS_HOUSES: Record<string, number[]> = {
  love: [5, 7, 11], career: [10, 6, 11, 3], self: [1, 9, 12, 8], peace: [4, 12, 9], people: [11, 3, 2, 4],
  whole: [], // no questionnaire (owner, 19 Dec): the whole year, evenly
};
export const FOCUS_LABEL: Record<string, string> = {
  love: "love", career: "career and studies", self: "working on yourself", peace: "peace of mind", people: "friends and family",
  whole: "every area of life, evenly",
};

/** Band names (engine quantiles: heavy = bottom 10% of months, testing next 20%, mixed 30%, good 25%, strong top 15%). */
export const BAND_WORD: Record<string, string> = { strong: "Strong", good: "Supportive", mixed: "Mixed", testing: "Testing", heavy: "Heavy" };

/** Shani phases from the natal Chandra (Sade Sati = 12th, 1st, 2nd; Dhaiya = 4th or 8th), classical themes. */
export const SHANI_LINE: Record<string, string> = {
  sade_sati_rising: "Sade Sati, first phase: Shani 12th from your Chandra. Classically a phase of letting go, lighter sleep and watching what goes out.",
  sade_sati_peak: "Sade Sati, peak phase: Shani over your Chandra rashi. The heaviest stretch for the mind, and the one where what you build lasts.",
  sade_sati_setting: "Sade Sati, last phase: Shani 2nd from your Chandra. It weighs on family, speech and savings habits, and eases as the phase ends.",
  kantaka_shani: "Dhaiya (Kantaka Shani): Shani 4th from your Chandra (a full Dhaiya runs about two and a half years; the dates show this year's stretch). Home and peace of mind need protecting.",
  ashtama_shani: "Dhaiya (Ashtama Shani): Shani 8th from your Chandra (a full Dhaiya runs about two and a half years; the dates show this year's stretch). Sudden changes are the theme; keep a plan B.",
};

/** Classical reading of each graha turning vakri (retrograde) during the year. */
export const RETRO_LINE: Record<string, string> = {
  Mercury: "Budh vakri: reread messages and contracts before you send or sign.",
  Venus: "Shukra vakri: old connections resurface; think before you reply.",
  Mars: "Mangal vakri: anger runs slow and stubborn; postpone arguments.",
  Jupiter: "Guru vakri: old lessons come back for revision.",
  Saturn: "Shani vakri: unfinished work comes back to the table.",
};
export const GRAHA_HI: Record<string, string> = { Sun: "Surya", Moon: "Chandra", Mars: "Mangal", Mercury: "Budh", Jupiter: "Guru", Venus: "Shukra", Saturn: "Shani", Rahu: "Rahu", Ketu: "Ketu" };
export const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export const ORD = (n: number) => `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`;

type Row = { house: number; rashi: string; good: boolean; vedha_by: string | null; retrograde: boolean; bindus?: number };
/** Ashtakavarga support of the transited sign, in words (classical: 5+ strong, 4 average, under 4 weak). */
export function supportWord(bindus: number | undefined, nums = false): string {
  if (bindus == null) return "";
  const w = bindus >= 5 ? "strong" : bindus === 4 ? "average" : bindus === 3 ? "thin" : "very thin";
  return `${w} Ashtakavarga support${nums ? ` (${bindus} bindu${bindus === 1 ? "" : "s"})` : ""}`;
}
/** One graha's transit as a fact line: "Guru in Mithuna, 5th from Chandra (romance, creativity and study): favourable…". */
export function rowLine(g: string, r: Row, nums = false): string {
  const verdict = r.vedha_by ? `a good house, but blocked by ${GRAHA_HI[r.vedha_by]} (vedha)` : r.good ? "a favourable house for it" : "a testing house for it";
  const sup = supportWord(r.bindus, nums);
  return `${GRAHA_HI[g]} in ${r.rashi}, ${ORD(r.house)} from Chandra (${HOUSE[r.house].area}): ${verdict}${sup ? `, ${sup}` : ""}${r.retrograde ? ", vakri" : ""}`;
}
