/**
 * Kalesh Decoder copy (PRD 5.4). Every line is chosen from the clash analysis computed in
 * services/astro (/kalesh): which planet pair is clashing, the level, and today's transits.
 * Sympathetic roast. Suggestions are light communication tips, never relationship-outcome,
 * psychological or "monitor them" advice.
 */
import type { Clash, KaleshResult } from "./astro";
import { rng } from "@/lib/copy";

export const CHIPS = [
  { id: "ignoring", label: "They're ignoring me", emoji: "📵" },
  { id: "food", label: "Fight over food", emoji: "🍕" },
  { id: "distant", label: "They're distant", emoji: "🧊" },
  { id: "jealous", label: "Jealous?", emoji: "👀" },
  { id: "ex", label: "Ex texted", emoji: "📲" },
  { id: "plans", label: "Fight over plans", emoji: "📅" },
] as const;
export type ChipId = (typeof CHIPS)[number]["id"];
export const CHIP_IDS = CHIPS.map((c) => c.id) as [ChipId, ...ChipId[]];

const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const ELEMENTS = ["fire", "earth", "air", "water"] as const;
type El = (typeof ELEMENTS)[number];
type Cat = "mars" | "saturn" | "rahu" | "mercury" | "venus" | "sun" | "moon";

export function category(c: Clash | null): Cat | null {
  if (!c) return null;
  const ps = new Set([c.p1.planet, c.p2.planet]);
  for (const [p, cat] of [["Mars", "mars"], ["Saturn", "saturn"], ["Rahu", "rahu"], ["Mercury", "mercury"], ["Venus", "venus"], ["Sun", "sun"]] as const)
    if (ps.has(p)) return cat;
  return "moon";
}

const REL: Record<string, string> = {
  six_eight: "in a 6/8 position from",
  opposition: "directly opposite",
  square: "squaring off with",
  two_twelve: "awkwardly next door (2/12) to",
  conjunction: "sitting right on top of",
};
const MEANING: Record<Cat, string> = {
  mars: "Translation: ego and temper are doing the talking. Someone wants to win, not to understand.",
  saturn: "Translation: pressure and distance. It's less 'I'm mad at you', more 'life is heavy and I went quiet'.",
  rahu: "Translation: overthinking with extra insecurity. Small things look huge right now.",
  mercury: "Translation: a communication glitch. Same words, two completely different meanings.",
  venus: "Translation: someone feels under-appreciated. The fight is about effort, not the topic.",
  sun: "Translation: two egos, one spotlight. Both want to be right first.",
  moon: "Translation: mood mismatch. One needs comfort, the other needs space, at the same time.",
};

function owner(who: "a" | "b" | "t", bNick: string) {
  return who === "a" ? "Your" : who === "b" ? `${bNick}'s` : "Today's";
}

/** FREE: which planet pair is clashing, from real data. */
export function kaleshCause(k: KaleshResult, bNick: string) {
  const c = k.cause;
  if (!c) {
    return {
      headline: "Honestly? The charts are chill.",
      body: "No real planetary clash between you two right now. This kalesh is a 'talk it out' problem, not a planet problem.",
      bonus: k.flags.mercury_rx ? "Small bonus: Mercury is retrograde right now, so texts are getting misread." : null,
    };
  }
  const name = (p: Clash["p1"]) => `${owner(p.who, bNick)} ${p.planet} (${SIGNS[p.sign_index]}${p.who === "t" ? " right now" : ""})`;
  const cat = category(c)!;
  return {
    headline: `${c.p1.planet} × ${c.p2.planet} clash`,
    body: `${name(c.p1)} is ${REL[c.relation] ?? "clashing with"} ${name(c.p2)}. ${MEANING[cat]}`,
    bonus: k.flags.mercury_rx
      ? "Bonus chaos: Mercury is retrograde right now, so texts are getting misread."
      : c.kind === "transit" ? "This one is a transit, so it's temporary. The sky moves on, so can you." : null,
  };
}

export function levelLabel(n: number) {
  return n <= 3 ? "Mild sulk" : n <= 6 ? "Medium kalesh" : n <= 8 ? "Full drama" : "Cosmic thunderstorm";
}

