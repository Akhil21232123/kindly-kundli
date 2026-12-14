import "server-only";
/**
 * "Your 2027" written by the AI from the computed year (engine /v2/year) + the user's own answers (focus, status).
 * No name, no birth data: only transit houses counted from the Moon, dashas, Shani phases, ingresses, retrogrades.
 * Free part (fast model): headline + 4 slow-graha themes + best/toughest month lines. Paid part (report model):
 * all 12 months. Validated, cached in years.copy; the bank text (lib/year/compose.ts) shows until then.
 */
import { BANNED } from "../copy/id-lines";
import { q } from "../db";
import type { Answers, EngineYear } from "../year/compose";
import { FOCUS_LABEL, GRAHA_HI, HOUSE, MONTH_NAMES } from "../year/lines";
import { aiAvailable, callJSON } from "./ai";

export type YearCopy = {
  free?: { headline: string; themes: Record<string, string>; best: string; toughest: string };
  months?: string[];
};
type Row = { id: string; data: EngineYear; answers: Answers; copy?: YearCopy | null };

const WESTERN = /\b(aries|taurus|gemini|cancer|leo|virgo|libra|scorpio|sagittarius|capricorn|aquarius|pisces)\b/i;
const clean = (s: unknown, min: number, max: number) => {
  if (typeof s !== "string") return null;
  const t = s.trim().replace(/\s+/g, " "), n = t.split(" ").length;
  return n >= min && n <= max && !/\d/.test(t) && !BANNED.test(t) && !WESTERN.test(t) ? t : null;
};

function yearFacts(y: EngineYear, a: Answers): string {
  const L: string[] = [];
  L.push(`Natal Chandra: ${y.moon.rashi}, ${y.moon.nakshatra} nakshatra. Houses below are counted from Chandra (Gochar).`);
  L.push(`Reader's focus for the year: ${FOCUS_LABEL[a.focus] ?? a.focus}${a.status ? `; life stage: ${a.status}` : ""}${a.life && a.life !== "skip" ? `; love status: ${a.life}` : ""}${a.lesson ? `; 2026 taught them: ${a.lesson.replace("_", " ")}` : ""}.`);
  L.push(`Overall year: ${y.year_band}. Best month: ${MONTH_NAMES[y.best_month - 1]}. Toughest month: ${MONTH_NAMES[y.toughest_month - 1]}.`);
  for (const g of ["Jupiter", "Saturn", "Rahu", "Ketu"]) {
    const d = y.dominant[g];
    L.push(`${GRAHA_HI[g]} mostly in house ${d.house} (${HOUSE[d.house].area}) for ${d.months} months: ${d.good ? "favourable" : "testing"}.`);
  }
  if (y.sade_sati.phases.length) L.push(`Shani phases this year: ${y.sade_sati.phases.join(", ").replaceAll("_", " ")}.`);
  for (const d of y.dasha) L.push(`Dasha: ${GRAHA_HI[d.maha]} Mahadasha, ${GRAHA_HI[d.antar]} Antardasha, ${d.start} to ${d.end}.`);
  y.months.forEach((m, i) => {
    const notable = Object.entries(m.grahas).filter(([, r]) => r.effect !== 0).sort(([a], [b]) => (["Saturn", "Jupiter", "Rahu"].indexOf(b) - ["Saturn", "Jupiter", "Rahu"].indexOf(a)))
      .slice(0, 4).map(([g, r]) => `${GRAHA_HI[g]} house ${r.house} ${r.effect > 0 ? "+" : "-"}${r.retrograde ? " vakri" : ""}`).join(", ");
    const moves = y.ingresses.filter((x) => Number(x.date.slice(5, 7)) === i + 1 && x.graha !== "Mars").map((x) => `${GRAHA_HI[x.graha]} enters ${x.to} (house ${x.house_from_moon})`);
    L.push(`${MONTH_NAMES[i]}: ${m.band}${m.shani ? `, ${m.shani.replaceAll("_", " ")}` : ""}; ${notable}${moves.length ? `; ${moves.join("; ")}` : ""}.`);
  });
  return L.join("\n");
}

const FREE_SCHEMA = {
  type: "object", additionalProperties: false, required: ["headline", "jupiter", "saturn", "rahu", "ketu", "best", "toughest"],
  properties: {
    headline: { type: "string" }, jupiter: { type: "string" }, saturn: { type: "string" }, rahu: { type: "string" }, ketu: { type: "string" },
    best: { type: "string" }, toughest: { type: "string" },
  },
} as const;
const MONTHS_SCHEMA = {
  type: "object", additionalProperties: false, required: ["months"],
  properties: { months: { type: "array", minItems: 12, maxItems: 12, items: { type: "string" } } },
} as const;

