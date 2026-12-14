import "server-only";
/**
 * Cosmic ID reading written by the AI from the computed chart facts (writer/facts.ts chartFacts) only.
 * The model sees "Person A" and fact ids, never the nickname or any birth data. Validated (cites must exist,
 * no digits, banned topics) and cached in cosmic_ids.copy; the bank reading (lib/cosmic.ts) stands in until then.
 */
import { BANNED, coupletFor } from "../copy/id-lines";
import type { CosmicRow } from "../cosmic";
import { q } from "../db";
import { aiAvailable, callJSON } from "./ai";
import { ANON, chartFacts } from "./facts";
import { factLines } from "./prompts";

const SCHEMA = {
  type: "object", additionalProperties: false, required: ["reading", "cites"],
  properties: {
    reading: { type: "string", description: "2-3 sentences, 35-70 words, second person ('you'), about Person A" },
    cites: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 5 },
  },
} as const;

const inflight = new Map<string, Promise<string | null>>();

export function idPrompt(row: Pick<CosmicRow, "chart">): { prompt: string; ids: Set<string> } {
  const facts = chartFacts(row.chart, "a", ANON);
  return {
    ids: new Set(facts.map((f) => f.id)),
    prompt: `Write the personal reading on someone's "Rashi Patra" (their Vedic birth-chart ID card). Speak to them as "you".
Use Indian names for things: Chandra (Moon), Surya (Sun), Mangal, Budh, Guru, Shukra, Shani, Rahu, Ketu; rashi names (Mesha, Kanya...), nakshatra names. Never Western sign names.
- reading: 2-3 sentences, 35-70 words. Lead with what their Chandra nakshatra says about how they move through life, then one specific placement or yoga from the facts that makes them THEM, then end on a genuine strength. Funny-warm, light Hinglish allowed. No digits, no dates.
- cites: 2-5 fact ids you used, copied exactly.
FACTS (id | title | evidence | topic polarity):
${factLines(facts)}`,
  };
}

export function validateReading(data: unknown, ids: Set<string>): string | null {
  const d = data as { reading?: unknown; cites?: unknown };
  if (typeof d?.reading !== "string" || !Array.isArray(d.cites)) return null;
  const text = d.reading.trim().replace(/\s+/g, " ");
  const words = text.split(" ").length;
  if (words < 25 || words > 90) return null;
  if (/\d/.test(text) || BANNED.test(text)) return null;
  if (/\b(aries|taurus|gemini|cancer|leo|virgo|libra|scorpio|sagittarius|capricorn|aquarius|pisces)\b/i.test(text)) return null;
  if (!d.cites.length || !d.cites.every((c) => typeof c === "string" && ids.has(c))) return null;
  return text;
}

/** Generate (once per ID, concurrent callers share the promise) and cache. Returns the reading or null. */
export function generateIdReading(row: CosmicRow): Promise<string | null> {
  if (!aiAvailable()) return Promise.resolve(null);
  if (row.copy?.ai && row.copy.reading) return Promise.resolve(row.copy.reading);
  const hit = inflight.get(row.id);
  if (hit) return hit;
  const p = (async () => {
    const { prompt, ids } = idPrompt(row);
    let why = "";
    for (let attempt = 0; attempt < 2; attempt++) {
      const r = await callJSON({ mode: "free", logKind: "id", checkId: row.id, kind: "fast", prompt, schema: SCHEMA, maxTokens: 350, timeoutMs: 9000,
        retryNote: attempt ? "keep it 35-70 words, no digits, Indian names only, cite real fact ids" : undefined });
      const reading = r.data ? validateReading(r.data, ids) : null;
      if (reading) {
        await q(`update cosmic_ids set copy = $2 where id = $1`, [row.id, { couplet: coupletFor(row.id, row.chart.moon.nakshatra_index), reading, ai: true }]);
        return reading;
      }
      why = r.skipped ? `skipped:${r.skipped}` : r.error ?? (r.data ? "invalid" : "empty");
      if (r.skipped || r.error?.startsWith("skipped")) break;
    }
    await q(`update cosmic_ids set copy = coalesce(copy, '{}'::jsonb) || $2::jsonb where id = $1 and coalesce((copy->>'ai')::boolean, false) = false`,
      [row.id, JSON.stringify({ aiError: `${why}`.slice(0, 160) })]);
    return null;
  })().finally(() => setTimeout(() => inflight.delete(row.id), 60_000));
  inflight.set(row.id, p);
  return p;
}

/** Wait up to `ms` for the AI reading (starting it if needed); null if it isn't ready in time. */
export async function readingWithin(row: CosmicRow, ms: number): Promise<string | null> {
  if (row.copy?.ai && row.copy.reading) return row.copy.reading;
  return Promise.race([generateIdReading(row), new Promise<null>((r) => setTimeout(() => r(null), ms))]);
}
