/** Analytics prop sanitiser for /api/event (PRD 01 §1.4: no names or birth details are ever sent). Pure. */
// PRD 01 §1.4 + PRD 02 §1.2 enums, validated when present.
const ENUMS: Record<string, string[]> = {
  tier: ["single", "match", "squad", "bundle"],
  default_tier: ["single", "match", "squad", "bundle"],
  bar_state: ["check", "next", "reveal", "unlock"],
  device_class: ["mobile", "desktop"],
  method: ["google", "email", "phone", "upi", "card", "netbanking", "wallet"],
  type: ["partner", "crush", "ex", "bestie", "cofounder", "roommate"],
};

/** Strip anything that could be personal: names, birth details, contact info, free text. */
const PII_SEG = new Set(["name", "names", "nick", "nickname", "dob", "birth", "birthday", "bday", "date", "place", "city", "email", "phone", "mobile", "contact", "address", "lat", "lon", "lng", "text", "message", "query", "ip"]);
const piiKey = (k: string) => k.split("_").some((seg) => PII_SEG.has(seg));
const DATEISH = /\b\d{4}[-/.]\d{1,2}[-/.]\d{1,2}\b|\b\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}\b/;
const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const PHONE = /(\+?\d[\d\s-]{8,}\d)/;
const SAFE_KEY = /^[a-z][a-z0-9_]{0,39}$/;

export function cleanProps(raw: unknown): Record<string, string | number | boolean | null> {
  const out: Record<string, string | number | boolean | null> = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  let n = 0;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (n >= 30) break;
    if (!SAFE_KEY.test(k) || piiKey(k)) continue;
    let val: string | number | boolean | null;
    if (v === null || typeof v === "boolean") val = v;
    else if (typeof v === "number") { if (!Number.isFinite(v)) continue; val = v; }
    else if (typeof v === "string") {
      const s = v.slice(0, 64);
      if (DATEISH.test(s) || EMAIL.test(s) || PHONE.test(s)) continue;
      val = s;
    } else continue;
    if (ENUMS[k] && val !== null && !ENUMS[k].includes(String(val))) continue;
    out[k] = val;
    n++;
  }
  return out;
}

