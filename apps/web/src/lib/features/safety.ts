/**
 * Safety + moderation for the paid features (PRD 5.4, 5.5, 10).
 * - detectCrisis: abuse / violence / threats / self-harm / suicide / stalking-monitoring in the
 *   Kalesh Decoder context line (English + common Hinglish). If it fires we STOP: no jokes,
 *   no charge, no row stored, just a calm message with helplines.
 * - cleanNick / cleanCopy: filter lists for nicknames and any LLM-rewritten copy.
 * Pure functions, safe on client and server.
 */

export type CrisisKind = "self_harm" | "violence" | "monitoring";

const norm = (s: string) =>
  " " + s.toLowerCase()
    .replace(/[0@]/g, "o").replace(/[1!|]/g, "i").replace(/3/g, "e").replace(/\$/g, "s")
    .replace(/[^a-zऀ-ॿ\s]/g, " ").replace(/\s+/g, " ").trim() + " ";

// Each entry is a regex source matched against the normalised text (word-ish boundaries via spaces).
const SELF_HARM = [
  "suicid\\w*", "kill (my ?self|myself)", "kms", "end (my|it all|my life)", "want to die", "wanna die", "wish i (was|were) dead",
  "don ?t want to (live|be alive|exist)", "no reason to live", "self ?harm\\w*", "cut(ting)? my ?self", "hurt(ing)? my ?self",
  "overdose", "hang my ?self", "jump (off|from)", "better off without me", "not worth living",
  // Hinglish
  "mar ?ja(unga|ungi|na hai|na chahta|na chahti|aun|u|o|a)?", "mar kyu nahi (jata|jati)", "go die", "marna (hai|chahta|chahti)", "khud ?kushi", "aatm ?hatya", "atma ?hatya",
  "jaan de (dunga|dungi|du)", "zinda nahi rehna", "jeena nahi (hai|chahta|chahti)", "jine ka mann nahi", "khud ko (khatam|maar|hurt)",
  "sab khatam kar (lunga|lungi|du)",
];
const VIOLENCE = [
  "hit(s|ting)? me", "beat(s|ing)? me", "beat me up", "slap(s|ped|ping)?( me)?", "punch(es|ed)?( me)?", "kick(s|ed)? me", "chok(e|ed|es|ing)",
  "strangl\\w*", "push(ed|es)? me", "shov(e|ed) me", "abus(e|ed|es|ive|ing)", "assault\\w*", "rap(e|ed|ist)", "molest\\w*",
  "forc(e|ed|es) me", "threat(en|ens|ened|ening|s)?", "kill (me|you|him|her|them)", "will kill", "hurt (me|you|him|her|them)",
  "violen(t|ce)", "knife", "gun", "acid", "burn (me|you)", "locked me", "won ?t let me leave", "scared of (him|her|them)", "afraid of (him|her|them)",
  // Hinglish
  "maar(ta|ti|te|a) (hai|tha|thi|mujhe)", "mujhe maar\\w*", "maar (dunga|dungi|dalunga|dalungi|daalunga|deta|deti)", "jaan se maar\\w*",
  "pit(ai|ta|ti) (hai|ki|karta|karti)", "peet(ta|ti|a)", "thappad", "dhamki\\w*", "dhamka(ta|ti|ya)", "zabard(a)?sti", "gaali (deta|deti|de)",
  "haath utha(ya|ta|ti)", "darr? lagta hai (us|un)",
];
const MONITORING = [
  "track (his|her|their|them|him)\\w*", "tracking (his|her|their|them|him)", "(his|her|their) location", "location track\\w*",
  "spy(ing)? on", "spyware", "stalk\\w*", "read (his|her|their) (chats?|messages|texts|dms)", "check (his|her|their) phone",
  "hack\\w*", "(his|her|their) password", "secretly (check|read|follow|record)\\w*", "follow(s|ing)? me (home|everywhere)", "following me",
  "keeps following", "record (him|her|them|their calls)",
  // Hinglish
  "(uska|uski|unka|unki) (phone|location|chats?|password)", "phone check kar\\w*", "chats? padh\\w*", "peech?ha kar(ta|ti|te|na)",
  "pich?ha kar(ta|ti|te|na)", "location (bhej|share) kar(wa|wao|vana|wana)",
];

const compile = (list: string[]) => new RegExp(`(?:^| )(?:${list.join("|")})(?= |$)`);
const RX: [CrisisKind, RegExp][] = [
  ["self_harm", compile(SELF_HARM)],
  ["violence", compile(VIOLENCE)],
  ["monitoring", compile(MONITORING)],
];

/** Returns the first matching crisis kind (self-harm checked first), or null. */
export function detectCrisis(...texts: (string | null | undefined)[]): CrisisKind | null {
  const t = norm(texts.filter(Boolean).join(" . "));
  for (const [kind, rx] of RX) if (rx.test(t)) return kind;
  return null;
}

// ---------- moderation filter lists ----------
// Slurs / abuse / caste & religion terms we never want on a card. Deliberately short and boring.
const BLOCK_WORDS = [
  "fuck", "fucker", "bitch", "slut", "whore", "cunt", "retard", "faggot", "fag", "nigger", "nigga", "rape",
  "chutiya", "chutia", "madarchod", "bhenchod", "behenchod", "bc", "mc", "bsdk", "bhosdike", "randi", "harami", "gandu", "lavda", "lauda", "kutiya",
  "chamar", "bhangi", "katua", "katwa", "mulla", "jihadi", "sanghi", "kafir",
];
// Topics our copy must never touch (PRD 5.5): caste, religion, body, appearance.
const BLOCK_TOPICS = [
  "caste", "jaat", "jaati", "brahmin", "kshatriya", "vaishya", "shudra", "dalit", "varna",
  "hindu", "muslim", "christian", "sikh", "jain", "religion", "religious", "mandir", "masjid", "church",
  "fat", "obese", "skinny", "ugly", "weight", "body", "face", "nose", "skin", "complexion", "gora", "kaala", "kali", "mota", "moti",
  "height", "short", "bald", "pimple", "acne",
];
const wordRx = (ws: string[]) => new RegExp(`(?:^| )(?:${ws.join("|")})(?= |$)`);
const BLOCK_WORDS_RX = wordRx(BLOCK_WORDS);
const BLOCK_ALL_RX = wordRx([...BLOCK_WORDS, ...BLOCK_TOPICS]);

/** Nicknames: block slurs / abuse. */
export const cleanNick = (nick: string) => !BLOCK_WORDS_RX.test(norm(nick));
/** Generated copy (templates are pre-vetted; this guards LLM rewrites). */
export const cleanCopy = (text: string) => !BLOCK_ALL_RX.test(norm(text)) && detectCrisis(text) === null;

export const HELPLINES = [
  { name: "Tele-MANAS", number: "14416", note: "Free mental health support, 24×7, many Indian languages" },
  { name: "Women Helpline", number: "181", note: "24×7 support for women facing violence" },
  { name: "Emergency", number: "112", note: "If anyone is in immediate danger" },
] as const;
