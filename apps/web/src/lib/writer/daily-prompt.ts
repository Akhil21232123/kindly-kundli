/**
 * Daily Kalesh prompt, facts and validator. Pure (unit-tested, dumped by scripts/prompt-dump.mjs).
 * Facts depend ONLY on dailyKey(f) = (day, Moon rashi, tara, Ashtakavarga bucket), so one copy serves everyone
 * with that key: no nakshatra count, no bindu number, no birth data.
 */
import { indianText } from "../indian";
import type { Forecast } from "../engagement/forecast";
import { HINGLISH } from "./daily-report";
import { englishProblems, GLOSSARY, isSpecific, plainProblems, styleProblems } from "./jyotish";

export type DailyCopy = { line: string; tip: string };
export type DFact = { id: string; text: string };

const TARA = ["Janma", "Sampat", "Vipat", "Kshema", "Pratyari", "Sadhaka", "Naidhana", "Mitra", "Parama Mitra"];
const TARA_MEAN = ["your own star again: sensitive, go gentle", "wealth star: supportive", "danger star: tense, double-check",
  "well-being star: supportive", "obstacle star: friction", "achievement star: supportive", "the toughest tara: rest, no big starts",
  "friend star: supportive", "best friend star: very supportive"];

export const dailyKey = (f: Forecast) => `${f.day}:${f.rashi}:${f.taraIdx ?? "x"}:${f.avBucket ?? "x"}`;

