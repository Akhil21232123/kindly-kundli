/**
 * KALESH QUEST (PRD 6.1). Pure + deterministic: plan(seed, transits, chart) always gives the same
 * run, so the server re-derives everything from the submitted choice list (anti-cheat).
 * 6 steps through a day. ~33 scripted scenes; transit-gated scenes (Mercury retrograde → ex texts)
 * and modifiers that change odds; the player's chart tilts odds by element.
 * Choices that set a flag swap the NEXT step for a consequence scene (branching).
 */
import { rng } from "../copy";
import { elementOf, type Element } from "./archetype";
import { ord, type Transits } from "./forecast";

type Ctx = {
  mercRx: boolean; venusRx: boolean; marsRx: boolean; saturnRx: boolean;
  chandrashtama: boolean; sadeSati: boolean; marsHarsh: boolean; jupiterGood: boolean; venus7: boolean;
};
type C = { label: string; trait: Element; odds: number; gain: number; loss: number; good: string; bad: string; sets?: string };
type Scene = { id: string; slot: "morning" | "noon" | "evening" | "night" | "consequence"; time: string; text: string; when?: (c: Ctx) => boolean; tag?: string; choices: C[] };

const c = (label: string, trait: Element, odds: number, gain: number, loss: number, good: string, bad: string, sets?: string): C =>
  ({ label, trait, odds, gain, loss, good, bad, sets });

