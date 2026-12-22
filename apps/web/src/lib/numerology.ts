/**
 * Numerology: the engine computes every number (services/astro/app/numerology.py); this file only caches the result
 * per owner + domain + inputs and words it from fixed, hand-written lines (no AI, no name ever leaves the server).
 */
import "server-only";
import crypto from "node:crypto";
import { q } from "./db";
import { shortId } from "./server";
import { FORECAST_YEAR } from "./year/when";

export type Domain = "life" | "love" | "business";
export const DOMAINS: Domain[] = ["life", "love", "business"];
type Num = { number: number; graha: string };
type Rel = "friend" | "neutral" | "enemy";
export type NumResult = {
  domain: Domain;
  core: {
    mulank: Num; bhagyank: Num; name: { number: number | null; graha: string | null; compound: number | null; letters: number };
    soul: Num | null; personal_year: Num & { year: number }; name_with_mulank: Rel | null; name_with_bhagyank: Rel | null;
  };
  life?: { life_path: Num; personal_year: Num; next_years: (Num & { year: number })[]; lucky_numbers: number[] };
  love?: { soul: Num | null; friends: number[]; partner?: { mulank: Num; bhagyank: Num; mulank_match: Rel; bhagyank_match: Rel; name: Num | null } };
  business?: { expression: { number: number | null; graha: string | null }; best_numbers: number[];
    business_name?: Num & { compound: number; with_mulank: Rel; with_bhagyank: Rel } };
  /** Numerology in detail (₹29): computed for every reading, sent to the browser only once paid */
  deep?: NumDeep;
};
export type NumDeep = {
  lo_shu: { grid: { number: number; count: number }[][]; missing: number[]; repeated: { number: number; count: number }[]; planes_full: string[]; planes_empty: string[] };
  pinnacles: (Num & { from_age: number; to_age: number | null })[];
  remedies: { graha: string; number: number; roles: ("mulank" | "bhagyank")[]; day: string; colours: string[]; mantra: string }[];
};
export type NumInput = {
  domain: Domain; full_name: string; birth_date: string;
  partner_name?: string | null; partner_date?: string | null; business_name?: string | null;
};

const BASE = (process.env.ASTRO_SERVICE_URL?.trim() || (process.env.VERCEL ? "https://kindly-kundli-production.up.railway.app" : "http://127.0.0.1:8000"));
const SECRET = process.env.ASTRO_SERVICE_SECRET ?? "dev-secret";
const HASH_KEY = process.env.ASTRO_SERVICE_SECRET || "dev-numerology";

const norm = (s?: string | null) => (s ?? "").normalize("NFKC").trim().replace(/\s+/g, " ").toUpperCase();
/** Inputs → an HMAC. The table never holds the name or the date, only this. */
export const inputHash = (i: NumInput) =>
  crypto.createHmac("sha256", HASH_KEY).update([i.domain, norm(i.full_name), i.birth_date, norm(i.partner_name), i.partner_date ?? "", norm(i.business_name), FORECAST_YEAR].join("|")).digest("hex");

const inflight = new Map<string, Promise<{ id: string; result: NumResult; paid: boolean }>>();

/**
 * Cached per (device, domain, inputs). One engine call per unique input; parallel identical requests share it
 * (single flight), and the insert is atomic (on conflict returns the row that won).
 */
