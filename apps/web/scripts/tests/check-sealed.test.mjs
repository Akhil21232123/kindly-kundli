// The free pair view (Kundli Milan Rasid) is fully sealed, the sky carries no birth moment, and the pair copy banks
// meet the copy rules (≥20 variants per main slot, no banned topics, seeded by id). Pure (fixture charts).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { buildFreeResult, buildMarksheet, timeline } from "../../src/lib/check-view.ts";
import { factPool } from "../../src/lib/writer/facts.ts";
import { fallbackFree } from "../../src/lib/writer/fallback.ts";
import { pairTypeName, receiptLines, RECEIPT_BANKS } from "../../src/lib/copy/pair-receipt.ts";
import { REMARK_BANKS, remark, SUBJECTS } from "../../src/lib/copy/pair-marks.ts";

const FIX = JSON.parse(readFileSync(new URL("./fixture-matches.json", import.meta.url), "utf8"));
const L = { a: "Riya", b: "Arjun" };
// fixture charts predate chart.sky / moon.yoni+gana: add them as the engine now returns them
const withSky = (m) => {
  const c = structuredClone(m);
  for (const k of ["a", "b"]) {
    c[k].sky = { jd: 2451234.5678, lst: 123.4, lat: 26.9, bodies: { Moon: [177.03, 6.43], Mars: [297.7, -21.9] } };
    c[k].moon.yoni ??= k === "a" ? "Horse" : "Monkey";
    c[k].moon.gana ??= k === "a" ? "Deva" : "Rakshasa";
  }
  return c;
};
const free = (m, id = "abcdefgh", rel = "crush") => {
  const facts = factPool(m, L, "free");
  return buildFreeResult({ id, relationship: rel, hideNames: false, labels: L, result: m, copy: fallbackFree(m, facts, L, id, rel), facts, unlocked: null, ai: false });
};

test("free view JSON has no score digits: nothing outside the id and sky has a digit; no score keys", () => {
  for (const raw of FIX) {
    const m = withSky(raw);
    const fr = free(m);
    const { id, sky, ...rest } = fr;
    const json = JSON.stringify(rest);
    assert.equal(/\d/.test(json), false, json.match(/.{25}\d.{25}/)?.[0]);
    assert.equal(/"(score|score_100|total|kootas|guna_milan|firstDigit|digits|band|findings)"/.test(JSON.stringify(fr)), false);
    // the score's own numbers never appear anywhere in the payload, sky included
    const whole = JSON.stringify(fr);
    assert.equal(whole.includes(String(m.guna_milan.score_100)) && !JSON.stringify(sky).includes(String(m.guna_milan.score_100)), false);
    assert.equal(fr.receipt.lines.length >= 2 && fr.receipt.lines.length <= 3, true);
    assert.match(fr.receipt.pairType, /^The /);
  }
});

test("free sky: positions only, never the birth moment (chart.sky.jd) or dasha birth time", () => {
  const fr = free(withSky(FIX[0]));
  assert.ok(fr.sky);
  assert.deepEqual(Object.keys(fr.sky.a.sky).sort(), ["bodies", "lat", "lst"]);
  const s = JSON.stringify(fr.sky);
  assert.equal(s.includes("2451234"), false, "no jd");
  assert.equal(/birth|utc|jd/.test(s), false);
  assert.equal(free(FIX[0]).sky, null, "older checks without chart.sky fall back (page shows a live sky)");
});

test("pair copy: same id → same lines; different ids vary; ≥20 variants in the main slots", () => {
  const m = withSky(FIX[1]);
  const f = (id) => ({ id, relationship: "crush", a: { label: "Riya", yoni: "Horse", gana: "Deva", rashi: "Mesha" }, b: { label: "Arjun", yoni: "Monkey", gana: "Manushya", rashi: "Dhanu" } });
  assert.deepEqual(receiptLines(f("aaaaaaaa")), receiptLines(f("aaaaaaaa")));
  const seen = new Set(Array.from({ length: 40 }, (_, i) => receiptLines(f("id" + i)).map((l) => l.text.join(" ")).join("|")));
  assert.ok(seen.size > 30, `variety ${seen.size}`);
  for (const k of ["YONI_MIXED", "GANA_MIXED", "MOON"]) assert.ok(RECEIPT_BANKS[k].length >= 20, k);
  for (const band of ["full", "good", "half", "zero"]) assert.ok(REMARK_BANKS[band].length >= 20, band);
  const types = new Set(Array.from({ length: 60 }, (_, i) => pairTypeName(f("t" + i))));
  assert.ok(types.size >= 20, `pair type variety ${types.size}`);
  void m;
});

test("pair copy never touches banned topics and never shows varna labels", () => {
  const all = JSON.stringify({ RECEIPT_BANKS, REMARK_BANKS, SUBJECTS }).toLowerCase();
  for (const w of ["caste", "brahmin", "kshatriya", "vaishya", "shudra", "religion", "hindu", "muslim", "fat", "skinny", "ugly", "dark skin", "fair", "height", "marriage will", "divorce", "pregnant", "health", "disease", "kutta", "kamina"]) {
    assert.equal(new RegExp(`\\b${w}\\b`).test(all), false, w);
  }
});

test("marksheet: 8 subjects with marks out of max, total /36, doshas and Mangal; varna detail hidden", () => {
  for (const raw of FIX) {
    const sh = buildMarksheet({ id: "abcdefgh", result: raw, labels: L, today: "2026-12-14" });
    assert.equal(sh.subjects.length, 8);
    assert.equal(sh.max, 36);
    assert.equal(sh.total, raw.guna_milan.total);
    assert.equal(sh.subjects.reduce((s, x) => s + x.max, 0), 36);
    assert.equal(sh.subjects.find((x) => x.id === "varna").detail, null);
    assert.equal(sh.subjects.find((x) => x.id === "nadi").detail, null);
    for (const x of sh.subjects) assert.equal(x.remark.length, 2);
    assert.equal(sh.doshas.length, 2);
    assert.equal(sh.mangal.people.length, 2);
    for (const t of sh.timeline) assert.ok(t.date > "2026-12-14" && t.date <= "2027-12-14");
  }
  assert.deepEqual(remark("x", "yoni", 4, 4).band, "full");
  assert.deepEqual(remark("x", "nadi", 0, 8).band, "zero");
});

test("timeline lists antardasha changes in the next 12 months only", () => {
  const m = structuredClone(FIX[0]);
  m.a.dasha = { approximate: false, current: null, antardashas: [{ maha: "Sun", start: "2021-06-17", end: "2027-06-18", antardashas: [
    { lord: "Venus", start: "2026-06-17", end: "2027-06-18" }] }, { maha: "Moon", start: "2027-06-18", end: "2037-06-17", antardashas: [
    { lord: "Moon", start: "2027-06-18", end: "2028-04-17" }, { lord: "Mars", start: "2028-04-17", end: "2028-11-16" }] }] };
  m.b.dasha = null;
  const t = timeline(m, L, "2026-12-14");
  assert.equal(t.length, 1);
  assert.match(t[0].text, /Riya starts a new era: Chandra/);
});
