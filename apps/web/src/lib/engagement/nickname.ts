/**
 * Leaderboard nickname filter. Pure. Rules: 3–16 chars, letters/digits/_/./-, max one space;
 * no profanity (English + common Hinglish, leetspeak-normalised); nothing that looks like a real
 * full name ("Firstname Lastname", or a common surname), no phone numbers / emails / handles.
 */
const BAD = [
  "fuck", "shit", "bitch", "cunt", "dick", "pussy", "slut", "whore", "rape", "nigg", "fag", "retard", "porn", "sex", "nazi", "hitler",
  "chut", "chod", "bhosd", "bsdk", "madarc", "mc", "bc", "behenc", "lund", "lauda", "loda", "gaand", "randi", "harami", "kutta", "kamin", "saala", "jhaat",
];
const SURNAMES = ["sharma", "verma", "gupta", "singh", "kumar", "patel", "shah", "reddy", "rao", "iyer", "iyengar", "nair", "menon", "pillai",
  "khan", "ahmed", "das", "dutta", "ghosh", "bose", "banerjee", "chatterjee", "mukherjee", "joshi", "mehta", "agarwal", "aggarwal", "jain",
  "kapoor", "khanna", "malhotra", "chopra", "bhatia", "yadav", "mishra", "pandey", "tiwari", "dubey", "chauhan", "thakur", "naidu",
  "goel", "goyal", "bansal", "mittal", "saxena", "srivastava", "sinha", "desai", "kulkarni", "patil", "deshpande", "fernandes", "dsouza", "smith"];

const norm = (s: string) => s.toLowerCase().replace(/[0@]/g, "o").replace(/[1!|]/g, "i").replace(/3/g, "e").replace(/4/g, "a").replace(/[5$]/g, "s").replace(/7/g, "t").replace(/[^a-z]/g, "");

export function checkNickname(raw: string): { ok: true; nick: string } | { ok: false; error: string } {
  const nick = (raw ?? "").trim().replace(/\s+/g, " ");
  if (nick.length < 3 || nick.length > 16) return { ok: false, error: "3–16 characters please." };
  if (!/^[A-Za-z0-9_.\- ]+$/.test(nick) || (nick.match(/ /g)?.length ?? 0) > 1) return { ok: false, error: "Letters, numbers, _ . - and at most one space." };
  if (/\d{6,}/.test(nick)) return { ok: false, error: "No phone numbers, bestie." };
  const n = norm(nick);
  const words = nick.toLowerCase().split(/[ _.\-]/).filter(Boolean);
  // short tokens like "mc"/"bc" only count as whole words, longer ones anywhere
  if (BAD.some((b) => (b.length <= 3 ? words.includes(b) : n.includes(b)))) return { ok: false, error: "The stars said no. Keep it clean." };
  if (words.some((w) => SURNAMES.includes(w)) || /^[A-Z][a-z]+ [A-Z][a-z]+$/.test(nick))
    return { ok: false, error: "Looks like a real name. Use a handle, not your identity." };
  return { ok: true, nick };
}
