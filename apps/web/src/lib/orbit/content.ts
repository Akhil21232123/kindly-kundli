/** Last Orbit content shared by client and server: signs, cosmetics, titles, missions, narrator, names. */

export const SIGNS = [
  ["Aries", "♈"], ["Taurus", "♉"], ["Gemini", "♊"], ["Cancer", "♋"], ["Leo", "♌"], ["Virgo", "♍"],
  ["Libra", "♎"], ["Scorpio", "♏"], ["Sagittarius", "♐"], ["Capricorn", "♑"], ["Aquarius", "♒"], ["Pisces", "♓"],
] as const;
export const signName = (i: number | null | undefined) => (i == null ? null : SIGNS[i]?.[0] ?? null);
export const signEmoji = (i: number | null | undefined) => (i == null ? "🪐" : SIGNS[i]?.[1] ?? "🪐");
export const signIndex = (name: string | null | undefined) => {
  const i = SIGNS.findIndex(([n]) => n.toLowerCase() === (name ?? "").toLowerCase());
  return i < 0 ? null : i;
};
/** Sign colour: cosmetic trail tint only. Never changes difficulty. */
export const SIGN_HUE = [8, 140, 50, 200, 35, 95, 320, 345, 270, 25, 185, 230];

// ---------- lifetime aggregates (computed server-side from runs) ----------
export type Lifetime = {
  runs: number; dailyRuns: number; maxScore: number; maxSeconds: number; maxNearRun: number;
  totalRages: number; totalSmashed: number; codex: number; streak: number; chaiDeaths: number;
};

// ---------- cosmetics (earned by play; paid ones are "coming soon", never randomized for money) ----------
export type Slot = "hat" | "trail" | "skin";
export type Cosmetic = { id: string; slot: Slot; name: string; how: string; rule?: (l: Lifetime) => boolean; crate?: boolean; paid?: boolean };
export const COSMETICS: Cosmetic[] = [
  { id: "hat:none", slot: "hat", name: "No hat", how: "Default" },
  { id: "hat:cap", slot: "hat", name: "Backwards cap", how: "Play 5 runs", rule: (l) => l.runs >= 5 },
  { id: "hat:party", slot: "hat", name: "Party cone", how: "3-day survival streak", rule: (l) => l.streak >= 3 },
  { id: "hat:shades", slot: "hat", name: "Shades", how: "8 near-misses in one run", rule: (l) => l.maxNearRun >= 8 },
  { id: "hat:crown", slot: "hat", name: "Crown", how: "Score 1,000 in one run", rule: (l) => l.maxScore >= 1000 },
  { id: "hat:headphones", slot: "hat", name: "Lofi headphones", how: "Mission crate drop", crate: true },
  { id: "hat:helmet", slot: "hat", name: "Astro helmet", how: "Coming soon", paid: true },
  { id: "trail:none", slot: "trail", name: "Plain trail", how: "Default" },
  { id: "trail:sign", slot: "trail", name: "Sign colours", how: "Pick your sun sign", rule: () => true },
  { id: "trail:sparkle", slot: "trail", name: "Sparkle", how: "Survive 30 seconds", rule: (l) => l.maxSeconds >= 30 },
  { id: "trail:fire", slot: "trail", name: "Rage fire", how: "Trigger Cosmic Rage 5 times", rule: (l) => l.totalRages >= 5 },
  { id: "trail:rainbow", slot: "trail", name: "Rainbow", how: "7-day survival streak", rule: (l) => l.streak >= 7 },
  { id: "trail:steam", slot: "trail", name: "Chai steam", how: "Mission crate drop", crate: true },
  { id: "trail:neon", slot: "trail", name: "Neon comet", how: "Coming soon", paid: true },
  { id: "skin:classic", slot: "skin", name: "Doomed classic", how: "Default" },
  { id: "skin:ice", slot: "skin", name: "Ice planet", how: "Discover 20 obituaries", rule: (l) => l.codex >= 20 },
  { id: "skin:lava", slot: "skin", name: "Lava planet", how: "Survive 60 seconds", rule: (l) => l.maxSeconds >= 60 },
  { id: "skin:disco", slot: "skin", name: "Disco planet", how: "Mission crate drop", crate: true },
  { id: "skin:galaxy", slot: "skin", name: "Galaxy brain", how: "Coming soon", paid: true },
];
export const DEFAULT_EQUIP = { hat: "hat:none", trail: "trail:none", skin: "skin:classic" } as const;
export const isDefaultItem = (id: string) => (Object.values(DEFAULT_EQUIP) as string[]).includes(id);

