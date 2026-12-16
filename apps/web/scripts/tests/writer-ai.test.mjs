// Writer pipeline against a local mock provider (Gemini REST shape by default, Claude shape in one test).
// Needs the local Postgres (DATABASE_URL from .env.local) for the request counters; skipped if unreachable.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, beforeEach, test } from "node:test";
import pg from "pg";
import { startMock } from "./mock-ai.mjs";

const envFile = new URL("../../.env.local", import.meta.url);
let dbUrl = process.env.DATABASE_URL;
try { dbUrl ??= readFileSync(envFile, "utf8").match(/^DATABASE_URL=(.*)$/m)?.[1]?.trim(); } catch { /* none */ }
async function probe(url) {
  const c = new pg.Client({ connectionString: url });
  try { await c.connect(); await c.end(); return true; } catch { return false; }
}
const dbUp = dbUrl ? await probe(dbUrl) : false;
const skip = dbUp ? false : "local Postgres not reachable";

const FIX = JSON.parse(readFileSync(new URL("./fixture-matches.json", import.meta.url), "utf8"));
let mock, W, AI, db;
const row = (id, over = {}) => ({ id, anon_id: "t", user_id: null, mode: "partner", a_nick: "Riya", b_nick: "Arjun", hide_names: false,
  result: FIX[1], engine_version: 2, free_copy: null, unlocked_tier: null, paid: false, squad_id: null, created_at: new Date(), ...over });
let n = 0;
const uid = () => `wt${Date.now().toString(36)}${n++}`.slice(0, 16);
const resetCounters = () => db.query(`delete from ai_daily_usage where day = (now() at time zone 'America/Los_Angeles')::date`);

before(async () => {
  if (skip) return;
  mock = await startMock();
  Object.assign(process.env, {
    DATABASE_URL: dbUrl, GEMINI_API_KEY: "test-key-not-real", WRITER_MOCK_URL: mock.url, AI_RPM: "100", AI_DAILY_REQUESTS: "230", AI_PAID_RESERVE: "100",
    WRITER_REPORT_DEADLINE_MS: "7000",
    // Pin one model and one attempt so request counts stay deterministic; the model chain has its own test below.
    GEMINI_MODEL_FAST: "gemini-2.5-flash", GEMINI_MODEL_REPORT: "gemini-2.5-flash", GEMINI_CHAIN_MAX: "1",
  });
  delete process.env.ANTHROPIC_API_KEY;
  db = new pg.Client({ connectionString: dbUrl });
  await db.connect();
  W = await import("../../src/lib/writer/index.ts");
  AI = await import("../../src/lib/writer/ai.ts");
});
after(async () => { if (!skip) { await resetCounters(); await db.end(); await mock.close(); const { pool } = await import("../../src/lib/db.ts"); await pool.end(); } });
beforeEach(async () => { if (skip) return; process.env.GEMINI_CHAIN_MAX = "1"; mock.queue.length = 0; mock.log.length = 0; globalThis.__aiBucket = undefined; process.env.AI_RPM = "100"; process.env.AI_DAILY_REQUESTS = "230"; await resetCounters(); });

test("free: ONE Gemini request, JSON schema mode, no nicknames in the prompt, names restored server-side", { skip }, async () => {
  const r = row(uid());
  const copy = await W.generateFreeCopy(r);
  assert.ok(copy, "AI copy accepted");
  assert.equal(mock.log.length, 1);
  const call = mock.log[0];
  assert.equal(call.provider, "gemini");
  assert.match(call.url, /\/v1beta\/models\/gemini-2\.5-flash:generateContent$/);
  assert.equal(call.key, "test-key-not-real");
  assert.equal(call.body.generationConfig.responseMimeType, "application/json");
  assert.equal(call.body.generationConfig.responseSchema.type, "OBJECT");
  assert.ok(!JSON.stringify(call.body).includes("Riya") && !JSON.stringify(call.body).includes("Arjun"), "nicknames never sent");
  assert.ok(!/\d{4}-\d{2}-\d{2}/.test(call.prompt.replace(/\d{1,2} [A-Z][a-z]{2} \d{4}/g, "")), "no ISO birth dates in the prompt");
  const shown = await W.getFreeCopy({ ...r, free_copy: copy });
  assert.equal(shown.ai, true);
  assert.match(shown.copy.roasts[0].text, /^Riya has the stars/);
  const hidden = await W.getFreeCopy({ ...r, hide_names: true, free_copy: copy });
  assert.match(hidden.copy.roasts[0].text, /^Person A has/);
});

