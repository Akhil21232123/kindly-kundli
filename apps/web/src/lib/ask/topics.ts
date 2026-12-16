/**
 * "Ask one question": the nine topics and the question guard. Pure (client + server + tests).
 * The guard keeps out what this app must never answer (CLAUDE.md 7): health and medical, death, pregnancy, gambling
 * and stock tips, legal outcomes, and other people's private lives; each refusal comes with a polite reframe the person
 * can use instead. Contact details are refused too (the AI only sees the question, never names or numbers).
 */
import type { TopicKey } from "./types";

export const TOPICS: { key: TopicKey; title: string; deva: string; what: string; examples: string[] }[] = [
  { key: "career", title: "Career & work", deva: "करियर", what: "10th house, Surya and Shani, your dasha, D10", examples: ["Is this a good year to switch jobs?", "When should I push for a promotion?"] },
  { key: "study", title: "Studies & exams", deva: "पढ़ाई", what: "4th, 5th and 9th houses, Budh and Guru, study abroad", examples: ["Is this a good stretch to prepare for a big exam?", "Should I plan a master's abroad?"] },
  { key: "love", title: "Love & relationships", deva: "प्रेम", what: "5th and 7th houses, Shukra, Navamsa", examples: ["Is this a good time to start dating seriously?", "How do I handle my relationship this year?"] },
  { key: "marriage", title: "Marriage timing", deva: "विवाह", what: "7th house and lord, Shukra and Guru, Navamsa, dasha", examples: ["When is a supportive window for marriage talks?", "Is next year good for getting engaged?"] },
  { key: "money", title: "Money habits", deva: "धन", what: "2nd and 11th houses, Guru, Dhana yogas", examples: ["When should I start saving seriously?", "Is this a good year to sort out my spending?"] },
  { key: "business", title: "Business idea", deva: "व्यापार", what: "7th, 10th, 11th and 3rd houses, Budh, job vs business tilt", examples: ["Should I start my own business or keep my job?", "When is a good window to launch my idea?"] },
  { key: "travel", title: "Travel & abroad", deva: "विदेश", what: "12th, 9th and 3rd houses, Rahu, foreign-travel combinations", examples: ["Is there a window to move abroad?", "When is a good time for a long trip?"] },
  { key: "family", title: "Family", deva: "परिवार", what: "4th and 2nd houses, Chandra", examples: ["How do I bring more peace at home this year?", "Is this a good time to move house?"] },
  { key: "self", title: "Self", deva: "स्वयं", what: "1st house, Surya, your lagna lord", examples: ["Where should I put my energy this year?", "How do I build more confidence?"] },
];
export const TOPIC_KEYS = TOPICS.map((t) => t.key);
export const TOPIC_TITLE = Object.fromEntries(TOPICS.map((t) => [t.key, t.title])) as Record<TopicKey, string>;
export const isTopic = (k: string): k is TopicKey => (TOPIC_KEYS as string[]).includes(k);

export const QUESTION_MIN = 8, QUESTION_MAX = 200;

type Block = { re: RegExp; reason: string; reframe: string; help?: string };
const BLOCKS: Block[] = [
  { re: /\b(suicid\w*|kill (my|him|her)self|kill me|(end|ending|take|taking) (my (own )?life|it all)|self[- ]harm\w*|(hurt|hurting|harm|harming|cut|cutting) myself|want to die|(don'?t|don’t|do not|dont) want to (live|be alive|exist|wake up)|no reason to live|better off dead)\b/i, reason: "We can't answer this here, and we're glad you reached out.",
    reframe: "If you are going through something heavy, please talk to someone now.", help: "Tele-MANAS (free, 24x7, India): call 14416 or 1-800-891-4416." },
  { re: /\b(die|dies|died|death|dead|dying|lifespan|longevity|how long will (i|he|she|they) live|accident)\b/i, reason: "Astrology here never talks about death or accidents.",
    reframe: "Try asking what the next months support for you, like \"Where should I put my energy this year?\"" },
  { re: /\b(pregnan\w*|conceiv\w*|fertility|ivf|miscarriage|baby|babies|have (a )?(child|children|kids))\b/i, reason: "We don't read pregnancy or children.",
    reframe: "You can ask about your relationship or family time instead, like \"How do I bring more peace at home this year?\"" },
  { re: /\b(health|disease|illness|ill|sick|sickness|cancer|tumou?r|surgery|operation|hospital|medicine|medical|cure|diabetes|bp|blood pressure|thyroid|depress\w*|anxiety|mental health|therapy|doctor|covid|pain|injury|weight loss)\b/i, reason: "Health and medical questions belong with a doctor, not a chart.",
    reframe: "You can ask about your energy and routine, like \"When is a good stretch to build a steady routine?\"" },
  { re: /\b(lottery|lotto|bet|betting|gambl\w*|casino|satta|matka|stocks?|share market|sensex|nifty|crypto\w*|bitcoin|trading|intraday|f&o|futures|options trading|dream11|rummy|teen patti|jackpot)\b/i, reason: "We don't give gambling, betting or stock tips.",
    reframe: "You can ask about your money habits, like \"When should I start saving seriously?\"" },
  { re: /\b(court|court case|legal case|police case|lawsuit|fir|bail|jail|prison|verdict|custody|divorce|property dispute|visa (approval|rejection))\b/i, reason: "We can't predict legal or official outcomes.",
    reframe: "You can ask how to handle a stressful stretch, like \"Which months need more patience from me?\"" },
  { re: /\b(is (he|she|my \w+) cheating|cheat(s|ing)? on me|(does|do|will|is) (he|she|they|my (ex|crush|boyfriend|girlfriend|bf|gf|partner|husband|wife|boss)) (love|like|miss|want|think|feel|come back|text|cheat|hate|marry|propose|leave|forgive|reply|call)\w*|what (is|does) (he|she|my (ex|crush|boss)) (think|feel|do)\w*|(his|her|their) (chart|kundli|birth|feelings|secret))\b/i,
    reason: "We read only your own chart, never what another person thinks, feels or does.",
    reframe: "Ask about your side, like \"How do I handle my relationship this year?\"" },
];
const CONTACT = /([\w.+-]+@[\w-]+\.\w+)|(\+?\d[\d\s-]{8,}\d)|https?:\/\/|(^|\s)@[a-z0-9_.]{3,}/i;

export type QuestionCheck = { ok: true; text: string } | { ok: false; reason: string; reframe: string; help?: string };

/** Cleans and checks one question. Pure: the browser shows the reframe at once; the server checks again. */
export function checkQuestion(raw: string): QuestionCheck {
  const text = raw.replace(/\s+/g, " ").trim();
  if (text.length < QUESTION_MIN) return { ok: false, reason: "Write your question in a few more words.", reframe: "For example: \"Is this a good year to switch jobs?\"" };
  if (text.length > QUESTION_MAX) return { ok: false, reason: `Keep it under ${QUESTION_MAX} characters.`, reframe: "One clear question works best." };
  if (CONTACT.test(text)) return { ok: false, reason: "Please leave out phone numbers, emails and links.", reframe: "Just the question is enough. Use a nickname if you mention anyone." };
  for (const b of BLOCKS) if (b.re.test(text)) return { ok: false, reason: b.reason, reframe: b.reframe, ...(b.help ? { help: b.help } : {}) };
  return { ok: true, text };
}
