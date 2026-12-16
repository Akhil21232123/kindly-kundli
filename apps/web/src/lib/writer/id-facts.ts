/**
 * Rashi Patra fallback: the computed chart as a short list of labelled facts, in the facts' own plain wording.
 * Shown when the AI reading is unavailable (no provider, slow, rejected). Pure, deterministic, Indian names.
 * Public views see the same list, so it carries no dates, degrees or house numbers (they could pin the birth moment).
 */
import type { ChartV2 } from "../engine-types";
import { indianText } from "../indian";
import { jyotishWords } from "./facts";

export type IdFact = { k: string; v: string };

const DIGNITY: Record<string, string> = {
  exalted: "exalted (uchcha): at its very strongest", debilitated: "debilitated (neecha): at its weakest",
  own: "in its own rashi: at home and steady", moolatrikona: "in its moolatrikona, its favourite rashi to work from: very strong",
};
/** House lists in classical rules, in words (free/public views carry no digits): kendra, trikona, dusthana… */
const HOUSE_WORDS: [RegExp, string][] = [
  [/\b(kendra|trikona) \([\d/]+\)/g, "$1"],
  [/\b(?:in )?1\/4\/7\/10\b/g, "in a kendra (first, fourth, seventh or tenth house)"],
  [/\b(?:in )?\(?6\/7\/8\)?/g, "in the sixth, seventh or eighth house"], [/\b2nd or 12th\b/g, "second or twelfth house"],
  [/\b6th, 8th or 12th\b/g, "sixth, eighth or twelfth house"], [/\b1st, 5th or 9th\b/g, "first, fifth or ninth"],
  [/\b2nd or 11th\b/g, "second or eleventh"], [/\bmutually 7th\b/g, "facing each other (mutual seventh)"],
];
export const ruleWords = (s: string) => HOUSE_WORDS.reduce((t, [rx, to]) => t.replace(rx, to), s).replace(/\s{2,}/g, " ");
export const noDigits = (s: string) => ruleWords(jyotishWords(s)).replace(/\s*\([^)]*\d[^)]*\)/g, "").replace(/,?\s*(pada|house)\s+\d+/gi, "").replace(/\s*\d+(\.\d+)?°/g, "").replace(/\s{2,}/g, " ").trim();

export function idFacts(c: ChartV2): IdFact[] {
  const out: IdFact[] = [];
  const nk = c.moon_nakshatra;
  out.push({ k: "Chandra nakshatra", v: nk ? `${nk.nakshatra}, your birth star. Ruled by ${nk.lord}; its deity is ${nk.deity} and its symbol is ${nk.symbol}` : `${c.moon.nakshatra} (your birth star), in ${c.moon.rashi}` });
  if (nk?.theme) out.push({ k: "Nakshatra theme", v: nk.theme });
  if (c.lagna && c.lagna_lord) out.push({ k: "Lagna (rising rashi)", v: `${c.lagna.rashi ?? c.lagna.sign}. Its owner, ${c.lagna_lord.planet}, sits in ${c.lagna_lord.rashi ?? c.lagna_lord.sign}` });
  for (const y of (c.yogas ?? []).filter((y) => y.present && y.evaluated && !y.cancelled && !/^kemadruma/i.test(y.name)).slice(0, 2)) {
    const rule = noDigits(y.rule);
    out.push({ k: `${y.name} yoga (a special combination)`, v: rule && !/\d/.test(rule) ? rule : noDigits(y.evidence[0] ?? "present") });
  }
  const strong = c.planets.filter((p) => DIGNITY[p.dignity] && !["Rahu", "Ketu"].includes(p.planet));
  for (const p of strong.slice(0, 3)) out.push({ k: p.planet, v: `${p.rashi ?? p.sign}, ${DIGNITY[p.dignity]}` });
  const d = c.dasha?.current;
  if (d) out.push({ k: "Life chapter now (dasha)", v: `${d.maha} Mahadasha (the long main chapter), ${d.antar} Antardasha (the sub-chapter inside it)${d.approximate ? ". Approximate without a birth time" : ""}` });
  const m = c.manglik;
  if (m) out.push({ k: "Manglik (Mangal in a touchy house)", v: !m.flag ? "No" : m.effective ? "Yes" : "Yes, but a classical rule cancels it" });
  return out.map((f) => ({ k: indianText(f.k), v: indianText(f.v) }));
}
