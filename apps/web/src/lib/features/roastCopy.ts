/**
 * Rashi Roast template bank (PRD 5.5). Every line is picked from COMPUTED chart facts:
 * western sun sign, moon rashi, moon nakshatra, lagna and Mars element. Nothing here does astrology.
 * Deterministic per roast id. Rules: roast habits and vibes only. No caste, religion, body,
 * appearance, slurs, health, money or marriage-outcome claims. Spicy = cheeky, never cruel.
 */
import type { Chart } from "@/lib/astro";
import { rng } from "@/lib/copy";

export type Intensity = "mild" | "medium" | "spicy";
export const INTENSITIES: Intensity[] = ["mild", "medium", "spicy"];
export const INTENSITY_LABEL: Record<Intensity, string> = { mild: "Mild 🌶", medium: "Medium 🌶🌶", spicy: "Spicy 🌶🌶🌶" };

type Bank = Record<Intensity, string[]>;

// ---------- Sun sign (western): the identity Gen Z already posts about ----------
export const SUN_LINES: Record<string, Bank> = {
  Aries: {
    mild: ["Replies before reading the full message. Every time.", "Starts a new hobby every Monday. Peak energy, zero sequels.", "Competitive about who finishes chai first.", "Has never once waited for the lift to come down."],
    medium: ["Starts fights to feel something, finishes none of them.", "Texts 'k' and means 'I will now go to war'.", "Treats every group project like a solo boss fight.", "Apologises fast, re-offends faster."],
    spicy: ["Your patience has the battery life of a 2015 phone.", "Would argue with Google Maps and take the wrong turn out of pride.", "Main character, zero rehearsal, full confidence, no script.", "Speedruns every situationship and then asks why it ended at level 2."],
  },
  Taurus: {
    mild: ["Comfort is a personality. So is the same café order since 2019.", "Will not be rushed. Not by you, not by the Uber driver.", "Says 'five more minutes' and means a full nap cycle.", "Loyal to people, playlists and one specific pillow."],
    medium: ["Will forgive you. Will never let you touch their fries again.", "Stubborn like a 2G connection in a basement.", "Changing their mind needs a government approval process.", "Has strong opinions about which biscuit goes with which chai."],
    spicy: ["You don't hold grudges, you hold them in a fixed deposit with interest.", "You call it 'grounded'. Everyone else calls it 'won't move'.", "Your love language is food and your hate language is sharing it.", "You've cancelled plans to stay home and do absolutely nothing, with conviction."],
  },
  Gemini: {
    mild: ["Has 14 tabs open in the brain and a song playing in all of them.", "Can talk to a wall and the wall would leave with a new hobby.", "Starts three conversations, finishes one, mostly.", "Knows a little bit about everything and a lot about everyone."],
    medium: ["Has 14 personalities and all of them are typing...", "Will tell you a secret about your secret.", "Replies in 0.2 seconds or 3 business days. No in-between.", "Changes opinions faster than Instagram changes the algorithm."],
    spicy: ["Your attention span lost a fight to a reel about a cat. Then to another cat.", "You don't gossip, you 'share updates for awareness'.", "You'd debate yourself and still lose the argument.", "Every group chat has you on mute and also needs you to keep it alive."],
  },
  Cancer: {
    mild: ["Remembers everyone's birthday and how they felt that day.", "Feeds people as a form of emotional support.", "Has a playlist for every mood, and a mood for every playlist.", "Will adopt your problems like they're stray kittens."],
    medium: ["Cries at reels, holds grudges since 2016.", "Says 'I'm fine' in a tone that needs subtitles.", "Screenshots the chat 'just for memories'. Sure.", "Takes things personally, including the weather."],
    spicy: ["Your mood swings have a monthly subscription and no cancel button.", "You've rewatched an old chat at 2 am like it's a Netflix original.", "You mother everyone and then get passive-aggressive when they don't call.", "Your feelings have feelings, and they're all in the group chat."],
  },
  Leo: {
    mild: ["Lights up every room and checks if anyone noticed.", "Hypes friends like a personal marketing agency.", "Generous with compliments, expects some back, as a treat.", "Takes 40 photos to post one candid."],
    medium: ["Main character energy, side character punctuality.", "Needs applause for drinking water.", "Turns every story into a story about themselves.", "Has a signature pose. And a backup pose."],
    spicy: ["You don't enter a room, you do a soft launch.", "Your ego has its own Instagram account and more followers than you.", "You'd fake a busy schedule just to be begged to come.", "You say 'it's not about me' and then it is, every single time."],
  },
  Virgo: {
    mild: ["Has a colour-coded calendar for a free weekend.", "Fixes everyone's typos, quietly, internally.", "Reads the full terms and conditions. Has notes.", "Cleans when stressed. Is always cleaning."],
    medium: ["Has a Notes app list titled 'things you did wrong'.", "Will fix your life and then invoice you emotionally.", "Says 'it's fine' while mentally redoing the whole plan.", "Overthinks a 'k' for three business days."],
    spicy: ["You don't give advice, you file performance reviews.", "Your inner critic has an inner critic, and both are fact-checking this roast.", "You'd reorganise a friend's fridge at their own party.", "You can spot one wrong comma from across the room and zero red flags in your DMs."],
  },
  Libra: {
    mild: ["Can see every side. Can choose none of them.", "Makes the group chat feel like a cute café.", "Will spend 20 minutes picking a filter and call it art.", "Agrees with everyone in the room, separately."],
    medium: ["Can't pick a restaurant, can pick a fight with your outfit choice.", "Avoids conflict by creating three new ones.", "Says 'I don't mind' and minds a lot.", "Takes a vote on everything, then ignores the result."],
    spicy: ["Your indecision has its own Google Calendar invite.", "You flirt as a reflex and act surprised when it works.", "You'd rather ghost than have one awkward conversation.", "You keep the peace so hard that everyone else does the fighting for you."],
  },
  Scorpio: {
    mild: ["Notices everything. Says nothing. Remembers forever.", "Gives the best advice in the worst tone.", "Loyal to the end, mysterious about the start.", "Their 'hmm' has three hidden meanings."],
    medium: ["Has watched your stories from a finsta. Twice.", "Forgives, never forgets, keeps receipts in 4K.", "Asks 'who's that?' about a like from 2021.", "Trust is earned in years and lost in one seen-zoned message."],
    spicy: ["You do background checks on people you haven't even met yet.", "Your silent treatment has seasons and a spin-off.", "You've done more investigation than a true-crime podcast.", "You don't get even, you get a whole case file."],
  },
  Sagittarius: {
    mild: ["Says yes to every plan, shows up to half of them.", "Has a travel reel for every mood.", "Turns a quick coffee into a four-hour philosophy talk.", "Their honesty comes with no packaging."],
    medium: ["Leaves you on read but posts from Goa.", "Commitment issues, but make it travel content.", "Gives brutally honest feedback nobody asked for.", "Plans a trip in a day, cancels it in an hour."],
    spicy: ["You treat feelings like a hostel: check in, check out, leave a review.", "You call it 'free-spirited'. Your friends call it 'unreachable'.", "Your 'I'll call you back' is a myth passed down through generations.", "You'd book a trek to avoid one serious conversation."],
  },
  Capricorn: {
    mild: ["Has a 5-year plan and a backup 5-year plan.", "Relaxes by making a to-do list about relaxing.", "Shows love by sending you job postings.", "Was born 35 years old, emotionally."],
    medium: ["Treats dates like quarterly reviews.", "Has a 5-year plan and you are a line item.", "Says 'let's catch up' and sends a calendar invite.", "Rests only when the laptop dies."],
    spicy: ["Your idea of fun is a spreadsheet with conditional formatting.", "You've LinkedIn-stalked your own friends for networking.", "You'd schedule a breakdown for after the deadline.", "Your vacation has KPIs."],
  },
  Aquarius: {
    mild: ["Thinks in ideas, talks in tangents.", "Friends with everyone, close to like two people.", "Has an opinion about the future of everything.", "Unbothered, mostly by your texts."],
    medium: ["Emotionally available on Tuesdays, 3 to 3:15 pm.", "Too unique to reply like a normal person.", "Will debate you about feelings instead of having them.", "Disappears for a week and returns with a theory."],
    spicy: ["You treat emotions like a software update: later, maybe never.", "You're not mysterious, you just forgot to reply.", "You'd rather save the world than text back one person.", "You call yourself 'different' in the exact same way everyone does."],
  },
  Pisces: {
    mild: ["Lives in a playlist. Pays rent in vibes.", "Daydreams with full background music.", "Feels everyone's feelings, including the barista's.", "Will cry at an ad and call it 'art'."],
    medium: ["Falls in love with the idea of you, then the idea of someone else.", "Has a parallel life running in their head at all times.", "Says 'it's a sign' about a parking spot.", "Sends memes instead of answering questions."],
    spicy: ["Your boundaries are watercolour: pretty, blurry, gone in the rain.", "You romanticise red flags as 'just a different colour'.", "You've planned a whole future with someone who replied 'haha'.", "Reality called. You let it go to voicemail and wrote a poem about it."],
  },
};