export const SCENES: Scene[] = [
  // ---------- MORNING ----------
  { id: "alarm", slot: "morning", time: "7:42 am", text: "Alarm #4 is ringing. Class starts in 20 minutes.", choices: [
    c("Snooze. Destiny can wait.", "Water", 0.35, 110, 90, "You wake up refreshed AND on time. Physics has no explanation.", "You wake up at 11:40. The group chat has 47 messages about you."),
    c("Jump up, 2-minute shower, run", "Fire", 0.7, 70, 40, "You make it with 30 seconds to spare. Legend.", "You run to the wrong building. Character development."),
    c("Join online from bed, camera off", "Air", 0.6, 60, 60, "Nobody notices. Peak efficiency.", "Prof: 'Let's hear from the student in bed.' Mic was on."),
  ] },
  { id: "mom_call", slot: "morning", time: "8:05 am", text: "Mummy calls: 'Beta, nashta kiya?'", choices: [
    c("Send a voice note with the full menu", "Earth", 0.8, 60, 30, "She is satisfied. You get a heart emoji. Rare.", "She replies 'only this much?' and sends a diet chart."),
    c("'Haan haan' and hang up", "Fire", 0.45, 50, 90, "Quick and clean. She's busy too.", "She calls back. Then calls your roommate. Then your roommate's mom."),
    c("Video call, show the breakfast", "Water", 0.7, 90, 40, "Wholesome. She screenshots it for the family group.", "Your breakfast is cold coffee and regret. Lecture incoming."),
  ] },
  { id: "roommate_milk", slot: "morning", time: "8:30 am", text: "Your roommate finished your milk again. The empty carton is back IN the fridge.", choices: [
    c("Passive-aggressive sticky note", "Air", 0.5, 70, 90, "They replace the milk AND add a sorry note. Growth.", "They reply with their own sticky note. It's on.", "note_war"),
    c("Talk it out over chai", "Water", 0.65, 100, 40, "Honest talk, chai made, peace restored.", "They say 'chill na' and you are not chill."),
    c("Drink their juice. Balance restored.", "Fire", 0.4, 120, 120, "Karmic justice. They don't even notice.", "They notice. Now it's a cold war.", "note_war"),
  ] },
  { id: "auto_fare", slot: "morning", time: "9:10 am", text: "The auto bhaiya quotes double fare because 'traffic hai'.", choices: [
    c("Bargain like your nani taught you", "Fire", 0.55, 90, 60, "You win. He respects you. Mutual nod.", "He drives off mid-sentence. Iconic for him, not you."),
    c("Book a cab app, wait 14 minutes", "Earth", 0.75, 50, 40, "The cab arrives. AC. Peace.", "Driver cancels at minute 13. Classic."),
    c("Walk. Cardio is free.", "Air", 0.6, 70, 50, "You discover a new chai tapri on the way. Blessed.", "It starts raining halfway. Of course it does."),
  ] },
  { id: "aux_cord", slot: "morning", time: "9:20 am", text: "Shared cab. Someone asks 'can I play my music?'", choices: [
    c("Defend your aux privileges", "Fire", 0.45, 100, 80, "Your playlist converts the whole cab. Fan club formed.", "They call your playlist 'giving 2016'. It hurts because it's true."),
    c("Let them choose, suffer quietly", "Earth", 0.8, 40, 30, "Their taste is surprisingly good. Who knew.", "It's 40 minutes of the same remix."),
    c("Suggest lo-fi for everyone", "Air", 0.7, 70, 40, "Diplomatic genius. Everyone vibes.", "Nobody likes lo-fi. You are alone in this."),
  ] },
  { id: "quick_call", slot: "morning", time: "9:45 am", when: (x) => x.mercRx, tag: "Mercury retrograde",
    text: "Mercury retrograde special: an email says 'Quick call?' No context. No agenda.", choices: [
    c("Reply 'Sure! What's it about?'", "Air", 0.65, 90, 50, "It's good news. You spiralled for nothing.", "Reply goes to the wrong thread. Mercury laughs."),
    c("Spiral for three hours first", "Water", 0.3, 60, 100, "You emotionally prepare for everything. It was about a stapler.", "Three hours later, you've drafted a resignation. It was about a stapler."),
    c("Call immediately, no fear", "Fire", 0.55, 110, 70, "Confidence detected. You get the thing.", "They weren't ready. Awkward silence: 11 seconds."),
  ] },
  { id: "shani_deadline", slot: "morning", time: "10:00 am", when: (x) => x.saturnRx || x.sadeSati, tag: "Saturn pressure",
    text: "Shani is testing you: the deadline just moved up by two days.", choices: [
    c("Break it into tiny tasks, start now", "Earth", 0.75, 110, 40, "Saturn respects discipline. You're ahead by lunch.", "Tiny tasks multiply. Now there are 46 tiny tasks."),
    c("Negotiate the deadline", "Air", 0.55, 100, 60, "You get one extra day and a compliment.", "They say 'let's discuss' and schedule a meeting about it.", "deadline_meeting"),
    c("All-nighter. We ride at dawn.", "Fire", 0.4, 130, 110, "Done by 3 am, glowing with chaos energy.", "4 am. You and the deadline are now in a situationship.", "all_nighter"),
  ] },
  { id: "group_project", slot: "morning", time: "10:30 am", text: "Group project: one member hasn't replied since August.", choices: [
    c("Do their part, silently seethe", "Earth", 0.8, 40, 30, "Done. You're the main character of this project.", "You did their part. They present it. You watch."),
    c("Tag them with a 'gentle reminder 🙂'", "Air", 0.55, 90, 70, "They reply in 4 minutes with their part. The 🙂 works.", "They react 👍 and vanish again."),
    c("Email the professor", "Fire", 0.35, 140, 120, "Professor reassigns marks fairly. Justice served.", "Professor replies-all. Now everyone is mad at you."),
  ] },
  // ---------- NOON ----------
  { id: "lunch_order", slot: "noon", time: "1:00 pm", text: "Team lunch: 9 people, 1 shared bill, 0 decisions.", choices: [
    c("Take charge: biryani for all", "Fire", 0.6, 110, 80, "Unanimous applause. Biryani unites humanity.", "Two people wanted 'something light'. Arguments ensue."),
    c("Say 'anything works for me'", "Water", 0.7, 40, 30, "Food arrives. You eat. Peace.", "Food arrives at 3 pm. Everyone is hangry."),
    c("Make a poll in the group", "Air", 0.6, 80, 60, "Democracy wins. Pizza wins.", "The poll ends in a tie. A second poll is created."),
  ] },
  { id: "queue_cut", slot: "noon", time: "1:20 pm", text: "Someone cuts the canteen queue right in front of you.", choices: [
    c("Call it out politely", "Air", 0.65, 90, 50, "They apologise and go back. Society heals.", "They pretend they can't hear you."),
    c("Loud sigh, say nothing", "Water", 0.5, 30, 40, "The aunty at the counter saw it and serves you first.", "Your sigh goes unnoticed. Your samosa goes to them."),
    c("Cut right back in front of them", "Fire", 0.3, 120, 130, "Bold. The queue cheers. Unclear why.", "Queue chaos. The canteen bhaiya bans you both for the day.", "queue_feud"),
  ] },
  { id: "upi_later", slot: "noon", time: "2:00 pm", text: "A friend says 'will UPI you later' for the third time this week.", choices: [
    c("Send a cute payment reminder", "Earth", 0.7, 80, 40, "Money received with a sorry sticker.", "They react 😂 and do nothing."),
    c("Drop a meme about debts in the group", "Air", 0.5, 100, 80, "Message received. And paid. With interest (a samosa).", "Three other people think the meme is about them."),
    c("Let it go. Karma collects.", "Water", 0.55, 60, 50, "They pay for your coffee tomorrow unprompted. Karma works.", "Karma is also on 'will pay later'."),
  ] },
  { id: "bestie_tea", slot: "noon", time: "2:30 pm", text: "Bestie texts: 'can I tell you something but don't react'.", choices: [
    c("Promise not to react", "Water", 0.6, 80, 60, "You stay calm. Trust level: platinum.", "You react. In capital letters."),
    c("Already reacting. Type 'WHAT'", "Fire", 0.45, 90, 80, "Your energy matches theirs. Best friends forever.", "They say 'forget it'. Now you'll never know."),
    c("Ask for the tl;dr", "Air", 0.65, 60, 40, "Efficient tea. Respect.", "The tl;dr is 9 voice notes."),
  ] },
  { id: "crush_story", slot: "noon", time: "3:00 pm", when: (x) => x.venusRx || x.venus7, tag: "Venus is loud",
    text: "Venus is stirring things: your crush posts a story from the café you both said you'd try.", choices: [
    c("Heart-react, stay classy", "Air", 0.55, 90, 60, "They reply 'we should go!' Plans: secured.", "Seen. No reply. Venus shrugs."),
    c("Post your own café story, 'healing era'", "Fire", 0.45, 110, 90, "They view it within 30 seconds. Game on.", "Your aunt comments 'who are you with beta?'"),
    c("Mute them and touch grass", "Earth", 0.75, 70, 30, "Grass touched. Peace achieved. Growth.", "The grass also has their story somehow."),
  ] },
  { id: "comment_war", slot: "noon", time: "3:15 pm", when: (x) => x.marsHarsh || x.marsRx, tag: "Mars is heated",
    text: "Mars is heated: someone in the comments says your favourite show is 'mid'.", choices: [
    c("Write a nine-paragraph reply", "Fire", 0.3, 140, 150, "Your essay goes viral. You win the internet today.", "They reply 'ok'. You lose. Mars gives no refunds."),
    c("Like their comment and leave", "Air", 0.75, 80, 30, "Maximum peace, minimum effort.", "They screenshot your like as 'agreement'."),
    c("Screenshot it for the group chat", "Water", 0.55, 70, 50, "Group chat roasts them for you. Teamwork.", "Group chat agrees with them. Betrayal."),
  ] },
  { id: "wifi_quiz", slot: "noon", time: "3:40 pm", text: "WiFi dies in the middle of your online quiz.", choices: [
    c("Hotspot from your 2% battery", "Fire", 0.45, 100, 90, "Submitted at 1%. Adrenaline unlocked.", "Phone dies at question 9 of 10."),
    c("Email screenshot proof immediately", "Earth", 0.75, 70, 40, "Re-test granted. Paperwork wins.", "Auto-reply: 'out of office till Monday'."),
    c("Accept fate, make Maggi", "Water", 0.5, 50, 50, "Quiz gets cancelled for everyone. Maggi was the right call.", "Quiz isn't cancelled. Maggi was still good."),
  ] },
  { id: "endless_meeting", slot: "noon", time: "4:00 pm", text: "The meeting that could've been an email enters hour two.", choices: [
    c("Suggest 'let's take this offline'", "Air", 0.6, 90, 50, "Meeting ends. You are a hero.", "They take it offline… with you, in another meeting."),
    c("Camera off, nap with eyes open", "Water", 0.5, 60, 80, "Undetected. Elite skill.", "'Any thoughts?' You have none."),
    c("Make a summary doc live", "Earth", 0.7, 80, 40, "Everyone loves the doc. You're promoted to 'doc person'.", "Now you're the doc person forever."),
  ] },
  // ---------- EVENING ----------
  { id: "relatives", slot: "evening", time: "7:30 pm", text: "Relatives at dinner: 'So, what are your future plans?'", choices: [
    c("Give a five-year plan, with slides", "Earth", 0.6, 100, 60, "Nods all around. Chacha asks for the PDF.", "Follow-up questions about the five-year plan's five-year plan."),
    c("Redirect: 'Chachi, this halwa is amazing'", "Air", 0.7, 80, 40, "Masterful redirect. Halwa discourse for 20 minutes.", "'You'll learn to make it after marriage na?' Oof."),
    c("Say 'content creator' with full confidence", "Fire", 0.4, 120, 100, "Your cousin asks for tips. You are now a mentor.", "Silence. A fork drops somewhere."),
  ] },
  { id: "weeknight_party", slot: "evening", time: "8:00 pm", text: "Flatmates want to host a party. At your place. On a Tuesday.", choices: [
    c("Host like a legend", "Fire", 0.5, 110, 100, "Best Tuesday of the year. Neighbours join in.", "Neighbours do not join in. Society WhatsApp group is activated."),
    c("Set ground rules and an end time", "Earth", 0.75, 80, 40, "Respectful fun. Done by 11. Adulting achieved.", "Nobody follows the rules. You become the house warden."),
    c("Sleep over at a friend's place", "Water", 0.6, 60, 40, "Peaceful sleep. Zero dishes.", "Your friend is ALSO hosting a party."),
  ] },
  { id: "ex_texts", slot: "evening", time: "10:58 pm", when: (x) => x.mercRx || x.venusRx || x.chandrashtama, tag: "Retrograde energy",
    text: "Late night. Your ex texts: 'hey… u up?'", choices: [
    c("Leave on delivered. Sleep like royalty.", "Earth", 0.7, 120, 40, "Peak self-respect. The stars applaud.", "You check your phone 14 times. Still, you didn't reply."),
    c("Reply 'who is this?'", "Air", 0.5, 140, 90, "Ice cold. Their ego is in the ICU.", "They reply with a full photo dump of memories."),
    c("Type a paragraph, delete, retype…", "Water", 0.3, 60, 150, "You delete it for good. Close one.", "You hit send. It's 11 paragraphs.", "ex_spiral"),
  ] },
  { id: "family_video", slot: "evening", time: "8:20 pm", text: "Your sibling posted an old video of you dancing on the family group.", choices: [
    c("Laugh it off, react 😂", "Water", 0.7, 80, 40, "Everyone loves it. Dadi forwards it with three hearts.", "It's now the family's WhatsApp DP."),
    c("Post THEIR old video in return", "Fire", 0.45, 110, 100, "Mutually assured destruction. Respect.", "Their video is even cuter. You lose.", "sibling_war"),
    c("Ask them nicely to delete it", "Air", 0.6, 60, 50, "Deleted. Sibling love exists.", "Deleted for them. Not for the 40 relatives who saw it."),
  ] },
  { id: "plans_cancelled", slot: "evening", time: "7:45 pm", text: "Friend cancels plans 20 minutes before. You're already ready.", choices: [
    c("Go solo, treat yourself", "Fire", 0.6, 100, 50, "Solo date. Best paneer tikka of your life.", "The restaurant is closed for a 'private event'."),
    c("Relieved. Pyjamas. Netflix.", "Water", 0.8, 70, 20, "Secretly the dream outcome.", "Netflix asks 'are you still watching?' Rude."),
    c("Guilt-trip them, lightly", "Air", 0.4, 80, 90, "They feel bad and buy you dinner tomorrow.", "They guilt-trip you back. You both feel bad."),
  ] },
  { id: "jupiter_news", slot: "evening", time: "6:30 pm", when: (x) => x.jupiterGood, tag: "Jupiter blessing",
    text: "Jupiter blessing: you just got shortlisted for something you applied to.", choices: [
    c("Tell everyone immediately", "Fire", 0.5, 110, 70, "Congratulations flood in. You feel famous.", "It was a mass email. Everyone got shortlisted."),
    c("Keep it lowkey till it's final", "Earth", 0.8, 90, 30, "Mature and mysterious. Jupiter approves.", "You burst after 20 minutes and tell your mom."),
    c("Tell only your bestie", "Water", 0.7, 100, 40, "They scream louder than you. Perfect.", "Bestie screenshots it to their bestie."),
  ] },
  { id: "wrong_order", slot: "evening", time: "9:15 pm", text: "Your food delivery arrives… it's someone else's order.", choices: [
    c("Raise a refund request", "Earth", 0.7, 80, 50, "Refund and a coupon. Capitalism, but kind.", "Chat support loops you for 40 minutes."),
    c("Eat it. The universe chose this.", "Fire", 0.5, 100, 90, "It's better than what you ordered. Fate.", "It has 47 green chillies. Fate."),
    c("Find the real owner", "Water", 0.55, 90, 50, "It's your neighbour. Snacks exchanged. New friend.", "They already ate YOUR order."),
  ] },
  { id: "trip_chat", slot: "evening", time: "10:00 pm", text: "Group trip chat: 14 people, 0 dates fixed, 300 messages.", choices: [
    c("Make the Google Sheet", "Earth", 0.65, 90, 50, "The sheet works. You are the trip's CEO.", "Nobody fills the sheet. You fill the sheet."),
    c("Announce: 'Dates are final, no changes'", "Fire", 0.45, 120, 90, "Shockingly, everyone agrees.", "Half the group leaves. Trip is now 'Goa with 3 people'."),
    c("Mute group, show up wherever", "Air", 0.55, 70, 60, "Chaos-proof strategy. Goa vibes anyway.", "You show up at the wrong Goa beach."),
  ] },
  // ---------- NIGHT ----------
  { id: "one_am_assignment", slot: "night", time: "1:00 am", text: "It's 1 am. The assignment is due at 9.", choices: [
    c("Lock in. Lo-fi on.", "Earth", 0.65, 110, 70, "Done by 3. Proud and slightly unhinged.", "You make a beautiful title page. Then fall asleep."),
    c("Sleep now, wake at 5", "Water", 0.45, 100, 110, "You wake at 5 like a monk. Submitted by 8.", "You wake at 8:52."),
    c("Ask the group chat for 'reference'", "Air", 0.55, 80, 80, "Someone shares notes. Group project redemption.", "Everyone else is also asking for 'reference'."),
  ] },
  { id: "doomscroll", slot: "night", time: "12:15 am", text: "You open Instagram 'for two minutes'.", choices: [
    c("Set a 10-minute timer", "Earth", 0.7, 90, 40, "Timer respected. Sleep achieved.", "You snooze the timer five times."),
    c("Doomscroll to rock bottom", "Water", 0.3, 60, 110, "You find a reel that genuinely changes your life.", "It's 3 am and you know everything about a stranger's wedding."),
    c("Post a cryptic story instead", "Fire", 0.45, 100, 90, "Three people reply 'u ok?'. Validation unlocked.", "Your mom replies 'u ok?'"),
  ] },
  { id: "moon_8th_night", slot: "night", time: "11:30 pm", when: (x) => x.chandrashtama, tag: "Chandrashtama",
    text: "The Moon is 8th from yours tonight. Everything feels personal. Even the weather app.", choices: [
    c("Journal it out", "Water", 0.75, 100, 30, "Three pages later, you feel brand new.", "Your journal entry turns into a rant. Still, it helped."),
    c("Start a debate in the family group", "Fire", 0.2, 150, 150, "You win the debate. Historic.", "The debate is now about you."),
    c("Sleep early. Tomorrow is a new Moon sign.", "Earth", 0.8, 90, 20, "Best sleep of the week. Smart move.", "Mosquito. One mosquito. All night."),
  ] },
  { id: "bestie_crush_q", slot: "night", time: "11:50 pm", text: "Your bestie's crush DMs you: 'is your friend single?'", choices: [
    c("Screenshot to bestie instantly", "Fire", 0.6, 110, 70, "Bestie screams. Matchmaker badge unlocked.", "You accidentally send it to the crush."),
    c("Play it cool: 'why do you ask?'", "Air", 0.6, 100, 60, "Information gathered. Spy mode.", "They reply 'nvm' and disappear."),
    c("Stay out of it", "Earth", 0.75, 60, 30, "Drama-free. Your sleep thanks you.", "Bestie finds out you knew. Betrayal arc."),
  ] },
  { id: "midnight_snack", slot: "night", time: "12:40 am", text: "Midnight hunger. The kitchen is dark. Your flatmate's leftovers are right there.", choices: [
    c("Make your own Maggi", "Earth", 0.75, 80, 30, "Two-minute Maggi in 6 minutes. Perfect.", "Gas cylinder ends mid-boil."),
    c("Eat the leftovers, replace tomorrow", "Fire", 0.45, 100, 100, "Replaced by 10 am. Nobody knows.", "Flatmate wakes up for water. Eye contact."),
    c("Order something, split with flatmate", "Water", 0.65, 100, 50, "Midnight bonding unlocked.", "Delivery takes 75 minutes. You both fall asleep."),
  ] },
  // ---------- CONSEQUENCES (replace the next step when a flag is set) ----------
  { id: "note_war", slot: "consequence", time: "Later", text: "Sticky-note war, round two. There are now six notes. One is laminated.", choices: [
    c("Surrender with a peace offering (milk)", "Water", 0.75, 90, 30, "Peace treaty signed in chai.", "They read it as weakness. Note #7 arrives."),
    c("Escalate: a printed A4 notice", "Fire", 0.3, 130, 140, "They frame it. Respect earned.", "The landlord sees it. Everyone is in trouble."),
  ] },
  { id: "queue_feud", slot: "consequence", time: "Later", text: "The queue-cutter is in your next class. They brought friends.", choices: [
    c("Offer them a samosa. Truce.", "Water", 0.7, 100, 40, "Samosa diplomacy works every time.", "They take the samosa. No truce."),
    c("Pretend nothing happened", "Air", 0.55, 70, 70, "Everyone moves on. Adults, finally.", "They pretend you don't exist. Frosty semester."),
  ] },
  { id: "ex_spiral", slot: "consequence", time: "Midnight", text: "The 11-paragraph text was delivered. They replied: 'haha ok'.", choices: [
    c("Block, archive, touch grass tomorrow", "Earth", 0.7, 110, 50, "Closure. Self-made. Iconic.", "You unblock at 2 am to check their last seen."),
    c("Send a voice note explaining the text", "Water", 0.15, 120, 160, "Against all odds, it actually lands.", "You are now a voice note in their friend group's chat."),
  ] },
  { id: "sibling_war", slot: "consequence", time: "Later", text: "Mummy has entered the family group. Typing…", choices: [
    c("Apologise to everyone first", "Water", 0.7, 100, 40, "Mummy praises your maturity. Sibling sulks.", "Mummy: 'both of you are grounded'. You're 22."),
    c("Post a third, even older video", "Fire", 0.25, 140, 150, "The family declares you the winner.", "It's a video of Mummy. Dangerous move."),
  ] },
  { id: "deadline_meeting", slot: "consequence", time: "Later", text: "There is now a meeting to discuss the deadline negotiation.", choices: [
    c("Bring a one-slide proposal", "Earth", 0.7, 100, 40, "Deadline extended. Everyone loves the slide.", "They want 'a few more slides'."),
    c("Wing it with charm", "Air", 0.45, 110, 80, "Charm works. Extension granted.", "Charm does not work on calendars."),
  ] },
  { id: "all_nighter", slot: "consequence", time: "4:30 am", text: "All-nighter, hour 9. The birds are awake. So are you, technically.", choices: [
    c("Power nap 20 minutes", "Water", 0.6, 100, 60, "You wake up a new person. Submit with confidence.", "20 minutes became 4 hours."),
    c("Third coffee. Push through.", "Fire", 0.5, 110, 90, "Submitted. Vibrating at a new frequency.", "You submit the file named 'final_final_v3_REAL'. Wrong one."),
  ] },
];