const RULES = `Write in second person ("you"), warm and funny, light Hinglish welcome. Indian names only (Guru, Shani, Rahu, Ketu, Mangal, Shukra, Budh, Surya; rashi names). No digits, no dates, no Western sign names.
No promises or predictions about health, money amounts, marriage, breakups, exams results or jobs: talk about focus, energy, timing and what to lean into. Use only the facts given.`;

const inflight = new Map<string, Promise<unknown>>();
function once<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const hit = inflight.get(key) as Promise<T> | undefined;
  if (hit) return hit;
  const p = fn().finally(() => setTimeout(() => inflight.delete(key), 60_000));
  inflight.set(key, p);
  return p;
}

async function save(id: string, patch: YearCopy) {
  await q(`update years set copy = coalesce(copy, '{}'::jsonb) || $2::jsonb where id = $1`, [id, JSON.stringify(patch)]);
}

export function generateYearFree(row: Row): Promise<YearCopy["free"] | null> {
  if (!aiAvailable()) return Promise.resolve(null);
  if (row.copy?.free) return Promise.resolve(row.copy.free);
  return once(`yfree:${row.id}`, async () => {
    const prompt = `Someone's 2027 by Vedic Gochar. ${RULES}
Write JSON:
- headline: one sentence, 10-22 words, the feel of their whole year through their focus.
- jupiter, saturn, rahu, ketu: one sentence each, 12-30 words, what that graha's house this year means for them.
- best: one sentence, 12-30 words, why the best month is good and what to do with it.
- toughest: one sentence, 12-30 words, why the toughest month is hard and how to handle it.
FACTS:
${yearFacts(row.data, row.answers)}`;
    for (let attempt = 0; attempt < 2; attempt++) {
      const r = await callJSON({ mode: "free", logKind: "year_free", checkId: row.id, kind: "fast", prompt, schema: FREE_SCHEMA, maxTokens: 700, timeoutMs: 12000,
        retryNote: attempt ? "keep every field inside its word range, no digits, Indian names only" : undefined });
      const d = r.data as Record<string, unknown> | null;
      if (d) {
        const free = {
          headline: clean(d.headline, 8, 26), best: clean(d.best, 10, 34), toughest: clean(d.toughest, 10, 34),
          themes: { Jupiter: clean(d.jupiter, 10, 34), Saturn: clean(d.saturn, 10, 34), Rahu: clean(d.rahu, 10, 34), Ketu: clean(d.ketu, 10, 34) },
        };
        if (free.headline && free.best && free.toughest && Object.values(free.themes).every(Boolean)) {
          const out = free as YearCopy["free"] & object;
          await save(row.id, { free: out });
          return out;
        }
      }
      if (r.skipped) break;
    }
    return null;
  });
}

export function generateYearMonths(row: Row): Promise<string[] | null> {
  if (!aiAvailable()) return Promise.resolve(null);
  if (row.copy?.months?.length === 12) return Promise.resolve(row.copy.months);
  return once(`ymonths:${row.id}`, async () => {
    const prompt = `Someone's 2027 month by month, by Vedic Gochar. They paid for this, so make each month specific to its facts and different from the others. ${RULES}
Write JSON: months = exactly 12 strings, January to December, each 25-55 words: what the month feels like, which graha is driving it and why (house from Chandra), and one concrete thing to do, read through their focus.
FACTS:
${yearFacts(row.data, row.answers)}`;
    for (let attempt = 0; attempt < 2; attempt++) {
      const r = await callJSON({ mode: "report", logKind: "year_months", checkId: row.id, kind: "report", prompt, schema: MONTHS_SCHEMA, maxTokens: 2600, timeoutMs: 45000,
        retryNote: attempt ? "exactly 12 months, each 25-55 words, no digits, Indian names only" : undefined });
      const list = (r.data as { months?: unknown[] } | null)?.months;
      const months = Array.isArray(list) && list.length === 12 ? list.map((m) => clean(m, 20, 65)) : null;
      if (months && months.every(Boolean)) {
        await save(row.id, { months: months as string[] });
        return months as string[];
      }
      if (r.skipped) break;
    }
    return null;
  });
}

export const within = <T>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<null>((r) => setTimeout(() => r(null), ms))]);