// ---------- Moon rashi (Vedic): the emotional self, "who you are when the WiFi is off" ----------
export const MOON_LINES: Record<string, Bank> = {
  Mesha: { mild: ["Moon in Mesha: feelings arrive fast and leave faster.", "Moon in Mesha: gets over things before you finish apologising."], medium: ["Moon in Mesha: feelings arrive like Swiggy: fast, hot, slightly wrong order.", "Moon in Mesha: angry for 5 minutes, hungry for 50."], spicy: ["Moon in Mesha: your emotional range is 'fine' to 'FIGHT ME' with no buffering.", "Moon in Mesha: you'd storm out of your own surprise party."] },
  Vrishabha: { mild: ["Moon in Vrishabha: calm, cosy, needs snacks to process.", "Moon in Vrishabha: emotionally stable as long as dinner is on time."], medium: ["Moon in Vrishabha: comfort is the love language. Comfort and paneer.", "Moon in Vrishabha: sulks quietly and expensively."], spicy: ["Moon in Vrishabha: you'd forgive a betrayal faster than a cold pizza.", "Moon in Vrishabha: your comfort zone has a lease and you're never moving out."] },
  Mithuna: { mild: ["Moon in Mithuna: processes feelings by talking them out. All of them.", "Moon in Mithuna: needs a chat, a meme and a voice note to feel better."], medium: ["Moon in Mithuna: processes emotions by talking. To everyone. Except you.", "Moon in Mithuna: overthinks in two languages."], spicy: ["Moon in Mithuna: you'd intellectualise a breakup into a podcast episode.", "Moon in Mithuna: your feelings have 12 drafts and zero sent messages."] },
  Karka: { mild: ["Moon in Karka: the Moon is home here, and so are you, always.", "Moon in Karka: feeds people to show they care."], medium: ["Moon in Karka: the Moon is literally home here. So are the mood swings.", "Moon in Karka: remembers how you made them feel in 2017. In detail."], spicy: ["Moon in Karka: your emotional baggage needs a trolley and a porter.", "Moon in Karka: you'd cry at a reunion of people you never liked."] },
  Simha: { mild: ["Moon in Simha: needs to feel seen, and honestly, fair.", "Moon in Simha: warm, generous, a little dramatic about it."], medium: ["Moon in Simha: needs to feel special. Daily. With proof.", "Moon in Simha: sulks loudly so everyone can help."], spicy: ["Moon in Simha: your feelings need a stage, lights and a standing ovation.", "Moon in Simha: you'd turn a minor inconvenience into a three-act play."] },
  Kanya: { mild: ["Moon in Kanya: shows care through helpful little fixes.", "Moon in Kanya: worries for everyone, efficiently."], medium: ["Moon in Kanya: shows love by correcting your grammar.", "Moon in Kanya: anxiety, but organised into folders."], spicy: ["Moon in Kanya: you critique your own feelings before having them.", "Moon in Kanya: you'd proofread a love letter and send back edits."] },
  Tula: { mild: ["Moon in Tula: needs harmony, aesthetic, and nobody yelling.", "Moon in Tula: feels better after a nice playlist and a fair outcome."], medium: ["Moon in Tula: wants peace so badly they'll start a war for it.", "Moon in Tula: hates conflict, loves discussing conflict."], spicy: ["Moon in Tula: you'd stay in a bad plan just to avoid saying 'no'.", "Moon in Tula: your mood depends on the vibe of the last person who texted."] },
  Vrishchika: { mild: ["Moon in Vrishchika: deep feelings, private settings.", "Moon in Vrishchika: trusts slowly, loves fully."], medium: ["Moon in Vrishchika: feels everything at 200%, shows 0%.", "Moon in Vrishchika: one wrong word and you're in the archive."], spicy: ["Moon in Vrishchika: your trust issues have trust issues.", "Moon in Vrishchika: you'd rather plot than talk, and the plot is detailed."] },
  Dhanu: { mild: ["Moon in Dhanu: emotional support is a long drive and a bad joke.", "Moon in Dhanu: optimistic to a slightly unreasonable degree."], medium: ["Moon in Dhanu: deals with feelings by booking a trip.", "Moon in Dhanu: says 'it'll work out' and leaves the room."], spicy: ["Moon in Dhanu: your coping mechanism has a boarding pass.", "Moon in Dhanu: you'd turn a sad moment into a philosophy lecture nobody asked for."] },
  Makara: { mild: ["Moon in Makara: feelings handled privately and professionally.", "Moon in Makara: steady, serious, secretly soft."], medium: ["Moon in Makara: feelings? Scheduled for after the deadline.", "Moon in Makara: shows love by fixing your resume."], spicy: ["Moon in Makara: you'd put 'cry' in your calendar and then reschedule it.", "Moon in Makara: your emotional availability needs a formal application."] },
  Kumbha: { mild: ["Moon in Kumbha: needs space, ideas and good WiFi.", "Moon in Kumbha: cares about humanity, slightly less about texting back."], medium: ["Moon in Kumbha: emotionally detached, intellectually attached, spiritually on airplane mode.", "Moon in Kumbha: will help a stranger and forget a friend's birthday."], spicy: ["Moon in Kumbha: you treat feelings like a beta feature you're still testing.", "Moon in Kumbha: you'd explain your own heartbreak like a TED talk."] },
  Meena: { mild: ["Moon in Meena: absorbs everyone's mood like a sponge with WiFi.", "Moon in Meena: kind, dreamy, a little bit in another dimension."], medium: ["Moon in Meena: cries at songs in languages they don't speak.", "Moon in Meena: forgives everyone, including people who didn't apologise."], spicy: ["Moon in Meena: your boundaries left the chat years ago.", "Moon in Meena: you'd give your last samosa to someone who ghosted you."] },
};