const BY_ID = Object.fromEntries(SCENES.map((s) => [s.id, s]));
const STEP_SLOTS = ["morning", "morning", "noon", "noon", "evening", "night"] as const;
export const STEPS = STEP_SLOTS.length;
export const START_SCORE = 500;

export type QuestChart = { moon: number; sun: number | null; lagna: number | null } | null;
export type Modifier = { label: string; detail: string };

const house = (from: number, to: number) => ((to - from + 12) % 12) + 1;

function ctxOf(t: Transits, chart: QuestChart): Ctx {
  const p = t.planets, m = chart?.moon ?? null;
  const h = (k: string) => (m === null ? 0 : house(m, p[k].sign_index));
  return {
    mercRx: p.Mercury.retrograde, venusRx: p.Venus.retrograde, marsRx: p.Mars.retrograde, saturnRx: p.Saturn.retrograde,
    chandrashtama: h("Moon") === 8, sadeSati: [12, 1, 2].includes(h("Saturn")),
    marsHarsh: [1, 4, 7, 8, 12].includes(h("Mars")), jupiterGood: [2, 5, 7, 9, 11].includes(h("Jupiter")), venus7: h("Venus") === 7,
  };
}

/** Odds adjustments, as data so the UI can show "why". */
function tilts(t: Transits, chart: QuestChart) {
  const x = ctxOf(t, chart);
  const mods: { label: string; detail: string; apply: (ch: C) => number }[] = [];
  if (chart) {
    const me = elementOf(chart.moon);
    mods.push({ label: `Your ${me} Moon`, detail: `${me} choices +15% odds`, apply: (ch) => (ch.trait === me ? 0.15 : 0) });
    if (chart.lagna !== null) { const le = elementOf(chart.lagna); mods.push({ label: `Your ${le} Lagna`, detail: `${le} choices +5%`, apply: (ch) => (ch.trait === le ? 0.05 : 0) }); }
    if (chart.sun !== null) { const se = elementOf(chart.sun); mods.push({ label: `Your ${se} Sun`, detail: `${se} choices +5%`, apply: (ch) => (ch.trait === se ? 0.05 : 0) }); }
  }
  if (x.mercRx) mods.push({ label: "Mercury retrograde", detail: "Air (talking) choices −10%", apply: (ch) => (ch.trait === "Air" ? -0.1 : 0) });
  if (x.marsHarsh) mods.push({ label: `Mars ${ord(house(chart!.moon, t.planets.Mars.sign_index))} from your Moon`, detail: "Fire choices −10%", apply: (ch) => (ch.trait === "Fire" ? -0.1 : 0) });
  if (x.chandrashtama) mods.push({ label: "Chandrashtama", detail: "Everything −8%", apply: () => -0.08 });
  if (x.jupiterGood) mods.push({ label: "Jupiter protects you", detail: "Everything +5%", apply: () => 0.05 });
  if (x.saturnRx) mods.push({ label: "Saturn retrograde", detail: "Earth (discipline) choices +5%", apply: (ch) => (ch.trait === "Earth" ? 0.05 : 0) });
  return { ctx: x, mods };
}

