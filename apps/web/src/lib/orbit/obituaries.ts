/**
 * 120 death obituaries for Last Orbit. Tagged common / rare / legendary and optionally by what
 * killed you. Pure data + a deterministic picker shared by client and server (the server's pick is
 * the one that counts for the Obituary Codex).
 *
 * House rules: roast the situation, never the player. No caste, religion, body, appearance or slurs.
 */
import type { Kind } from "./sim";

export type Rarity = "common" | "rare" | "legendary";
export type Obit = { id: number; rarity: Rarity; kind: Kind | "any"; text: string };

const RAW: [Rarity, Kind | "any", string][] = [
  // ---------- common: any (36) ----------
  ["common", "any", "Here lies Saturn. Survived 4.5 billion years, did not survive you."],
  ["common", "any", "Saturn left the chat. The chai was still hot."],
  ["common", "any", "Cause of death: vibes were off by one pixel."],
  ["common", "any", "Saturn tried to flip. Saturn flipped the wrong way. Classic Saturn."],
  ["common", "any", "Gone too soon. Like your weekend plans."],
  ["common", "any", "In loving memory of a planet that just wanted to sip in peace."],
  ["common", "any", "RIP. Status: seen, not dodged."],
  ["common", "any", "Saturn has been removed from the group 'Solar System'."],
  ["common", "any", "Survived by one chai cup and zero regrets. Okay, some regrets."],
  ["common", "any", "Last words: 'bas ek aur round'."],
  ["common", "any", "Death by overconfidence. Very relatable."],
  ["common", "any", "Saturn didn't die. Saturn just went offline. Permanently."],
  ["common", "any", "The orbit was a circle. Your decisions were not."],
  ["common", "any", "Cosmic HR has marked Saturn as 'on leave'. Forever."],
  ["common", "any", "Saturn's ring is now on OLX. Lightly used."],
  ["common", "any", "Plot twist: the debris was the main character."],
  ["common", "any", "Saturn ghosted the universe. The universe ghosted back. With rocks."],
  ["common", "any", "One tap too late. Story of every crush, honestly."],
  ["common", "any", "Saturn's chai went cold. So did Saturn."],
  ["common", "any", "Error 404: survival not found."],
  ["common", "any", "Funeral at 6. Chai and samosa will be served."],
  ["common", "any", "Saturn asked the universe for a sign. It sent a rock."],
  ["common", "any", "You had one job. Technically two directions. Still."],
  ["common", "any", "Saturn's last Insta story: a blurry rock. 3 views."],
  ["common", "any", "Mercury isn't even retrograde. This one is on you."],
  ["common", "any", "Saturn is now a ring with no planet. Very minimalist."],
  ["common", "any", "The doctor said 'avoid stress'. The doctor did not mention meteors."],
  ["common", "any", "Saturn pressed 'skip intro' on life. Too far."],
  ["common", "any", "Cause of death: main character syndrome in a debris field."],
  ["common", "any", "Saturn had a 5-year plan. It lasted 5 seconds of panic."],
  ["common", "any", "Kundli said 'difficult phase'. Kundli was right."],
  ["common", "any", "Saturn will be remembered as 'that guy with the ring'."],
  ["common", "any", "Respawning in 3... 2... chai break first."],
  ["common", "any", "Thoughts and prayers to the chai cup, honestly the real victim."],
  ["common", "any", "Saturn's sade sati arrived in a single afternoon."],
  ["common", "any", "Not a skill issue. Okay, slightly a skill issue."],
  // ---------- common: by killer (36) ----------
  ["common", "rock", "Killed by a rock. Not even a cool rock. A regular, basic rock."],
  ["common", "rock", "A rock did this. A ROCK. It doesn't even have a brain."],
  ["common", "rock", "Saturn vs Rock: rock wins, as rocks historically do."],
  ["common", "rock", "Hit by a rock moving at the speed of a Monday."],
  ["common", "rock", "The rock was slow. Saturn was slower. Emotionally."],
  ["common", "rock", "Rock solid evidence that Saturn should have flipped."],
  ["common", "comet", "A comet said 'excuse me' at 200 km/s. Saturn did not excuse."],
  ["common", "comet", "Speed ran by a comet. Any% Saturn deletion."],
  ["common", "comet", "The comet had a tail. Saturn had no plan."],
  ["common", "comet", "Comet came in like a Bangalore auto: no indicator."],
  ["common", "comet", "That comet had somewhere to be. Through Saturn, apparently."],
  ["common", "comet", "Comet: 1. Reflexes: buffering."],
  ["common", "zigzag", "Zigzag junk zigged. Saturn zagged into it."],
  ["common", "zigzag", "Taken out by space junk doing a reel transition."],
  ["common", "zigzag", "The junk wiggled. Saturn trusted it. Mistake."],
  ["common", "zigzag", "Cause of death: unpredictable scrap metal with commitment issues."],
  ["common", "zigzag", "That junk had more moves than Saturn at a sangeet."],
  ["common", "zigzag", "Zigzag debris: the ex of space objects. Never goes straight."],
  ["common", "toaster", "Killed by a flying toaster. Breakfast won."],
  ["common", "toaster", "A toaster from space. Toasted. Saturn, that is."],
  ["common", "toaster", "Who sent a toaster into orbit? Nobody knows. Saturn knows now."],
  ["common", "toaster", "The toaster popped. Saturn dropped."],
  ["common", "toaster", "Bread status: golden. Saturn status: gone."],
  ["common", "toaster", "Lost to a kitchen appliance in deep space. Mummy would be disappointed."],
  ["common", "satellite", "Rogue satellite. Zero signal, full damage."],
  ["common", "satellite", "Killed by a satellite that was supposed to fix your WiFi."],
  ["common", "satellite", "The satellite was buffering. So was Saturn's brain."],
  ["common", "satellite", "Cause of death: unauthorized space hardware with no brakes."],
  ["common", "satellite", "A satellite that lost its job took Saturn with it."],
  ["common", "satellite", "Saturn got 5G'd. Fully."],
  ["common", "chai", "Killed by a chai cup. Ironic. Hydrated, though."],
  ["common", "chai", "Saturn finally got a second cup of chai. Directly in the face."],
  ["common", "chai", "The kulhad came back for revenge."],
  ["common", "chai", "Death by chai. Honestly, a good way to go."],
  ["common", "chai", "That chai cup was ek dum kadak. Too kadak."],
  ["common", "chai", "Saturn asked for 'cutting'. The universe cut."],
  // ---------- rare (36) ----------
  ["rare", "any", "Saturn's last search: 'how to orbit without dying'. No results."],
  ["rare", "any", "The planet survived. Saturn did not. Who's the doomed one now."],
  ["rare", "any", "Saturn's Spotify Wrapped: 100% 'Sad Lofi for Doomed Planets'."],
  ["rare", "any", "They'll make a Netflix doc. Title: 'Flip Happens'."],
  ["rare", "any", "Saturn's horoscope today said 'avoid sudden movements'. Saturn moved suddenly."],
  ["rare", "any", "Cause of death: reading this obituary instead of playing. Wait."],
  ["rare", "any", "Saturn ascended. Not spiritually. Physically. In pieces."],
  ["rare", "any", "Mom's group chat already has a forward about this."],
  ["rare", "any", "Saturn's last LinkedIn post: 'Excited to announce I've been hit'."],
  ["rare", "any", "NASA called. They want their disaster footage back."],
  ["rare", "any", "Saturn rage-quit life. The universe accepted the resignation."],
  ["rare", "any", "Probability of dying here was low. Saturn loves a challenge."],
  ["rare", "any", "Saturn put 'flip' on the to-do list. Never ticked it."],
  ["rare", "any", "Breaking news: local planet shocked to discover debris is solid."],
  ["rare", "any", "Saturn's ring has filed for custody of the chai."],
  ["rare", "any", "In the multiverse, one Saturn dodged that. It wasn't this one."],
  ["rare", "any", "Even Pluto is laughing. And Pluto isn't even a planet anymore."],
  ["rare", "any", "Saturn's sun sign: Aries. Saturn's moon sign: Absolutely Not."],
  ["rare", "rock", "A rock older than dinosaurs finally found its purpose."],
  ["rare", "rock", "The rock had been travelling for a million years just for this. Respect, honestly."],
  ["rare", "rock", "Saturn got rocked. Not in the fun concert way."],
  ["rare", "comet", "The comet will appear again in 76 years. Saturn will not."],
  ["rare", "comet", "Wish upon a comet, they said. Saturn wished to not be hit by it."],
  ["rare", "comet", "Comet speed: illegal. Saturn's reaction: legal but useless."],
  ["rare", "zigzag", "The junk zigzagged so hard it got a dance reality show offer."],
  ["rare", "zigzag", "Space junk doing the Nagin dance. Saturn charmed, then flattened."],
  ["rare", "zigzag", "Saturn predicted the zig. Saturn forgot about the zag."],
  ["rare", "toaster", "The toaster was not plugged in. It still destroyed Saturn."],
  ["rare", "toaster", "A toaster in space is a sign. The sign said 'flip, idiot'."],
  ["rare", "toaster", "Saturn got toasted harder than a Delhi winter roast session."],
  ["rare", "satellite", "The satellite was tracking your screen time. It saw this coming."],
  ["rare", "satellite", "Hit by an abandoned satellite. Even it had better orbit discipline."],
  ["rare", "satellite", "Satellite's last ping: 'found Saturn'. Literally."],
  ["rare", "chai", "Two chais walked into an orbit. Only one left. It wasn't Saturn's."],
  ["rare", "chai", "Saturn spilled the chai. The chai spilled Saturn."],
  ["rare", "chai", "Chai pe charcha became chai pe crash."],
  // ---------- legendary (12) ----------
  ["legendary", "any", "Saturn didn't lose. Saturn just discovered 47 new ways to stay home."],
  ["legendary", "any", "Scientists will name this crater after you. It's shaped like a bad decision."],
  ["legendary", "any", "Saturn's final words, transmitted to Earth: 'kal se pakka gym'."],
  ["legendary", "any", "The universe paused. Somewhere, a black hole slow-clapped."],
  ["legendary", "any", "Achievement unlocked: became the cautionary tale in other planets' bedtime stories."],
  ["legendary", "any", "Saturn now lives rent-free in the asteroid belt. Literally scattered."],
  ["legendary", "rock", "The rock has asked for your autograph. It is a big fan of your death."],
  ["legendary", "comet", "The comet tweeted 'sorry bro' and kept going. Iconic."],
  ["legendary", "zigzag", "The junk took a victory lap. It zigzagged that too."],
  ["legendary", "toaster", "The toaster made one perfect slice of toast. Then it made history."],
  ["legendary", "satellite", "The satellite beamed this crash live to 3 billion phones. Trending #1."],
  ["legendary", "chai", "Killed by a chai cup during a chai break. Full circle. The orbit approves."],
];

export const OBITUARIES: Obit[] = RAW.map(([rarity, kind, text], i) => ({ id: i + 1, rarity, kind, text }));
export const OBIT_COUNT = OBITUARIES.length; // 120
export const obitById = (id: number) => OBITUARIES[id - 1] ?? null;
export const RARITY_ODDS = { common: 0.76, rare: 0.2, legendary: 0.04 } as const;

function hash32(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
}

/** Deterministic: same run (seed + death tick + flips) gives the same obituary on client and server. */
export function pickObituary(seed: string, ticks: number, flips: number, killer: Kind | null): Obit {
  const h = hash32(`${seed}|${ticks}|${flips}`);
  const roll = (h % 10000) / 10000;
  const rarity: Rarity = roll < RARITY_ODDS.legendary ? "legendary" : roll < RARITY_ODDS.legendary + RARITY_ODDS.rare ? "rare" : "common";
  // Killer-specific lines half the time (when available), otherwise generic.
  const own = OBITUARIES.filter((o) => o.rarity === rarity && o.kind === killer);
  const any = OBITUARIES.filter((o) => o.rarity === rarity && o.kind === "any");
  const pool = own.length && (h >>> 20) % 2 === 0 ? own : any;
  return pool[(h >>> 8) % pool.length];
}