export function dailyFacts(f: Forecast): DFact[] {
  const F: DFact[] = [];
  const by = (k: string) => f.factors.find((x) => x.key === k);
  const moonF = by("chandrashtama") ?? by("moon_bad") ?? by("moon_vedha") ?? by("moon_good");
  F.push({ id: "D.chandra", text: `Today's Chandra in ${f.moonTransit.rashi}${f.moonTransit.nakshatra ? `, ${f.moonTransit.nakshatra} nakshatra` : ""}; reader's birth Chandra in ${f.rashi}. ${moonF ? indianText(moonF.label) : `Transit Chandra is in a neutral house from the reader's Chandra`}.` });
  if (f.taraIdx != null) F.push({ id: "D.tara", text: `Tara Bala today: ${TARA[f.taraIdx]} tara (${TARA_MEAN[f.taraIdx]}).` });
  if (f.avBucket && f.avBucket !== "p") F.push({ id: "D.ashtakavarga", text: `Ashtakavarga: the reader's chart gives Chandra ${f.avBucket === "s" ? "strong support (5 or more bindus)" : "weak support (2 or fewer bindus)"} in today's Chandra rashi ${f.moonTransit.rashi}.` });
  for (const [k, id] of [["sadesati", "D.shani"], ["ashtama_shani", "D.shani"], ["kantaka", "D.shani"], ["mars", "D.mangal"], ["jupiter", "D.guru"], ["nodes", "D.rahu_ketu"]] as const) {
    const x = by(k);
    if (x && !F.some((y) => y.id === id)) F.push({ id, text: indianText(x.label) + "." });
  }
  const vakri = f.factors.filter((x) => ["merc_rx", "venus_rx", "mars_rx"].includes(x.key)).map((x) => indianText(x.label));
  if (vakri.length) F.push({ id: "D.vakri", text: vakri.join("; ") + "." });
  const ing = f.factors.filter((x) => x.key === "ingress").map((x) => indianText(x.label));
  if (ing.length) F.push({ id: "D.ingress", text: ing.join("; ") + "." });
  const p = f.panchang;
  if (p) {
    F.push({ id: "D.panchang", text: `Panchang at sunrise in the reader's city: ${p.tithi.paksha} ${p.tithi.name} tithi, ${p.vara.name} (ruled by ${indianText(p.vara.lord)}), ${p.nakshatra.name} nakshatra, ${p.yoga.name} yoga${p.yoga.inauspicious ? " (traditionally inauspicious for new starts)" : ""}, ${p.karana} karana${p.karana === "Vishti" ? " (Bhadra: avoid starting things)" : ""}.` });
    if (p.rahu_kaal) F.push({ id: "D.rahu_kaal", text: `Rahu Kaal today is shown on screen with its time: the window to avoid starting new things.` });
  }
  F.push({ id: "D.meter", text: `Day meter band: ${f.meter.label}. Avoid people with a ${f.avoid.rashi} Chandra today (their Chandrashtama); vibe with people with a ${f.vibe.rashi} Chandra (Chandra in their 11th).` });
  return F;
}

export function dailyPrompt(f: Forecast, facts: DFact[]): string {
  return `TASK: today's Daily Kalesh for someone with a ${f.rashi} birth Chandra. It is a free daily habit: one sharp reading they want to screenshot.
Write JSON:
- line: {"text", "cites"}: 2 or 3 short sentences, 20-45 words in all. Sentence 1 names the biggest driver of the day (priority: Chandrashtama, Tara Bala, Sade Sati or Dhaiya, Ashtakavarga support, Chandra's house from theirs, vedha, a slow graha changing rashi today, vakri grahas) and says what it means in plain words in the same sentence. Then the playful, specific result for texts, work, people or plans, ideally tied to the tithi, vara lord or nakshatra from the panchang. Cite 1-3 facts.
- tip: {"text", "cites"}: one short instruction, 6-16 words, a concrete move for today (timing around Rahu Kaal is fine, without the time), citing 1-2 facts.
No digits, no times.
LANGUAGE (this overrides any style note above): very simple, normal English that a 15-year-old gets on the first read. Short sentences (under 18 words), everyday words, a light joke. Hindi or Sanskrit only for proper astrology terms (graha and rashi names, nakshatra, tithi, yoga, karana, vara, Rahu Kaal, Chandrashtama, Tara Bala and the tara names), each explained in a few plain words. No Hinglish filler ("yaar", "aur", "bas", "pakka", "matlab", "hai", "nahi").
NAMES: Chandra, never "Moon" or "Moons"; Surya, never "Sun"; Mangal, Budh, Guru, Shukra, Shani, never Mars, Mercury, Jupiter, Venus, Saturn. For people write "people with a Karka Chandra" or "Karka Chandra people", never "Karka Moons". No Western sign names either. Don't use the word "kalesh" (say friction, drama or tension).
${GLOSSARY.split("\n").filter((l) => /Chandrashtama|Tara Bala|Gochar|Sade Sati|Ashtakavarga|Panchang|vakri|^- Houses/i.test(l) || l.startsWith("GLOSSARY")).join("\n")}
FACTS (id | fact):
${facts.map((x) => `${x.id} | ${x.text}`).join("\n")}`;
}

export function validateDaily(d: unknown, facts: DFact[], banned: RegExp): { ok: true; copy: DailyCopy } | { ok: false; errors: string[] } {
  const byId = new Map(facts.map((x) => [x.id, x]));
  const errors: string[] = [];
  const get = (k: "line" | "tip", min: number, max: number) => {
    const o = (d as Record<string, { text?: unknown; cites?: unknown }> | null)?.[k];
    if (!o || typeof o.text !== "string" || !Array.isArray(o.cites) || !o.cites.length || o.cites.length > 3) { errors.push(`${k}: text and 1-3 cites required`); return ""; }
    const t = o.text.trim().replace(/\s+/g, " "), n = t.split(" ").length;
    if (n < min || n > max) errors.push(`${k}: ${n} words (want ${min}-${max})`);
    if (/\d/.test(t)) errors.push(`${k}: no digits or times`);
    if (banned.test(t)) errors.push(`${k}: banned topic`);
    errors.push(...styleProblems(t).map((x) => `${k}: ${x}`));
    const eng = [...englishProblems(t), ...plainProblems(t)];
    errors.push(...eng.map((x) => `${k}: ${x}`));
    if (!eng.length && HINGLISH.test(t)) errors.push(`${k}: Hinglish filler "${t.match(HINGLISH)?.[0]}" (plain English)`);
    const cites = o.cites.map(String);
    if (!cites.every((c) => byId.has(c))) errors.push(`${k}: unknown cite`);
    else if (k === "line" && !isSpecific(t, cites.map((c) => ({ title: byId.get(c)!.text, evidence: [] })))) errors.push(`line: too generic, name the graha / tara / tithi from the cited fact`);
    return t;
  };
  const line = get("line", 16, 50), tip = get("tip", 4, 18);
  return errors.length ? { ok: false, errors } : { ok: true, copy: { line, tip } };
}
