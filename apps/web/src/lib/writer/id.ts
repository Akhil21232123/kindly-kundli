import "server-only";
/**
 * Cosmic ID reading written by the AI from the computed chart facts (writer/facts.ts chartFacts) only.
 * The model sees "Person A" and fact ids, never the nickname or any birth data. Validated (cites must exist,
 * no digits, banned topics, English only) and cached in cosmic_ids.copy. Until it lands the page waits behind its
 * loader; if it can't be written, the chart shows as labelled facts (writer/id-facts.ts).
 */
import { BANNED } from "../copy/id-lines";
import type { CosmicRow } from "../cosmic";
import { q } from "../db";
import { aiAvailable, callJSON } from "./ai";
import { ANON, chartFacts, type Fact } from "./facts";
import { englishProblems, GLOSSARY, isSpecific, plainProblems, styleProblems } from "./jyotish";
import { factLines } from "./prompts";

const SCHEMA = {
  type: "object", additionalProperties: false, required: ["reading", "cites"],
  properties: {
    reading: { type: "string", description: "3-4 sentences, 45-95 words, second person ('you'), about Person A" },
    cites: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 5 },
  },
} as const;

const inflight = new Map<string, Promise<string | null>>();

/** Pure: the exact prompt (also dumped by scripts/prompt-dump.mjs). The facts are chart facts with ANON labels. */
export function idPrompt(row: Pick<CosmicRow, "chart">): { prompt: string; ids: Set<string>; facts: Fact[] } {
  const facts = chartFacts(row.chart, "a", ANON);
  const has = (id: string) => facts.some((f) => f.id === id);
  return {
    facts,
    ids: new Set(facts.map((f) => f.id)),
    prompt: `TASK: the personal reading on someone's Rashi Patra (their Vedic birth-chart ID card). Speak to them as "you". It is the first thing they read about themselves, so it must feel uncannily specific.
Write "reading": 3-4 sentences, 45-95 words, no digits, no dates:
1. Open with their Chandra nakshatra ${has("chart.a.nakshatra") ? "through its deity, symbol and ruling graha (fact chart.a.nakshatra)" : "(fact chart.a.core)"}: what it says about how their mind moves. One vivid image, not a list of traits.
2. Then the ONE most distinctive thing in the chart, in this priority: a present yoga (name it and, in a few words, the rule that formed it), an exalted or debilitated graha, the lagna lord's placement, Chandra's dispositor, a vargottama graha. Name the graha and its rashi.
3. Then their current era: the running Mahadasha and Antardasha lords and the theme they bring (no dates). Say what a Mahadasha is in a few words ("the long main chapter you are in").
4. End on a genuine strength they can use right now, tied to a fact.
Warm and witty, in very simple English: short sentences (under 18 words), everyday words, so a first-timer understands every line. Sanskrit only for the Jyotish terms themselves, each explained in plain words in the same sentence. If a fact is low confidence (birth time unknown), soften it ("likely").
"cites": 2-5 fact ids you used, copied exactly.
${GLOSSARY}
FACTS (id | title | evidence | topic polarity | why):
${factLines(facts)}`,
  };
}

/** The reading if valid, else null. With `facts`, also enforces specificity (names a graha/nakshatra/yoga it cites). */
export function validateReading(data: unknown, ids: Set<string>, facts?: Fact[]): string | null {
  const d = data as { reading?: unknown; cites?: unknown };
  if (typeof d?.reading !== "string" || !Array.isArray(d.cites)) return null;
  const text = d.reading.trim().replace(/\s+/g, " ");
  const words = text.split(" ").length;
  if (words < 30 || words > 105) return null;
  if (/\d/.test(text) || BANNED.test(text) || styleProblems(text).length || englishProblems(text).length || plainProblems(text).length) return null;
  if (!d.cites.length || !d.cites.every((c) => typeof c === "string" && ids.has(c))) return null;
  if (facts) {
    const byId = new Map(facts.map((f) => [f.id, f]));
    if (!isSpecific(text, (d.cites as string[]).map((c) => byId.get(c)!).filter(Boolean))) return null;
  }
  return text;
}

/** A cached AI reading that still meets today's rules (readings cached before the English-only rule are rewritten). */
export function cachedReading(row: Pick<CosmicRow, "copy">): string | null {
  const r = row.copy?.ai ? row.copy.reading : null;
  return r && !englishProblems(r).length ? r : null;
}

/** Generate (once per ID, concurrent callers share the promise) and cache. Returns the reading or null. */
export function generateIdReading(row: CosmicRow): Promise<string | null> {
  if (!aiAvailable()) return Promise.resolve(null);
  if (cachedReading(row)) return Promise.resolve(row.copy!.reading!);
  const hit = inflight.get(row.id);
  if (hit) return hit;
  const p = (async () => {
    const { prompt, ids, facts } = idPrompt(row);
    let why = "";
    for (let attempt = 0; attempt < 2; attempt++) {
      const r = await callJSON({ mode: "free", logKind: "id", checkId: row.id, kind: "fast", prompt, schema: SCHEMA, maxTokens: 450, timeoutMs: 14000,
        retryNote: attempt ? "keep it 45-95 words in simple English with short sentences (no Hinglish, no fancy words), no digits, Chandra never Moon, Indian names only (rashis, grahas), name the nakshatra and graha from the facts you cite, cite real fact ids" : undefined });
      const reading = r.data ? validateReading(r.data, ids, facts) : null;
      if (reading) {
        await q(`update cosmic_ids set copy = $2 where id = $1`, [row.id, { reading, ai: true }]);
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
  if (cachedReading(row)) return row.copy!.reading!;
  return Promise.race([generateIdReading(row), new Promise<null>((r) => setTimeout(() => r(null), ms))]);
}