// ---------- Nakshatra modifier (birth star of the Moon) ----------
export const NAK_LINES: Record<string, string> = {
  Ashwini: "Ashwini star: fastest reply in the west, slowest to think it through.",
  Bharani: "Bharani star: carries every responsibility and every grudge, with equal energy.",
  Krittika: "Krittika star: the knife is the honesty. Sharp, quick, occasionally unnecessary.",
  Rohini: "Rohini star: charming enough to get away with being late. Again.",
  Mrigashira: "Mrigashira star: always searching. For meaning, for snacks, for the charger.",
  Ardra: "Ardra star: storms first, rainbow later, no forecast available.",
  Punarvasu: "Punarvasu star: bounces back from everything, including bad decisions they will repeat.",
  Pushya: "Pushya star: the group's emotional caretaker, slightly controlling about it.",
  Ashlesha: "Ashlesha star: reads people like a book, and annotates the margins.",
  Magha: "Magha star: royal energy. Expects the throne, settles for the window seat.",
  "Purva Phalguni": "Purva Phalguni star: the party planner who needs three days to recover.",
  "Uttara Phalguni": "Uttara Phalguni star: reliable friend, unreliable at saying no.",
  Hasta: "Hasta star: can fix anything with their hands except their sleep schedule.",
  Chitra: "Chitra star: everything has to look good, including the excuse.",
  Swati: "Swati star: independent like the wind, and just as hard to pin down for plans.",
  Vishakha: "Vishakha star: goal-oriented. Will win the argument and lose the friend for a week.",
  Anuradha: "Anuradha star: loyal to the bone, devoted to the group chat.",
  Jyeshtha: "Jyeshtha star: eldest-sibling energy, whether or not they are one.",
  Mula: "Mula star: gets to the root of things. Also digs up stuff better left buried.",
  "Purva Ashadha": "Purva Ashadha star: undefeated in arguments, undefeated in overconfidence.",
  "Uttara Ashadha": "Uttara Ashadha star: wins slowly, quietly and then mentions it forever.",
  Shravana: "Shravana star: listens to everything. Remembers it at the worst possible time.",
  Dhanishta: "Dhanishta star: has rhythm, has plans, has zero chill about either.",
  Shatabhisha: "Shatabhisha star: a hundred healers, zero replies.",
  "Purva Bhadrapada": "Purva Bhadrapada star: intense about everything, including breakfast.",
  "Uttara Bhadrapada": "Uttara Bhadrapada star: deep, calm, and asleep by 10 with no explanation.",
  Revati: "Revati star: gentle soul, guides everyone home, forgets their own keys.",
};