export type PlanChoice = { label: string; trait: Element; odds: number; good: boolean; text: string; delta: number; sets?: string };
export type PlanScene = { id: string; time: string; text: string; tag?: string; choices: PlanChoice[] };
export type Plan = { day: string; seedHint: string; steps: { main: string; scenes: Record<string, PlanScene> }[]; modifiers: Modifier[] };

function resolveScene(s: Scene, seed: string, step: number, mods: ReturnType<typeof tilts>["mods"]): PlanScene {
  return {
    id: s.id, time: s.time, text: s.text, tag: s.tag,
    choices: s.choices.map((ch, i) => {
      const odds = Math.max(0.1, Math.min(0.9, ch.odds + mods.reduce((a, m) => a + m.apply(ch), 0)));
      const good = rng(`${seed}:${step}:${s.id}:${i}`)() < odds;
      return { label: ch.label, trait: ch.trait, odds: Math.round(odds * 100), good, text: good ? ch.good : ch.bad, delta: good ? ch.gain : -ch.loss, sets: ch.sets };
    }),
  };
}

export function makePlan(seed: string, day: string, t: Transits, chart: QuestChart): Plan {
  const r = rng(seed + ":plan");
  const { ctx, mods } = tilts(t, chart);
  const used = new Set<string>();
  const steps: Plan["steps"] = [];
  STEP_SLOTS.forEach((slot, i) => {
    const pool = SCENES.filter((s) => s.slot === slot && !used.has(s.id));
    const gated = pool.filter((s) => s.when?.(ctx));
    const plain = pool.filter((s) => !s.when);
    const from = gated.length && r() < 0.75 ? gated : plain;
    const s = from[Math.floor(r() * from.length)];
    used.add(s.id);
    const scenes: Record<string, PlanScene> = { [s.id]: resolveScene(s, seed, i, mods) };
    if (i > 0) {
      // any flag the previous step could set → its consequence scene is possible here
      for (const prev of Object.values(steps[i - 1].scenes))
        for (const ch of prev.choices) if (ch.sets && BY_ID[ch.sets]) scenes[ch.sets] = resolveScene(BY_ID[ch.sets], seed, i, mods);
    }
    steps.push({ main: s.id, scenes });
  });
  return { day, seedHint: seed.split(":").pop()!, steps, modifiers: mods.map(({ label, detail }) => ({ label, detail })) };
}