export type Title = { id: string; name: string; how: string; rule: (l: Lifetime) => boolean };
export const TITLES: Title[] = [
  { id: "title:rookie", name: "Space Rookie", how: "Play a run", rule: (l) => l.runs >= 1 },
  { id: "title:rock_dodger", name: "Rock Dodger", how: "Survive 20 seconds", rule: (l) => l.maxSeconds >= 20 },
  { id: "title:near_miss", name: "Near-Miss Ninja", how: "10 near-misses in one run", rule: (l) => l.maxNearRun >= 10 },
  { id: "title:chai_casualty", name: "Chai Casualty", how: "Get taken out by a chai cup", rule: (l) => l.chaiDeaths >= 1 },
  { id: "title:rage", name: "Rage Machine", how: "Smash 25 debris in Cosmic Rage", rule: (l) => l.totalSmashed >= 25 },
  { id: "title:prepper", name: "Doomsday Prepper", how: "7-day survival streak", rule: (l) => l.streak >= 7 },
  { id: "title:regular", name: "Daily Doomer", how: "Play 20 Daily Doomsday runs", rule: (l) => l.dailyRuns >= 20 },
  { id: "title:cockroach", name: "Cosmic Cockroach", how: "Survive 60 seconds", rule: (l) => l.maxSeconds >= 60 },
  { id: "title:historian", name: "Obituary Historian", how: "Discover 60 obituaries", rule: (l) => l.codex >= 60 },
];

