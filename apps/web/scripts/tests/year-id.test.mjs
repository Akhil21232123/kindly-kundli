// Your 2027 composition + Rashi Patra fallback facts: privacy of free views, fact lines only (no banks), English.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { composeYear } from "../../src/lib/year/compose.ts";
import { BANNED } from "../../src/lib/copy/id-lines.ts";
import { SHANI_LINE, RETRO_LINE, HOUSE, BAND_WORD, FOCUS_LABEL } from "../../src/lib/year/lines.ts";
import { HINGLISH } from "../../src/lib/writer/jyotish.ts";
import { idFacts } from "../../src/lib/writer/id-facts.ts";

const Y = JSON.parse(readFileSync(new URL("./fixtures/year-2027-riya.json", import.meta.url), "utf8"));
const CHART = JSON.parse(readFileSync(new URL("./fixtures/chart-riya.json", import.meta.url), "utf8"));

test("free 2027 view never carries the twelve months; text slots wait for the AI, fact lines stand in", () => {
  const free = composeYear(Y, { focus: "love" }, false);
  assert.equal("months" in free, false);
  assert.equal(free.strip.length, 12);
  assert.equal(free.headline, null);
  assert.ok(free.shape.startsWith("A ") && free.shape.includes("Best month"));
  assert.ok(free.best.line === null && free.best.facts.length === 0 && /^\w+ is a \w+ month\. /.test(free.best.hook)); // free months: hook only
  for (const t of free.themes) { assert.equal(t.line, null); assert.match(t.fact, /from your Chandra/); }
});

test("same chart → same 2027 (deterministic: no seeded picks); months lead with a fact line; Shani note only when a phase starts", () => {
  const a = composeYear(Y, { focus: "career" }, true), b = composeYear(Y, { focus: "career" }, true);
  assert.deepEqual(a, b);
  assert.equal(a.months.length, 12);
  for (const m of a.months) assert.match(m.facts[0], /^(Surya|Mangal|Budh|Guru|Shukra|Shani|Rahu|Ketu) in \w+, \d+(st|nd|rd|th) from Chandra/);
  assert.ok(a.months.filter((m) => m.shani).length <= 2);
});

test("2027 and Rashi Patra wording is English with Jyotish terms only, and clean", () => {
  const free = composeYear(Y, { focus: "peace" }, true);
  const all = [JSON.stringify(free), ...Object.values(SHANI_LINE), ...Object.values(RETRO_LINE), ...Object.values(HOUSE).map((h) => h.area),
    ...Object.values(BAND_WORD), ...Object.values(FOCUS_LABEL), JSON.stringify(idFacts(CHART))];
  for (const l of all) { assert.equal(BANNED.test(l), false, l); assert.equal(HINGLISH.test(l), false, `${l.match(HINGLISH)?.[0]} in ${l.slice(0, 80)}`); }
});

test("Rashi Patra fallback facts: labelled, Indian names, no digits (public view)", () => {
  const f = idFacts(CHART);
  assert.ok(f.length >= 3);
  assert.equal(f[0].k, "Chandra nakshatra");
  const json = JSON.stringify(f);
  assert.equal(/\d/.test(json), false, json.match(/.{20}\d.{20}/)?.[0]);
  assert.equal(/\b(Moon|Sun|Mars|Venus|Jupiter|Saturn|Mercury|Aries|Taurus|Gemini|Leo|Virgo|Libra|Scorpio|Sagittarius|Capricorn|Aquarius|Pisces)\b/.test(json), false, json);
});