export async function getReading(i: NumInput, anon: string, userId: string | null) {
  const h = inputHash(i);
  const key = anon + ":" + h;
  const running = inflight.get(key);
  if (running) return running;
  const p = (async () => {
    const hit = await q<{ id: string; result: NumResult; paid: boolean }>(`select id, result, paid from numerology_readings where anon_id=$1 and domain=$2 and input_hash=$3`, [anon, i.domain, h]);
    if (hit[0]?.result.deep) return hit[0];
    const res = await fetch(BASE + "/numerology", {
      method: "POST", cache: "no-store", signal: AbortSignal.timeout(6000),
      headers: { "content-type": "application/json", "x-service-secret": SECRET },
      body: JSON.stringify({ ...i, year: FORECAST_YEAR, partner_name: i.partner_name || null, partner_date: i.partner_date || null, business_name: i.business_name || null }),
    });
    if (!res.ok) throw new Error("numerology engine " + res.status);
    const result = (await res.json()) as NumResult;
    // the engine echoes the year inside personal_year; keep it (we never print it), drop nothing else: no name inside.
    const rows = await q<{ id: string; result: NumResult; paid: boolean }>(
      `insert into numerology_readings(id, anon_id, user_id, domain, input_hash, result) values ($1,$2,$3,$4,$5,$6)
       on conflict (anon_id, domain, input_hash) do update set user_id = coalesce(numerology_readings.user_id, excluded.user_id),
         result = case when numerology_readings.result ? 'deep' then numerology_readings.result else excluded.result end
       returning id, result, paid`,
      [shortId(10), anon, userId, i.domain, h, JSON.stringify(result)]);
    return rows[0];
  })().finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

export async function readingById(id: string, anon: string | null, userId: string | null) {
  const rows = await q<{ id: string; domain: Domain; result: NumResult; anon_id: string; user_id: string | null; paid: boolean }>(
    `select id, domain, result, anon_id, user_id, paid from numerology_readings where id=$1`, [id]);
  const r = rows[0];
  if (!r) return null;
  // private to its owner (device or account): it was made from their name and birth date
  if (r.anon_id !== anon && !(userId && r.user_id === userId)) return null;
  return r;
}

// ---- words (fixed lines, simple English, Indian graha names only) ----

export const GRAHA_NOTE: Record<number, { graha: string; core: string }> = {
  1: { graha: "Surya", core: "leading, starting things and standing on your own" },
  2: { graha: "Chandra", core: "feeling, caring and reading people well" },
  3: { graha: "Guru", core: "learning, teaching and giving good advice" },
  4: { graha: "Rahu", core: "breaking rules, sudden turns and new ways of doing things" },
  5: { graha: "Budh", core: "talking, trading, quick thinking and change" },
  6: { graha: "Shukra", core: "love, beauty, comfort and keeping people together" },
  7: { graha: "Ketu", core: "going deep, research and a quiet inner life" },
  8: { graha: "Shani", core: "hard work, patience and results that come late but last" },
  9: { graha: "Mangal", core: "courage, energy and fighting for what matters" },
};

const YEAR_NOTE: Record<number, string> = {
  1: "A start year. Begin the thing you keep postponing.",
  2: "A slow, people year. Partnerships and patience pay more than force.",
  3: "A growth year. Learn, share and say yes to being seen.",
  4: "A build year. Boring groundwork now saves you later. Expect a surprise or two.",
  5: "A change year. Travel, new people and plans that shift fast.",
  6: "A home and heart year. Family, love and responsibilities come first.",
  7: "An inward year. Study, rest and think before big moves.",
  8: "A work-and-reward year. Effort turns into results, slowly but surely.",
  9: "A closing year. Finish, clear out and make room for what comes next.",
};

const LOVE_NOTE: Record<number, string> = {
  1: "You want a partner who respects your space and lets you lead sometimes.",
  2: "You love deeply and notice small things. You need someone gentle and steady.",
  3: "You fall for minds. Laughing and learning together keeps you close.",
  4: "You like unusual people and unusual love stories. Routine bores you.",
  5: "You need fun, talk and freedom. A jealous partner feels like a cage.",
  6: "You are made for love: loyal, caring and romantic. Do not give more than you get.",
  7: "You open up slowly. The right person waits and understands your silences.",
  8: "You are serious about love and take it slow. Once you commit, you stay.",
  9: "You love with fire and protect your people. Watch your temper in fights.",
};

const WORK_NOTE: Record<number, string> = {
  1: "You do best when you are in charge: founder, team lead, your own brand.",
  2: "You shine in roles with people: partnerships, care, design, hospitality.",
  3: "Teaching, advising, finance, law and content suit you.",
  4: "Tech, new ideas and anything that breaks the old way suit you.",
  5: "Sales, trading, media, travel and anything fast-moving suit you.",
  6: "Beauty, fashion, food, art, luxury and hospitality suit you.",
  7: "Research, analysis, healing and deep specialist work suit you.",
  8: "Long, steady builds suit you: real estate, operations, industry, systems.",
  9: "Sports, defence, engineering, property and bold fixes suit you.",
};

const REL: Record<Rel, string> = {
  friend: "friendly (they help each other)",
  neutral: "neutral (no clash, no extra push)",
  enemy: "clashing (expect some friction)",
};
export const relWord = (r: Rel | null | undefined) => (r ? REL[r] : "");

export type Line = { k: string; v: string; note?: string };
/** The reading as plain lines for the page. Never prints the year (the copy is year-agnostic). */
export function words(r: NumResult): { title: string; lead: string; lines: Line[] } {
  const c = r.core;
  const m = GRAHA_NOTE[c.mulank.number], b = GRAHA_NOTE[c.bhagyank.number];
  const lines: Line[] = [
    { k: "Mulank (birth day number)", v: `${c.mulank.number} · ${m.graha}`, note: `How you act day to day: ${m.core}.` },
    { k: "Bhagyank (life path number)", v: `${c.bhagyank.number} · ${b.graha}`, note: `Where your life keeps pulling you: ${b.core}.` },
  ];
  if (c.name.number && r.domain !== "business") lines.push({ k: "Name number (Chaldean)", v: `${c.name.number} · ${c.name.graha}`, note: `Your name totals ${c.name.compound}. With your Mulank: ${relWord(c.name_with_mulank)}.` });
  if (r.life) {
    lines.push({ k: "Your year ahead", v: `${r.life.personal_year.number} · ${r.life.personal_year.graha}`, note: YEAR_NOTE[r.life.personal_year.number] });
    const [n1, n2] = r.life.next_years;
    if (n1 && n2) lines.push({ k: "The two years after", v: `${n1.number}, then ${n2.number}`, note: `First: ${YEAR_NOTE[n1.number]} Then: ${YEAR_NOTE[n2.number]}` });
    lines.push({ k: "Your lucky numbers", v: r.life.lucky_numbers.join(", "), note: "Your Mulank and Bhagyank. Dates that add up to these tend to feel easier." });
    return { title: "Life", lead: `Life path ${b.graha}: ${b.core}.`, lines };
  }
  if (r.love) {
    const s = r.love.soul;
    if (s) lines.push({ k: "Heart number (vowels of your name)", v: `${s.number} · ${s.graha}`, note: LOVE_NOTE[s.number] });
    lines.push({ k: "Numbers you click with", v: r.love.friends.join(", "), note: "People whose Mulank is one of these feel easy to be around." });
    const p = r.love.partner;
    if (p) {
      lines.push({ k: "Their Mulank", v: `${p.mulank.number} · ${p.mulank.graha}`, note: `With yours: ${relWord(p.mulank_match)}.` });
      lines.push({ k: "Their Bhagyank", v: `${p.bhagyank.number} · ${p.bhagyank.graha}`, note: `Life paths: ${relWord(p.bhagyank_match)}.` });
    }
    return { title: "Love", lead: LOVE_NOTE[(s ?? c.mulank).number], lines };
  }
  const bz = r.business!;
  if (bz.expression.number) lines.push({ k: "Work style (name number)", v: `${bz.expression.number} · ${bz.expression.graha}`, note: `${WORK_NOTE[bz.expression.number]} Your name totals ${c.name.compound}; with your Mulank it is ${relWord(c.name_with_mulank)}.` });
  lines.push({ k: "Best numbers for launches and names", v: bz.best_numbers.join(", ") || "none stands out", note: "Friendly to your Mulank and not against your Bhagyank." });
  if (bz.business_name) lines.push({ k: "Your business name", v: `${bz.business_name.number} · ${bz.business_name.graha} (total ${bz.business_name.compound})`, note: `With your Mulank: ${relWord(bz.business_name.with_mulank)}. With your Bhagyank: ${relWord(bz.business_name.with_bhagyank)}.` });
  return { title: "Business", lead: WORK_NOTE[c.bhagyank.number], lines };
}

// ---- Numerology in detail (₹29): words for the deep part, and the free hook from real counts ----

const PLANE: Record<string, string> = {
  mental: "Mental plane (4, 9, 2): thinking, memory and planning",
  emotional: "Emotional plane (3, 5, 7): feelings and how you show them",
  practical: "Practical plane (8, 1, 6): getting real things done",
  thought: "Thought plane (4, 3, 8): ideas and judgement",
  will: "Will plane (9, 5, 1): drive and determination",
  action: "Action plane (2, 7, 6): turning plans into action",
  determination: "Golden line (4, 5, 6): persistence",
  property: "Silver line (2, 5, 8): home, land and steady gains",
};
const MISSING: Record<number, string> = {
  1: "self-expression: saying what you want plainly takes effort",
  2: "sensitivity and patience with people",
  3: "imagination and confidence in your own ideas",
  4: "order and routine: plans need a written list",
  5: "balance: you swing between too much and too little",
  6: "home and responsibility: you carry less of it, or resent it",
  7: "letting go: losses teach you more than wins",
  8: "attention to detail and handling money steadily",
  9: "ambition and a sense of purpose that pushes you",
};
const PINNACLE: Record<number, string> = {
  1: "standing on your own and starting things", 2: "partnerships, patience and working with others",
  3: "self-expression, friends and creative work", 4: "hard work, building foundations and discipline",
  5: "change, travel and freedom", 6: "home, family and responsibility",
  7: "study, inner growth and specialist skill", 8: "career, authority and material results",
  9: "service, endings and seeing the bigger picture",
};

/** The detail as lines for the page (paid only). */
export function deepWords(d: NumDeep): { grid: NumDeep["lo_shu"]["grid"]; sections: { h: string; lines: Line[] }[] } {
  const L = d.lo_shu;
  const grid: Line[] = [
    ...(L.missing.length ? [{ k: "Missing numbers", v: L.missing.join(", "), note: L.missing.map((n) => `${n}: ${MISSING[n]}`).join(". ") + "." }] : [{ k: "Missing numbers", v: "none", note: "Every number from 1 to 9 is in your grid: an even spread." }]),
    ...(L.repeated.length ? [{ k: "Repeated numbers", v: L.repeated.map((r) => `${r.number} ×${r.count}`).join(", "), note: `Strong themes, sometimes too strong: ${L.repeated.map((r) => GRAHA_NOTE[r.number].core.split(",")[0]).join("; ")}.` }] : []),
    ...L.planes_full.map((p) => ({ k: "Complete plane", v: PLANE[p].split(":")[0], note: `A strength: ${PLANE[p].split(": ")[1]}.` })),
    ...L.planes_empty.map((p) => ({ k: "Empty plane", v: PLANE[p].split(":")[0], note: `Needs conscious effort: ${PLANE[p].split(": ")[1]}.` })),
  ];
  const pin: Line[] = d.pinnacles.map((p, i) => ({
    k: `Pinnacle ${i + 1} · ${p.to_age == null ? `age ${p.from_age} on` : `ages ${p.from_age}–${p.to_age}`}`,
    v: `${p.number} · ${p.graha}`, note: `A stretch for ${PINNACLE[p.number]}.`,
  }));
  const rem: Line[] = d.remedies.map((r) => ({
    k: `${r.graha} (your ${r.roles.join(" and ")})`, v: r.day,
    note: `Colours: ${r.colours.join(", ")}. Mantra: ${r.mantra}, said calmly, 108 times or as many as you like. A traditional practice to stay steady, not a promise of results.`,
  }));
  return { grid: L.grid, sections: [{ h: "Your Lo Shu grid", lines: grid }, { h: "Your four pinnacles", lines: pin }, { h: "Remedies for your grahas", lines: rem }] };
}

/** Real computed hooks for the free view (spec v2.0 §2.3). `age` = today's age from the typed date. */
export function deepTeaser(d: NumDeep | undefined, age: number | null): { lead: string; marks: string[] } | null {
  if (!d) return null;
  const miss = d.lo_shu.missing.length, rep = d.lo_shu.repeated.length;
  const next = age == null ? null : d.pinnacles.find((p) => p.from_age > age) ?? null;
  const lead = `Your Lo Shu grid has ${miss === 0 ? "no missing numbers" : miss === 1 ? "one missing number" : `${miss} missing numbers`}${next ? `, and your next life pinnacle begins at age ${next.from_age}` : ""}.`;
  const marks = [
    `${miss} missing number${miss === 1 ? "" : "s"}`,
    ...(rep ? [`${rep} repeated number${rep === 1 ? "" : "s"}`] : []),
    ...(d.lo_shu.planes_empty.length ? [`${d.lo_shu.planes_empty.length} empty plane${d.lo_shu.planes_empty.length === 1 ? "" : "s"}`] : []),
    ...(next ? [`Pinnacle shift at ${next.from_age}`] : []),
  ];
  return { lead, marks };
}