const NEED: Record<El, string[]> = {
  fire: ["To feel respected, not managed. Let them have the win on something small.", "Space to cool off, then a direct, no-paragraph apology."],
  earth: ["Practical proof, not speeches. Show up, fix the small thing, bring food.", "Consistency. Same energy tomorrow as today."],
  air: ["A real conversation, not a vibe check. They want to be heard properly.", "Some lightness. A meme that says 'we're okay' opens the door."],
  water: ["Reassurance. They need to know you're not going anywhere.", "Softness first, logic later. Feelings before facts."],
};
const CAT_NEED: Record<Cat, string> = {
  mars: "Lower the volume, not the respect.",
  saturn: "Patience. Don't take the silence as a verdict on you.",
  rahu: "Clarity. Vague replies feed the overthinking.",
  mercury: "Clear words. Say exactly what you mean, once.",
  venus: "Appreciation, out loud and specific.",
  sun: "Credit. Tell them what they got right.",
  moon: "Matching their mood before changing it.",
};

const OPENER: Record<ChipId, string> = {
  ignoring: "\"Hey, no pressure to reply fast. I just want to check we're okay.\"",
  food: "\"Okay, this was never about the biryani. Let's reset.\"",
  distant: "\"You've felt far lately. I'm not upset, I just miss you.\"",
  jealous: "\"I get why that felt weird. Ask me anything, I'll answer straight.\"",
  ex: "\"My ex texted. I'm telling you because I don't want secrets between us.\"",
  plans: "\"Let's pick the plan together. I'll do the booking, you pick the place.\"",
};
const SCRIPT: Record<Cat, string> = {
  mars: "\"I don't want to win this. I want us to be fine.\"",
  saturn: "\"Take your time. I'm here when you're ready.\"",
  rahu: "\"Here's exactly what happened, no edits.\"",
  mercury: "\"I think we heard different things. Can I say it again, better?\"",
  venus: "\"I notice what you do for me, and I don't say it enough.\"",
  sun: "\"You were right about that part. I should've said so earlier.\"",
  moon: "\"Do you want advice or do you want a hug right now?\"",
};
const AVOID: Record<Cat, string[]> = {
  mars: ["\"Calm down.\" (Has never calmed anyone down, ever.)", "\"Whatever, fine.\""],
  saturn: ["\"Why are you being like this?\"", "Double-texting every 20 minutes."],
  rahu: ["\"You're overthinking.\"", "\"It's nothing\" without explaining what it was."],
  mercury: ["\"That's not what I said.\"", "A 9-paragraph text at 1 am."],
  venus: ["\"I do so much for you.\"", "Keeping score of who did what."],
  sun: ["\"I told you so.\"", "Bringing up the last fight to win this one."],
  moon: ["\"You're too sensitive.\"", "Logic before comfort."],
};
const CHIP_AVOID: Record<ChipId, string> = {
  ignoring: "Seen-zoning them back as revenge.",
  food: "\"You always order wrong.\"",
  distant: "\"Fine, I'll be distant too.\"",
  jealous: "Making them jealous on purpose. Never the move.",
  ex: "Hiding it, or replying to the ex first.",
  plans: "\"You never plan anything.\"",
};
const PEACE: Record<El, string[]> = {
  fire: ["Tickets to something loud and fun. Let them pick.", "A spontaneous late-night ice cream run."],
  earth: ["Their exact food order, delivered, without asking.", "A cosy home plan: chai, snacks, a movie they chose."],
  air: ["A meme that's an inside joke only you two get.", "A long walk with no phones and a lot of talking."],
  water: ["A voice note saying the nice thing out loud.", "A playlist made just for them, first song is the apology."],
};

/** PAID decode: level meter, need, script, avoid, peace offering. */
export function buildDecode(k: KaleshResult, chips: ChipId[], seed: string) {
  const r = rng(seed + ":d");
  const pick = <T,>(arr: T[]) => arr[Math.floor(r() * arr.length)];
  const cat = category(k.cause) ?? "moon";
  const el = ELEMENTS[k.b.moon.sign_index % 4];
  const chip = chips[0] ?? null;
  return {
    level: k.level,
    levelLabel: levelLabel(k.level),
    need: `${pick(NEED[el])} ${CAT_NEED[cat]}`,
    needWhy: `Their Moon is in ${k.b.moon.rashi}, a ${el} sign. That's how they process feelings.`,
    say: [chip ? OPENER[chip] : null, SCRIPT[cat]].filter(Boolean) as string[],
    avoid: [...AVOID[cat], ...(chip ? [CHIP_AVOID[chip]] : [])],
    peace: pick(PEACE[el]),
    others: k.top.slice(1).map((c) => `${c.p1.planet} × ${c.p2.planet}`),
  };
}
export type DecodeReport = ReturnType<typeof buildDecode>;