/** Which scene is shown at each step for a given choice list. */
export function sceneAt(plan: Plan, choices: number[], step: number): PlanScene {
  const st = plan.steps[step];
  if (step > 0) {
    const prev = sceneAt(plan, choices, step - 1);
    const flag = prev.choices[choices[step - 1]]?.sets;
    if (flag && st.scenes[flag]) return st.scenes[flag];
  }
  return st.scenes[st.main];
}

const TITLES: [number, string, string][] = [
  [850, "Peace Pandit", "Zen so strong the planets took notes."],
  [700, "Chill Chanakya", "Strategic. Calm. Slightly smug."],
  [550, "Vibe Diplomat", "Survived the day with most friendships intact."],
  [400, "Drama Intern", "Learning the ropes of chaos. Promising."],
  [250, "Kalesh Consultant", "Professional-grade chaos. Billing hourly."],
  [0, "Certified Kalesh Starter", "Walked in, chose violence, left a legend."],
];
export const titleFor = (score: number) => { const t = TITLES.find(([min]) => score >= min)!; return { title: t[1], blurb: t[2] }; };

/** Server-side scoring. Returns null if the choice list is not a valid path through this plan. */
export function scoreRun(plan: Plan, choices: unknown): { score: number; title: string; blurb: string; path: string[] } | null {
  if (!Array.isArray(choices) || choices.length !== STEPS) return null;
  if (!choices.every((x) => Number.isInteger(x) && x >= 0)) return null;
  let score = START_SCORE;
  const path: string[] = [];
  for (let i = 0; i < STEPS; i++) {
    const s = sceneAt(plan, choices as number[], i);
    const ch = s.choices[(choices as number[])[i]];
    if (!ch) return null;
    score += ch.delta;
    path.push(s.id);
  }
  score = Math.max(0, Math.min(1000, score));
  return { score, ...titleFor(score), path };
}
