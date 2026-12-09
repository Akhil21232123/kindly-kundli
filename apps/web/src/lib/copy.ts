/**
 * Copy engine. Every line is chosen from COMPUTED chart facts; nothing here does astrology.
 * Deterministic: the same scan always gets the same lines (seeded by scan id).
 * Rules (PRD 5.5): no slurs, caste, religion, body or appearance jokes. Varna koota is
 * shown as "work-ethic vibe" and its traditional labels are never displayed.
 */
import type { Chart, MatchResult } from "./astro";

export type Mode = "partner" | "crush" | "ex" | "friend" | "cofounder" | "roommate";

export function rng(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}
const pick = <T,>(r: () => number, arr: T[]) => arr[Math.floor(r() * arr.length)];

// Western sun sign: the identity Gen Z already posts about
export const SUN_ROAST: Record<string, string[]> = {
  Aries: ["Starts fights to feel something. Finishes none of them.", "Texts 'k' and genuinely means 'I will now go to war'."],
  Taurus: ["Will forgive you. Will also never let you touch their fries again.", "Stubborn like a 2G connection in a basement."],
  Gemini: ["Has 14 personalities and all of them are typing...", "Will tell you a secret about your secret."],
  Cancer: ["Cries at reels, holds grudges since 2016.", "Says 'I'm fine' in a tone that needs subtitles."],
  Leo: ["Main character energy, side character punctuality.", "Needs applause for drinking water."],
  Virgo: ["Has a Notes app list titled 'things you did wrong'.", "Will fix your life and then invoice you emotionally."],
  Libra: ["Can't pick a restaurant, can pick a fight with your outfit.", "Avoids conflict by creating three new ones."],
  Scorpio: ["Has watched your stories from a finsta. Twice.", "Forgives, never forgets, keeps receipts in 4K."],
  Sagittarius: ["Leaves you on read but posts from Goa.", "Commitment issues, but make it travel content."],
  Capricorn: ["Treats dates like quarterly reviews.", "Has a 5-year plan and you are a line item."],
  Aquarius: ["Emotionally available on Tuesdays, 3 to 3:15 pm.", "Too unique to reply like a normal person."],
  Pisces: ["Lives in a playlist. Pays rent in vibes.", "Falls in love with the idea of you, then the idea of someone else."],
};

// Moon rashi: the emotional self (Vedic) — "who you are when the WiFi is off"
export const MOON_ROAST: Record<string, string> = {
  Mesha: "Moon in Mesha: feelings arrive like Swiggy — fast, hot, and slightly wrong order.",
  Vrishabha: "Moon in Vrishabha: comfort is the love language. Comfort and paneer.",
  Mithuna: "Moon in Mithuna: processes emotions by talking. To everyone. Except you.",
  Karka: "Moon in Karka: the Moon is literally home here. So are the mood swings.",
  Simha: "Moon in Simha: needs to feel special. Daily. With proof.",
  Kanya: "Moon in Kanya: shows love by correcting your grammar.",
  Tula: "Moon in Tula: wants peace so badly they'll start a war for it.",
  Vrishchika: "Moon in Vrishchika: feels everything at 200%, shows 0%.",
  Dhanu: "Moon in Dhanu: emotional support is a long drive and a bad joke.",
  Makara: "Moon in Makara: feelings? Scheduled for after the deadline.",
  Kumbha: "Moon in Kumbha: emotionally detached, intellectually attached, spiritually on airplane mode.",
  Meena: "Moon in Meena: absorbs everyone's mood like a sponge with WiFi.",
};

const ELEMENT = ["fire", "earth", "air", "water"] as const;
const elementOf = (signIdx: number) => ELEMENT[signIdx % 4];
function elementVibe(a: number, b: number): "same" | "flow" | "clash" | "meh" {
  const ea = elementOf(a), eb = elementOf(b);
  if (ea === eb) return "same";
  const s = [ea, eb].sort().join("-");
  if (s === "air-fire" || s === "earth-water") return "flow";
  if (s === "fire-water" || s === "air-earth") return "clash";
  return "meh";
}

const planet = (c: Chart, p: string) => c.planets.find((x) => x.planet === p)!;

export const MODE_LABEL: Record<Mode, string> = {
  partner: "Partner", crush: "Crush", ex: "Ex", friend: "Friend", cofounder: "Cofounder", roommate: "Roommate",
};