// ---------- Lagna (rising sign): first impression ----------
export const LAGNA_LINES: Record<string, string> = {
  Aries: "Aries rising: first impression? A loud entry and a strong opinion within 4 minutes.",
  Taurus: "Taurus rising: looks calm, is actually calculating where the snacks are.",
  Gemini: "Gemini rising: met you once, already has a nickname for you and your cousin.",
  Cancer: "Cancer rising: seems shy, will be mothering you by the second meeting.",
  Leo: "Leo rising: walks in like the background music started on its own.",
  Virgo: "Virgo rising: first impression is 'so put together'. Inside: 47 open tabs.",
  Libra: "Libra rising: everyone's friend in 10 minutes, nobody's decision maker ever.",
  Scorpio: "Scorpio rising: the stare says 'I know'. Nobody knows what they know.",
  Sagittarius: "Sagittarius rising: arrives late with a great story about why.",
  Capricorn: "Capricorn rising: looks like the manager even at a birthday party.",
  Aquarius: "Aquarius rising: friendly, slightly alien, has a take on everything.",
  Pisces: "Pisces rising: soft vibe, distant eyes, currently in a different universe.",
};

// ---------- Mars element: how they fight ----------
const MARS_LINES: Record<string, Bank> = {
  fire: { mild: ["Mars in a fire sign: fights fast, forgives fast.", "Mars in a fire sign: competitive about board games, unfortunately."], medium: ["Mars in a fire sign: wins arguments by volume, not logic.", "Mars in a fire sign: says 'calm down' while being the least calm."], spicy: ["Mars in a fire sign: your temper has no loading screen.", "Mars in a fire sign: you'd fight the referee in a friendly match."] },
  earth: { mild: ["Mars in an earth sign: slow to anger, impossible to rush.", "Mars in an earth sign: fights with a plan and a deadline."], medium: ["Mars in an earth sign: silent treatment, but with a structured timeline.", "Mars in an earth sign: never yells, just stops doing your favours."], spicy: ["Mars in an earth sign: you win fights by out-waiting everyone, like a tortoise with a grudge.", "Mars in an earth sign: you'd fight dirty with a spreadsheet of past mistakes."] },
  air: { mild: ["Mars in an air sign: argues in long, well-structured paragraphs.", "Mars in an air sign: fights with words, makes up with memes."], medium: ["Mars in an air sign: wins arguments on technicalities and loses friends on tone.", "Mars in an air sign: 'I'm just saying' is a warning, not a phrase."], spicy: ["Mars in an air sign: you'd send a 12-slide deck titled 'Why I'm right'.", "Mars in an air sign: your sarcasm should come with a safety warning."] },
  water: { mild: ["Mars in a water sign: avoids fights, then feels them for a week.", "Mars in a water sign: anger comes out as a sad song on the story."], medium: ["Mars in a water sign: passive-aggressive with excellent timing.", "Mars in a water sign: 'it's okay' means it is absolutely not okay."], spicy: ["Mars in a water sign: you don't fight, you haunt.", "Mars in a water sign: you'd post a cryptic quote and wait for the right person to ask."] },
};

