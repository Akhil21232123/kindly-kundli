/**
 * Output filter for engine/fact strings that reach the UI (match remarks, the paid report, kundli yogas and doshas).
 * 1) Fully Indian wording: Western sign names → rashis, English planet names → grahas (owner, 14 Dec).
 * 2) Privacy for people who aren't one of the two in the match (pay-link payers, anyone with the link): planet
 *    degrees are dropped and exact dates shrink to the year, so nobody can back-solve a birth moment (QA B2).
 * Keys that hold names people typed are never touched.
 */
const SIGN: Record<string, string> = {
  Aries: "Mesha", Taurus: "Vrishabha", Gemini: "Mithuna", Cancer: "Karka", Leo: "Simha", Virgo: "Kanya",
  Libra: "Tula", Scorpio: "Vrishchika", Sagittarius: "Dhanu", Capricorn: "Makara", Aquarius: "Kumbha", Pisces: "Meena",
};
const GRAHA: Record<string, string> = { Sun: "Surya", Moon: "Chandra", Mars: "Mangal", Mercury: "Budh", Jupiter: "Guru", Venus: "Shukra", Saturn: "Shani" };
const SIGN_RE = new RegExp(`\\b(${Object.keys(SIGN).join("|")})\\b`, "g");
// planet names anywhere in sentences ("Rahu–Jupiter period", "Moon sign"): this product speaks in grahas
const GRAHA_RE = new RegExp(`\\b(${Object.keys(GRAHA).join("|")})\\b`, "g");
const MONTHS = "Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|January|February|March|April|June|July|August|September|October|November|December";
const DEG_RE = /\s*\d{1,2}(\.\d+)?°(\s*\d{1,2}')?/g;
const ISO_RE = /\b(\d{4})-\d{2}-\d{2}\b/g;
const DMY_RE = new RegExp(`\\b\\d{1,2}\\s+(${MONTHS})\\s+(\\d{4})\\b`, "g");
const MY_RE = new RegExp(`\\b(${MONTHS})\\s+(\\d{4})\\b`, "g");   // "Aug 2027": month precision still pins the birth to minutes
const SKIP = /nick|^name$|label|names|^a$|^b$|href|url|id$/i;
// machine keys the client looks things up by (PLANET_TOPIC[p.planet], tones, tiers…): values stay as they are
const KEYS = /^(planet|graha|lord|key|kind|type|tone|status|tier|mode|band|topic|scope|confidence|provider|model|product)$/i;

export function indianText(s: string, coarse = false, protect: string[] = []): string {
  if (SIGN[s]) return SIGN[s];                // a bare sign field ("sign": "Leo")
  if (GRAHA[s]) return GRAHA[s];
  // people's nicknames inside sentences ("Leo's Venus…") are swapped out first so they survive untouched
  const names = protect.filter((n) => n && s.includes(n)).sort((a, b) => b.length - a.length);
  let t = s;
  // a name that is also a sign ("Leo") is still the sign right after "in"
  names.forEach((n, i) => { t = t.replace(new RegExp(`(?<!\\bin )${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "g"), `\u0000${i}\u0000`); });
  t = t.replace(SIGN_RE, (m) => SIGN[m]).replace(/\s*\(Western\)/g, "").replace(GRAHA_RE, (m) => GRAHA[m]);
  if (coarse) t = t.replace(DEG_RE, "").replace(ISO_RE, "$1").replace(DMY_RE, "$2").replace(MY_RE, "$2").replace(/ {2,}/g, " ");
  names.forEach((n, i) => { t = t.split(`\u0000${i}\u0000`).join(n); });
  return t;
}

/** Deep copy with every string value filtered (name-like keys and numbers left alone; with coarse, `degree` numbers go). */
export function indianDeep<T>(v: T, coarse = false, protect: string[] = [], key = ""): T {
  if (typeof v === "string") {
    // name-like fields keep their words, but in coarse mode a date in them still shrinks to the year (timeline labels)
    if (SKIP.test(key) || KEYS.test(key)) return (coarse ? v.replace(ISO_RE, "$1").replace(DMY_RE, "$2").replace(MY_RE, "$2") : v) as T;
    return indianText(v, coarse, protect) as T;
  }
  if (Array.isArray(v)) return v.map((x) => indianDeep(x, coarse, protect, key)) as T;
  if (v && typeof v === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
      if (coarse && /^(degree|deg|longitude|lon|jd|birth_utc)$/i.test(k)) continue;
      out[k] = indianDeep(x, coarse, protect, SKIP.test(k) || KEYS.test(k) ? k : "");
    }
    return out as T;
  }
  return v;
}