// ---------- FREE HOOK ----------
export function teaser(m: MatchResult, seed: string) {
  const r = rng(seed + ":t");
  const gm = m.guna_milan;
  const lines: string[] = [];
  if (gm.doshas.nadi) lines.push("Nadi dosha detected 👀 your energies run on the same frequency. That's either soulmates or constant static.");
  if (gm.doshas.bhakoot) lines.push("Your moon signs sit in a Bhakoot clash position. Translation: the fights have a theme.");
  const mars = elementVibe(planet(m.a, "Mars").sign_index, planet(m.b, "Moon").sign_index);
  if (mars === "clash") lines.push(`Their Moon vs your Mars is a ${elementOf(planet(m.a, "Mars").sign_index)}–${elementOf(planet(m.b, "Moon").sign_index)} clash. Someone is getting left on read.`);
  const gana = gm.kootas.find((k) => k.name === "gana")!;
  if (gana.score <= 1) lines.push("Gana mismatch: one of you is a house cat, the other is a raccoon in a dustbin.");
  else if (gana.score >= 6) lines.push("Gana score maxed out. Your chaos levels are suspiciously matched.");
  const ven = elementVibe(planet(m.a, "Venus").sign_index, planet(m.b, "Venus").sign_index);
  lines.push(ven === "flow" || ven === "same"
    ? "Your Venus placements actually vibe. Romance is not the problem. Communication might be."
    : "Your Venus placements want different things on date night. One wants biryani, one wants 'something light'.");
  if (gm.mangal.a || gm.mangal.b) lines.push("Mangal (Mars) is loud in one chart. Someone argues for sport.");
  // shuffle deterministically, keep 3
  return lines.sort(() => r() - 0.5).slice(0, 3);
}

export function oneLiner(c: Chart, seed: string) {
  return pick(rng(seed), SUN_ROAST[c.sun_sign_western] ?? ["Unreadable. Even the stars gave up."]);
}

// ---------- PAID REPORT ----------
const KOOTA_TITLE: Record<string, string> = {
  varna: "Varna · work-ethic vibe", vashya: "Vashya · who's controlling the remote", tara: "Tara · luck as a duo",
  yoni: "Yoni · instinct & chemistry", graha_maitri: "Graha Maitri · mental friendship", gana: "Gana · temperament",
  bhakoot: "Bhakoot · long-term flow", nadi: "Nadi · energy & health compatibility",
};
function kootaLine(name: string, score: number, max: number, detail: unknown): string {
  const pct = score / max;
  const d = detail as string[] | string;
  switch (name) {
    case "varna":
      return pct === 1 ? "Your ambition levels match. Nobody's dragging anybody." : "One of you has a 6am alarm. The other has 'vibes'.";
    case "vashya":
      return pct >= 1 ? "Equal control of the remote. Rare. Protect this." : pct >= 0.5 ? "Shared control, occasional coup." : "One of you is the main character, the other is the camera person.";
    case "tara":
      return pct >= 1 ? "Your birth stars bring each other luck. Plan trips together." : pct > 0 ? "Luck is one-sided: one of you is the lucky charm, the other is the plot twist." : "Your stars bring chaos to each other. Fun, not restful.";
    case "yoni":
      return `${(d as string[])[0]} meets ${(d as string[])[1]}. ` + (pct >= 0.75 ? "Natural chemistry, zero effort." : pct >= 0.5 ? "Chemistry exists but needs a playlist." : pct > 0 ? "Instincts don't sync. Different speeds, different snacks." : "Natural rivals in the animal kingdom. Very spicy, very loud.");
    case "graha_maitri":
      return `Ruled by ${(d as string[])[0]} and ${(d as string[])[1]}. ` + (pct >= 0.8 ? "Your minds are actual friends. Memes land." : pct >= 0.5 ? "Mentally compatible with occasional 'what do you MEAN by that'." : "Your brains run different operating systems. Install patience.");
    case "gana":
      return `${(d as string[])[0]} × ${(d as string[])[1]}. ` + (pct >= 0.8 ? "Same temperament. Same playlists. Same overreactions." : pct >= 0.3 ? "Mild temperament gap. One sulks, one sighs." : "Temperaments clash: one wants calm, the other brought fireworks.");
    case "bhakoot":
      return pct > 0 ? `Moon signs sit ${d} from each other: long-term flow looks smooth.` : `Moon signs sit ${d}: the classic clash position. Fights have recurring episodes.`;
    case "nadi":
      return pct > 0 ? "Different Nadi. Your energies balance each other out." : "Same Nadi (Nadi dosha). Traditionally a big flag for marriage; for a situationship, it means you both overthink at the same time.";
  }
  return "";
}

type Section = { title: string; body: string };