test("free: invented cite → rejected → one retry → accepted (2 requests)", { skip }, async () => {
  mock.queue.push("invalid_cite", "ok");
  const copy = await W.generateFreeCopy(row(uid()));
  assert.ok(copy);
  assert.equal(mock.log.length, 2);
  assert.match(mock.log[1].prompt, /unknown cite chart\.a\.placement\.pluto/);
});

test("free: malformed JSON → one retry; 429 → rule-based immediately (no retry)", { skip }, async () => {
  mock.queue.push("malformed", "ok");
  assert.ok(await W.generateFreeCopy(row(uid())));
  assert.equal(mock.log.length, 2);
  mock.log.length = 0;
  mock.queue.push("429", "ok");
  const r = row(uid());
  const t0 = Date.now();
  assert.equal(await W.generateFreeCopy(r), null);
  assert.equal(mock.log.length, 1, "no retry on 429 for free results");
  assert.ok(Date.now() - t0 < 1500);
  const shown = await W.getFreeCopy({ ...r, free_copy: { failed: true } });
  assert.equal(shown.ai, false);
  assert.equal(shown.copy.roasts.length, 2);
});

test("free: RPM bucket and daily paid reserve keep free results on the rule-based writer", { skip }, async () => {
  process.env.AI_RPM = "2"; globalThis.__aiBucket = undefined;
  await W.generateFreeCopy(row(uid()));
  await W.generateFreeCopy(row(uid()));
  assert.equal(await W.generateFreeCopy(row(uid())), null, "3rd request in the minute is skipped");
  assert.equal(mock.log.length, 2);
  process.env.AI_RPM = "100"; globalThis.__aiBucket = undefined;
  process.env.AI_DAILY_REQUESTS = "102"; // 2 used today → remaining 100 = reserve → free must not use AI
  mock.log.length = 0;
  assert.equal(await AI.freeAiAllowed(), false);
  assert.equal(await W.generateFreeCopy(row(uid())), null);
  assert.equal(mock.log.length, 0);
  assert.equal(await AI.callJSON({ mode: "report", logKind: "t", checkId: "x", kind: "report", prompt: "x | y | z | strength +1", schema: { type: "object", properties: { verdict: {} } }, maxTokens: 10, timeoutMs: 2000 }).then((r) => r.skipped), undefined, "paid reports may still use the reserve");
});

test("report: ONE request for all sections + story; 429s back off then succeed; names restored", { skip }, async () => {
  mock.queue.push("429", "429", "ok");
  const t0 = Date.now();
  const rep = await W.buildReport(row(uid()), "match");
  assert.equal(rep.ai, true);
  assert.equal(mock.log.length, 3);
  assert.ok(Date.now() - t0 >= 2900, "exponential backoff 1s + 2s");
  assert.equal(rep.sections.length, 8);
  assert.equal(rep.story.length, 9);
  assert.ok(rep.sections.every((s) => s.paragraphs.every((p) => p.cites.length && p.chips.length)));
  assert.match(rep.sections[0].paragraphs[0].text, /Riya and Arjun/);
  assert.ok(!mock.log.some((c) => JSON.stringify(c.body).includes("Riya")));
});