// ---------- Archetype title: moon element adjective + sun sign noun ----------
const SUN_NOUN: Record<string, string> = {
  Aries: "Speedrunner", Taurus: "Snack Guardian", Gemini: "Group Chat Admin", Cancer: "Emotional Archivist",
  Leo: "Main Character", Virgo: "Spreadsheet Saint", Libra: "Professional Fence-Sitter", Scorpio: "Private Investigator",
  Sagittarius: "Runaway Philosopher", Capricorn: "CEO of Nothing Fun", Aquarius: "Airplane-Mode Genius", Pisces: "Daydream Director",
};
const MOON_ADJ: Record<string, Record<Intensity, string>> = {
  fire: { mild: "Sparkly", medium: "Overheated", spicy: "Absolutely Feral" },
  earth: { mild: "Cosy", medium: "Stubborn", spicy: "Fully Unbudging" },
  air: { mild: "Chatty", medium: "Overthinking", spicy: "Chronically Online" },
  water: { mild: "Soft", medium: "Dramatic", spicy: "Emotionally Extra" },
};

const ELEMENTS = ["fire", "earth", "air", "water"] as const;
const el = (signIdx: number) => ELEMENTS[signIdx % 4];
const pickN = <T,>(r: () => number, arr: T[]) => arr[Math.floor(r() * arr.length)];