// ---------- daily missions (same 3 for everyone, picked from the IST date) ----------
export type DayAgg = { runs: number; dailyRuns: number; maxSeconds: number; maxScore: number; near: number; smashed: number; crates: number; rages: number; flips: number };
export type Mission = { id: string; label: string; target: number; value: (a: DayAgg) => number };
export const MISSION_POOL: Mission[] = [
  { id: "survive20", label: "Survive 20 seconds in one run", target: 20, value: (a) => Math.floor(a.maxSeconds) },
  { id: "survive35", label: "Survive 35 seconds in one run", target: 35, value: (a) => Math.floor(a.maxSeconds) },
  { id: "near6", label: "Get 6 near-misses", target: 6, value: (a) => a.near },
  { id: "near12", label: "Get 12 near-misses", target: 12, value: (a) => a.near },
  { id: "rage1", label: "Trigger Cosmic Rage", target: 1, value: (a) => a.rages },
  { id: "smash5", label: "Smash 5 debris during Rage", target: 5, value: (a) => a.smashed },
  { id: "crate2", label: "Open 2 mystery crates", target: 2, value: (a) => a.crates },
  { id: "score400", label: "Score 400 in one run", target: 400, value: (a) => a.maxScore },
  { id: "runs5", label: "Play 5 runs", target: 5, value: (a) => a.runs },
  { id: "flips80", label: "Flip 80 times", target: 80, value: (a) => a.flips },
  { id: "daily1", label: "Play today's Daily Doomsday", target: 1, value: (a) => a.dailyRuns },
];
function h32(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
export function missionsFor(day: string): Mission[] {
  const pool = MISSION_POOL.filter((m) => m.id !== "daily1");
  const out: Mission[] = [MISSION_POOL.find((m) => m.id === "daily1")!];
  let h = h32("missions:" + day);
  while (out.length < 3) {
    const m = pool[h % pool.length];
    // never two missions of the same family (survive20 + survive35)
    if (!out.some((o) => o.id.replace(/\d+/, "") === m.id.replace(/\d+/, ""))) out.push(m);
    h = Math.imul(h ^ (h >>> 13), 2246822507) >>> 0;
  }
  return out;
}
/** Mission crate odds, shown in the UI. Free reward for playing; nothing here is ever sold. */
export const CRATE_ODDS = [
  { id: "freeze", label: "Streak Freeze", p: 0.4 },
  { id: "cosmetic", label: "Crate-only cosmetic", p: 0.35 },
  { id: "coins", label: "5 Karma Coins", p: 0.25 },
] as const;

// ---------- narrator ----------
export type NarratorIn = {
  score: number; seconds: number; pb: number; flips: number; near: number; smashed: number; rages: number;
  quickDeaths: number; runsThisSession: number; sign: number | null; killer: string | null;
};
const SIGN_QUIP: string[] = [
  "Aries energy: charged in, did not check for rocks.",
  "Taurus took it slow. The rock did not.",
  "Gemini flipped. Then flipped again. Then argued with itself.",
  "Cancer is now emotionally attached to that rock.",
  "Leo died, but looked iconic doing it.",
  "Virgo has 14 notes on what went wrong.",
  "Libra couldn't decide which way to go. Hence.",
  "Scorpio will remember this rock. Forever.",
  "Sagittarius was distracted by a cool-looking comet.",
  "Capricorn treated it like a 9-to-5. Clocked out early.",
  "Aquarius says the debris was a social construct.",
  "Pisces was daydreaming. Peacefully. Then not.",
];
export function narrator(n: NarratorIn): string {
  const lines: string[] = [];
  if (n.seconds < 3) lines.push("That was less a run and more a cameo.");
  else if (n.quickDeaths >= 3) lines.push("Okay, deep breath. Warm-up mode is on for a bit. Unranked, no shame.");
  if (n.pb > 0 && n.score > n.pb) lines.push("NEW PERSONAL BEST. The planet is still doomed but you are thriving.");
  if (n.flips === 0 && n.seconds > 4) lines.push("Zero flips. Bold strategy: just vibing into the void.");
  if (n.flips > n.seconds * 4 && n.seconds > 5) lines.push("You flipped like you were refreshing an exam result.");
  if (n.rages > 0 && n.smashed >= 3) lines.push(`Cosmic Rage smashed ${n.smashed}. Saturn has anger issues and we support it.`);
  else if (n.near >= 6) lines.push(`${n.near} near-misses. You like living on the edge. Literally.`);
  if (n.killer === "chai") lines.push("Taken out by chai. Saturn would want it this way.");
  if (n.seconds >= 60) lines.push("A full minute. Cockroaches are taking notes.");
  else if (n.seconds >= 30) lines.push("30+ seconds. Main character behaviour.");
  if (n.runsThisSession >= 10) lines.push("Run number " + n.runsThisSession + ". 'Bas ek aur' energy detected.");
  if (n.sign != null && lines.length < 2) lines.push(SIGN_QUIP[n.sign]);
  if (!lines.length) lines.push(n.score < 150 ? "Warm-up done. The real run starts now." : "Respectable. The rocks are mildly concerned.");
  return lines[(n.runsThisSession + n.flips) % lines.length];
}

// ---------- display names ----------
const BAD = [
  "fuck", "fuk", "shit", "bitch", "cunt", "dick", "pussy", "slut", "whore", "nigg", "fag", "rape", "porn", "sex", "nazi", "hitler",
  "chutiy", "chodu", "bhenc", "behenc", "bsdk", "bhosd", "madarc", "maderc", "gandu", "gaand", "lund", "lauda", "loda", "randi", "harami",
  "kamina", "mc", "bc", "tatti", "chamar", "bhangi", "kike", "paki", "retard", "admin", "astroapocalypse",
];
export function cleanName(raw: unknown): { ok: true; name: string } | { ok: false; error: string } {
  if (typeof raw !== "string") return { ok: false, error: "Name kya hai?" };
  const name = raw.trim().replace(/\s+/g, " ");
  if (name.length < 3 || name.length > 16) return { ok: false, error: "3 to 16 characters please." };
  if (!/^[A-Za-z0-9_. ]+$/.test(name)) return { ok: false, error: "Letters, numbers, _ and . only." };
  const flat = name.toLowerCase().replace(/[0134578@$]/g, (c) => ({ "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "8": "b", "@": "a", "$": "s" })[c] ?? c).replace(/[^a-z]/g, "");
  const words = name.toLowerCase().split(/[^a-z0-9]+/);
  for (const b of BAD) {
    if (b.length <= 2 ? words.includes(b) : flat.includes(b)) return { ok: false, error: "Keep it clean. The planet has kids watching." };
  }
  return { ok: true, name };
}