test("report: invented cite → retry once → ok; persistent 429 → rule-based within the deadline", { skip }, async () => {
  mock.queue.push("invalid_cite", "ok");
  const rep = await W.buildReport(row(uid()), "single");
  assert.equal(rep.ai, true);
  assert.equal(rep.score, null);
  assert.equal(mock.log.length, 2);
  mock.log.length = 0;
  mock.queue.push(...Array(20).fill("429"));
  const t0 = Date.now();
  const fb = await W.buildReport(row(uid()), "match");
  assert.equal(fb.ai, false, "falls back to the rule-based report");
  assert.ok(Date.now() - t0 < 9000);
  assert.ok(mock.log.length >= 2 && mock.log.length <= 4);
  assert.equal(fb.sections.length, 8);
});

test("Claude provider wins when ANTHROPIC_API_KEY is set (same pipeline, structured output)", { skip }, async () => {
  process.env.ANTHROPIC_API_KEY = "test-anthropic";
  try {
    const copy = await W.generateFreeCopy(row(uid()));
    assert.ok(copy);
    assert.equal(mock.log[0].provider, "anthropic");
    assert.equal(mock.log[0].body.model, "claude-haiku-5-5");
    assert.equal(mock.log[0].body.output_config.format.type, "json_schema");
    assert.ok(!JSON.stringify(mock.log[0].body).includes("Riya"));
  } finally {
    delete process.env.ANTHROPIC_API_KEY;
  }
});

test("free: Gemini 5xx overload falls through to the next available model, same request", { skip }, async () => {
  process.env.GEMINI_CHAIN_MAX = "4";
  mock.queue.push("500", "ok");
  const copy = await W.generateFreeCopy(row(uid()));
  assert.ok(copy, "AI copy accepted from the second model");
  assert.equal(mock.log.length, 2);
  assert.match(mock.log[0].url, /gemini-2\.5-flash:generateContent$/);
  assert.doesNotMatch(mock.log[1].url, /gemini-2\.5-flash:generateContent$/, "second try uses a different model");
});

test("OpenRouter provider (Claude via OpenRouter) when OPENROUTER_API_KEY is set: JSON schema, no names, no training", { skip }, async () => {
  process.env.OPENROUTER_API_KEY = "test-openrouter";
  process.env.OPENROUTER_MODEL_FREE = "anthropic/claude-haiku-5.5"; // defaults are now the Gemini 4 models the uni key allows
  try {
    const copy = await W.generateFreeCopy(row(uid()));
    assert.ok(copy, "AI copy accepted");
    const call = mock.log.find((l) => l.provider === "openrouter");
    assert.ok(call, "called OpenRouter");
    assert.match(call.body.model, /^anthropic\/claude-haiku/);
    assert.equal(call.body.response_format.type, "json_schema");
    assert.equal(call.body.provider, undefined, "no provider filter (it removed every Claude endpoint on this account)");
    assert.equal(call.key, "Bearer test-openrouter");
    assert.ok(!JSON.stringify(call.body).includes("Riya"), "no nicknames sent");
  } finally {
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.OPENROUTER_MODEL_FREE;
  }
});

test("OpenRouter org key with guardrails: Claude refused → switches to a model the key may use", { skip }, async () => {
  process.env.OPENROUTER_API_KEY = "test-uni-key";
  process.env.OPENROUTER_MODEL_FREE = "anthropic/claude-haiku-5.5";
  try {
    mock.queue.push("guardrail");
    const before = mock.log.length;
    const copy = await W.generateFreeCopy(row(uid()));
    assert.ok(copy, "AI copy accepted from the allowed model");
    const calls = mock.log.slice(before).filter((l) => l.provider === "openrouter");
    assert.match(calls[0].body.model, /^anthropic\//, "tried Claude first");
    assert.equal(calls.at(-1).body.model, "google/gemini-9-flash", "then the best allowed fast model (Flash ranks above GPT mini; never an embedding model)");
  } finally {
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.OPENROUTER_MODEL_FREE;
  }
});
