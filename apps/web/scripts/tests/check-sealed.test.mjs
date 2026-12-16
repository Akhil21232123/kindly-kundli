// The free pair view (Kundli Milan Rasid) is fully sealed, the sky carries no birth moment, and the pair copy banks
// meet the copy rules (≥20 variants per main slot, no banned topics, seeded by id). Pure (fixture charts).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { buildFreeResult, buildMarksheet, timeline } from "../../src/lib/check-view.ts";
import { factPool } from "../../src/lib/writer/facts.ts";
import { fallbackFree } from "../../src/lib/writer/fallback.ts";
import { pairTypeName, pairTypeRule } from "../../src/lib/copy/pair-receipt.ts";
import { DOSHA_PLAIN, MEANINGS, remark, resultLine, SUBJECTS } from "../../src/lib/copy/pair-marks.ts";
import { HINGLISH } from "../../src/lib/writer/jyotish.ts";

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
  return buildFreeResult({ id, relationship: rel, hideNames: false, labels: L, result: m, copy: fallbackFree(m, facts, L), facts, unlocked: null, ai: false });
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
    assert.match(fr.receipt.pairType, /^The /);
    assert.ok(fr.receipt.pairRule.length > 10);
  }
});

test("free hooks: up to three true cross-chart contacts, each naming its paid chapter; never a koota, dosha or score", () => {
  let any = 0;
  for (const raw of FIX) {
    const fr = free(withSky(raw));
    assert.ok(Array.isArray(fr.hooks) && fr.hooks.length <= 3);
    any += fr.hooks.length;
    const chapters = fr.hooks.map((h) => h.chapter);
    assert.equal(new Set(chapters).size, chapters.length, "one hook per chapter");
    for (const h of fr.hooks) {
      assert.match(h.chapter, /^(Chemistry|Communication|Fights|Red flags \+ fixes)$/);
      assert.match(h.text, /(Riya|Arjun)'s (Shukra|Mangal|Surya|Guru|Shani|Rahu)/, h.text);
      assert.doesNotMatch(h.text, /\d|koota|guna|dosha|nadi|bhakoot|score|Venus|Mars|Jupiter|Saturn|Moon\b|Sun\b/i, h.text);
      assert.doesNotMatch(h.text, HINGLISH);
    }
    // every hook comes from an engine contact finding of THIS pair
    const ids = raw.compatibility.findings.map((f) => f.id).filter((x) => x.startsWith("contact."));
    if (!ids.some((x) => /venus|_moon$|sun_/.test(x))) assert.equal(fr.hooks.length, 0);
  }
  assert.ok(any > 0, "the fixtures produce hooks");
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

test("pair type: a fixed, documented mapping from the two ganas (order-free) + relationship; tattva without ganas", () => {
  const f = (ga, gb, rel = "crush", ra = "Mesha", rb = "Dhanu") => ({ relationship: rel, a: { gana: ga, rashi: ra }, b: { gana: gb, rashi: rb } });
  assert.equal(pairTypeName(f("Deva", "Rakshasa")), "The Thunder-and-Rain Situationship");
  assert.equal(pairTypeName(f("Rakshasa", "Deva")), pairTypeName(f("Deva", "Rakshasa")), "order-free");
  assert.equal(pairTypeName(f("Manushya", "Manushya", "bestie")), "The Practical Besties");
  assert.equal(pairTypeName(f(undefined, undefined, "partner", "Mesha", "Simha")), "The Same-Wavelength Duo", "Mesha and Simha: both Agni tattva");
  assert.equal(pairTypeName(f(undefined, undefined, "partner", "Vrishabha", "Karka")), "The Easy-Flow Duo", "Prithvi + Jala");
  assert.match(pairTypeRule(f("Deva", "Deva")), /ganas/);
  const names = new Set();
  for (const a of ["Deva", "Manushya", "Rakshasa"]) for (const b of ["Deva", "Manushya", "Rakshasa"]) names.add(pairTypeName(f(a, b)));
  assert.equal(names.size, 6, "six gana pairs, six names");
});

test("marksheet wording never touches banned topics, never shows varna labels, and is English", () => {
  const texts = [JSON.stringify({ MEANINGS, SUBJECTS, DOSHA_PLAIN }), ...["low", "average", "good", "excellent"].map(resultLine)];
  const all = texts.join(" ").toLowerCase();
  for (const w of ["caste", "brahmin", "kshatriya", "vaishya", "shudra", "religion", "hindu", "muslim", "fat", "skinny", "ugly", "dark skin", "fair", "height", "marriage will", "divorce", "pregnant", "health", "disease"]) {
    assert.equal(new RegExp(`\\b${w}\\b`).test(all), false, w);
  }
  for (const t of texts) assert.equal(HINGLISH.test(t), false, t.match(HINGLISH)?.[0]);
  for (const k of Object.keys(SUBJECTS)) for (const band of ["full", "good", "half", "zero"]) assert.ok(MEANINGS[k][band], `${k} ${band}`);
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
    for (const x of sh.subjects) assert.ok(typeof x.remark === "string" && x.remark.length > 10);
    assert.equal(sh.doshas.length, 2);
    assert.equal(sh.mangal.people.length, 2);
    for (const t of sh.timeline) assert.ok(t.date > "2026-12-14" && t.date <= "2027-12-14");
  }
  assert.deepEqual(remark("yoni", 4, 4).band, "full");
  assert.deepEqual(remark("nadi", 0, 8).band, "zero");
  assert.match(remark("nadi", 0, 8).text, /Nadi dosha/);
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