/** FREE: one sun-sign line at the chosen intensity. */
export function freeLine(c: Chart, intensity: Intensity, seed: string) {
  return pickN(rng(seed + ":free"), SUN_LINES[c.sun_sign_western]?.[intensity] ?? ["Unreadable. Even the stars gave up."]);
}

export type RoastPack = { title: string; lines: { label: string; text: string }[] };

/** PAID: archetype title + 5 lines (sun, moon, nakshatra, lagna or 2nd moon, Mars). */
export function buildPack(c: Chart, intensity: Intensity, seed: string): RoastPack {
  const r = rng(seed + ":pack");
  const free = freeLine(c, intensity, seed);
  const mars = c.planets.find((p) => p.planet === "Mars")!;
  const moonBank = MOON_LINES[c.moon.rashi]?.[intensity] ?? [];
  const moon1 = pickN(r, moonBank);
  const lines = [
    { label: `☀️ ${c.sun_sign_western} sun`, text: free },
    { label: `🌙 ${c.moon.rashi} moon`, text: moon1 },
    { label: `✨ ${c.moon.nakshatra}`, text: NAK_LINES[c.moon.nakshatra] ?? "Your birth star refused to comment." },
    c.lagna
      ? { label: `⬆️ ${c.lagna.sign} lagna`, text: LAGNA_LINES[c.lagna.sign] }
      : { label: `🌙 ${c.moon.rashi} moon, again`, text: moonBank.find((l) => l !== moon1) ?? moon1 },
    { label: `🔥 Mars in ${mars.sign}`, text: pickN(r, MARS_LINES[el(mars.sign_index)][intensity]) },
  ];
  const title = `The ${MOON_ADJ[el(c.moon.sign_index)][intensity]} ${SUN_NOUN[c.sun_sign_western] ?? "Mystery"}`;
  return { title, lines };
}