export function buildReport(m: MatchResult, mode: Mode, a: string, b: string, seed: string) {
  const r = rng(seed + ":r");
  const gm = m.guna_milan;
  const k = Object.fromEntries(gm.kootas.map((x) => [x.name, x]));
  const merc = elementVibe(planet(m.a, "Mercury").sign_index, planet(m.b, "Mercury").sign_index);
  const ven = elementVibe(planet(m.a, "Venus").sign_index, planet(m.b, "Venus").sign_index);
  const mars = elementVibe(planet(m.a, "Mars").sign_index, planet(m.b, "Mars").sign_index);
  const moon = elementVibe(m.a.moon.sign_index, m.b.moon.sign_index);
  const jup = elementVibe(planet(m.a, "Jupiter").sign_index, planet(m.b, "Jupiter").sign_index);

  const V = (v: string, good: string, ok: string, bad: string) => (v === "same" || v === "flow" ? good : v === "meh" ? ok : bad);
  const romantic = mode === "partner" || mode === "crush" || mode === "ex";

  const sections: Section[] = [
    { title: romantic ? "Love" : mode === "cofounder" ? "Shared vision" : "Bond",
      body: V(ven,
        `${a} and ${b} have Venus placements that get each other. Affection flows without a tutorial.`,
        `Your Venus signs are polite strangers. Love is there, but it needs an instruction manual.`,
        `Venus clash: ${a} shows love by doing, ${b} needs it said. Both are waiting for the other to go first.`) },
    { title: "Communication",
      body: V(merc,
        "Mercury signs sync. You finish each other's sentences, and each other's fries.",
        "Mercury is neutral. Texts are fine, voice notes get misread.",
        "Mercury clash: one sends paragraphs, the other replies 'lol'. This is where most fights start.") },
    { title: mode === "cofounder" ? "Money & equity" : mode === "roommate" ? "Rent & groceries" : "Money",
      body: V(jup,
        "Jupiter signs agree on what's worth spending on. Splitwise will be peaceful.",
        "Different money moods: one saves for later, one saves for the cart. Discuss before the Goa trip.",
        "Jupiter clash: someone calls it 'investing', the other calls it 'another hoodie'.") },
    { title: "Fights",
      body: V(mars,
        "Mars signs are aligned: you fight on the same side (against the waiter who got the order wrong).",
        "Fights are short. Sulking is long.",
        `Mars clash, level ${Math.round(6 + r() * 3)}/10. Rule: no serious talks after 11pm or before chai.`) + (gm.mangal.a || gm.mangal.b ? " Mangal is strong in one chart, so the volume goes up fast." : "") },
  ];
  if (romantic) sections.push({ title: "Intimacy vibe (PG)",
    body: V(moon, "Moon signs feel safe with each other. Cuddles > plans.", "Emotional pace differs a little. Ask, don't assume.", "Moons in clashing elements: one wants space, one wants a hug, both want it now.") });

  const flags: string[] = [];
  if (gm.doshas.nadi) flags.push("Nadi dosha: you mirror each other's stress. Take turns being the calm one.");
  if (gm.doshas.bhakoot) flags.push("Bhakoot dosha: old fights get reruns. Don't bring up 2023.");
  if (k.gana.score <= 1) flags.push("Temperament gap: one of you needs to stop saying 'I'm just being honest'.");
  if (k.yoni.score <= 1) flags.push("Instinct clash: different social batteries. Plan exits from parties in advance.");
  if (m.a.moon.uncertain.nakshatra || m.b.moon.uncertain.nakshatra) flags.push("One birth time is missing and the Moon changed nakshatra that day, so a couple of points could shift. Add the birth time for the exact score.");
  if (!flags.length) flags.push("Honestly? No major red flags. Suspicious. Keep an eye on the group chat.");
  sections.push({ title: "Red flags", body: flags.join(" ") });

  const tips = [
    merc === "clash" ? "Call, don't text, when it matters." : "Keep the voice notes coming. It works for you.",
    mars === "clash" ? "Use a 20-minute cool-off rule before replying angry." : "Pick your battles; you're good at this.",
    ven === "clash" ? `${b} wants it said out loud. ${a}, say it.` : "Small surprises beat big gestures for you two.",
  ];
  sections.push({ title: "Survival tips", body: tips.map((t) => "• " + t).join("\n") });

  const verdict = verdictLine(gm.band, mode, r);
  const kootas = gm.kootas.map((x) => ({ name: x.name, title: KOOTA_TITLE[x.name], score: x.score, max: x.max, line: kootaLine(x.name, x.score, x.max, x.detail) }));
  return { sections, kootas, verdict };
}

function verdictLine(band: string, mode: Mode, r: () => number) {
  const V: Record<string, Record<string, string[]>> = {
    excellent: {
      romantic: ["Certified Cosmic Couple. The stars basically shipped you.", "Rare match. Screenshot this before one of you ruins it."],
      other: ["Elite duo. Build something together (or at least a playlist).", "This is the friendship the group chat is jealous of."],
    },
    good: {
      romantic: ["Solid match. Real chemistry, manageable chaos.", "Green flags with a few beige ones. Worth it."],
      other: ["Good team. Fights are short, memes are long.", "Reliable duo. Will survive a road trip."],
    },
    average: {
      romantic: ["Situationship energy. Works if both put in effort (and stop overthinking).", "Average on paper, iconic if you communicate."],
      other: ["Works best in small doses and big groups.", "Fine duo. Don't share a bathroom."],
    },
    low: {
      romantic: ["Plot-twist pairing. The stars say 'hmm', but stars don't pay your rent.", "Low score, high drama. Proceed with snacks."],
      other: ["Chaos duo. Great stories, terrible plans.", "Keep it to group hangouts. Trust the process."],
    },
  };
  const key = mode === "partner" || mode === "crush" || mode === "ex" ? "romantic" : "other";
  if (mode === "ex") return pick(r, ["The stars have reviewed the case. Closure is the real compatibility.", ...V[band].romantic]);
  return pick(r, V[band][key]);
}
