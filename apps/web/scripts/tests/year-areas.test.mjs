// Your 2027 v6: life areas (free shows two open, the rest locked with NO reading), travel verdict, months with do /
// avoid / good days, the area / month prompts and validators, and the mock AI's year answers. Pure: no network, no DB.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { composeYear } from "../../src/lib/year/compose.ts";
import { AREA_ORDER, areaFallback, focusArea, monthSpan, openAreas, travelLine } from "../../src/lib/year/areas.ts";
import { HINGLISH, WESTERN_SIGNS } from "../../src/lib/writer/jyotish.ts";
import { BANNED } from "../../src/lib/copy/id-lines.ts";
import { areasSchema, freeSchema, MONTHS_SCHEMA, validateYearAreas, validateYearFree, validateYearMonths, yearAreasPrompt, yearFreePrompt, yearMonthsPrompt } from "../../src/lib/writer/year.ts";
import { yearAnswer } from "./mock-ai.mjs";

const J = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const Y = J("./fixtures/year-v6.json");
const YN = J("./fixtures/year-v6-notime.json");
const OLD = J("./fixtures/year-v5.json");
const ANS = { focus: "career", status: "student", life: "single", lesson: "patience" };
const WESTERN_PLANETS = /\b(Sun|Moon|Mars|Mercury|Jupiter|Venus|Saturn)\b/;

test("free view: all nine areas with strength + peak months; two open in full; locked ones carry no reading at all", () => {
  for (const y of [Y, YN]) {
    const v = composeYear(y, ANS, false);
    assert.equal(v.areas.length, 9);
    assert.deepEqual(v.areas.map((a) => a.key), AREA_ORDER);
    const open = v.areas.filter((a) => a.open);
    assert.equal(open.length, 2);
    assert.ok(open.some((a) => a.key === "study"), "a student with a career focus gets Study open");
    assert.equal(v.lockedAreas, 7);
    for (const a of v.areas.filter((x) => !x.open)) {
      assert.deepEqual(Object.keys(a).sort(), ["about", "deva", "key", "open", "peaks", "strength", "title", "word"]);
    }
    for (const a of open) assert.ok(a.possible.length > 60 && a.succeed.length > 20 && a.evidence.length >= 1, a.key);
    const json = JSON.stringify(v);
    assert.equal("months" in v, false);
    assert.doesNotMatch(json, /good_days|goodDays/);
  }
});

test("open areas: focus first, then the strongest other area", () => {
  assert.equal(focusArea("career", "working"), "career");
  assert.equal(focusArea("career", "student"), "study");
  assert.equal(focusArea("peace"), "home");
  const keys = openAreas(Y.areas, "love");
  assert.equal(keys[0], "love");
  const rank = { strong: 4, good: 3, mixed: 2, quiet: 1, demanding: 0 };
  const others = Y.areas.filter((a) => a.key !== "love");
  const best = Math.max(...others.map((a) => rank[a.strength]));
  assert.equal(rank[Y.areas.find((a) => a.key === keys[1]).strength], best);
});

test("paid view: every area open, travel verdict, twelve months with do / avoid and good days", () => {
  const v = composeYear(Y, ANS, true);
  assert.ok(v.areas.every((a) => a.open && a.possible && a.succeed));
  const t = v.areas.find((a) => a.key === "travel");
  assert.ok(t.travel && /abroad|long trip|short trips|quiet/i.test(t.travel.line));
  assert.equal(v.months.length, 12);
  for (const m of v.months) { assert.ok(m.do && m.avoid); }
  assert.ok(v.months.some((m) => m.goodDays && new RegExp(m.name).test(m.goodDays)));
});

test("fallback wording: plain English, Indian names only, no outcome promises", () => {
  for (const y of [Y, YN]) {
    const v = composeYear(y, ANS, true);
    const text = JSON.stringify([v.areas, v.months.map((m) => [m.do, m.avoid])]);
    assert.equal(BANNED.test(text), false, text.match(BANNED)?.[0]);
    assert.equal(HINGLISH.test(text), false, text.match(HINGLISH)?.[0]);
    assert.equal(WESTERN_SIGNS.test(text), false, text.match(WESTERN_SIGNS)?.[0]);
    assert.equal(WESTERN_PLANETS.test(text), false, text.match(WESTERN_PLANETS)?.[0]);
    assert.doesNotMatch(text, /%|guarantee|will definitely/i);
    for (const a of y.areas) {
      const f = areaFallback(a);
      for (const s of f.possible.split(/(?<=\.)\s+/)) assert.ok(s.split(" ").length <= 40, s);
    }
  }
  assert.equal(monthSpan([2, 3, 4, 5, 6]), "February to June");
  assert.equal(monthSpan([4, 6, 7]), "April, June and July");
  assert.equal(monthSpan(Array.from({ length: 12 }, (_, i) => i + 1)), "all year");
  assert.match(travelLine(Y.travel), /2027/);
});

test("older rows without engine areas still compose (no areas section)", () => {
  const v = composeYear(OLD, ANS, true);
  assert.equal(v.areas, null);
  assert.equal(v.months.length, 12);
});

test("prompts: free gets only the open areas; paid areas gets all nine + travel; months ask for happening / do / avoid", () => {
  const f = yearFreePrompt(Y, ANS);
  assert.equal(f.open.length, 2);
  const ids = f.facts.map((x) => x.id);
  for (const k of AREA_ORDER) assert.equal(ids.includes(`A.${k}`), f.open.includes(k), k);
  assert.match(f.prompt, /very simple, normal English/);
  const a = yearAreasPrompt(Y, ANS);
  assert.deepEqual(a.keys, AREA_ORDER);
  assert.ok(a.facts.some((x) => x.id === "A.travel_verdict"));
  assert.match(a.prompt, /travel abroad/);
  assert.match(yearMonthsPrompt(Y, ANS).prompt, /"happening", "do", "avoid"/);
  for (const p of [f.prompt, a.prompt]) assert.doesNotMatch(p.split("FACTS")[1], /\d{4}-\d{2}-\d{2}/, "no exact dates in facts");
});

test("validators accept the mock model's answers and reject bad ones", () => {
  const f = yearFreePrompt(Y, ANS);
  const vf = validateYearFree(yearAnswer(freeSchema(f.open), f.prompt), f.facts, f.open, Y);
  assert.ok(vf.ok, vf.ok ? "" : vf.errors.join("; "));
  assert.deepEqual(Object.keys(vf.free.areas).sort(), [...f.open].sort());
  const a = yearAreasPrompt(Y, ANS);
  const good = yearAnswer(areasSchema(a.keys, a.travel), a.prompt);
  const va = validateYearAreas(good, a.facts, a.keys, Y);
  assert.ok(va.ok, va.ok ? "" : va.errors.join("; "));
  // wrong travel verdict, digits, guarantees, long sentences, missing area cite
  const bad = structuredClone(good);
  bad.travel.text = bad.travel.text.replace(/a real window to go abroad|a window for a long trip|mostly short trips|no clear travel window, a quiet year/, "nothing at all");
  bad.areas.love.possible = "Shukra will definitely bring you the person of your dreams in this fifth house year, and this is guaranteed to happen soon for you no matter what.";
  bad.areas.money.possible += " You get 50 percent more.";
  bad.areas.home.cites = ["A.love"];
  bad.areas.self.possible = "Surya moves " + "through your first house and keeps going on and on without any break at all because this sentence never stops and runs far too long for anyone who wants to read it on a small phone screen".repeat(1) + ".";
  const r = validateYearAreas(bad, a.facts, a.keys, Y);
  assert.ok(!r.ok);
  for (const k of ["travel", "love.possible", "money.possible", "home: must cite", "self.possible"]) assert.ok(r.errors.some((e) => e.startsWith(k)), `${k}: ${r.errors.join(" | ")}`);
  const m = yearMonthsPrompt(Y, ANS);
  const vm = validateYearMonths(yearAnswer(MONTHS_SCHEMA, m.prompt), m.facts);
  assert.ok(vm.ok, vm.ok ? "" : vm.errors.slice(0, 3).join("; "));
  assert.equal(vm.months.length, 12);
  const same = yearAnswer(MONTHS_SCHEMA, m.prompt); same.months[5].do = same.months[4].do;
  assert.ok(!validateYearMonths(same, m.facts).ok, "the same advice twice is rejected");
});

test("free (public) copy never carries dasha month spans; the owner's paid view does", () => {
  const free = JSON.stringify(composeYear(Y, ANS, false).areas);
  assert.doesNotMatch(free, /(Mahadasha|Antardasha|Pratyantardasha) \([^)]*\) runs/);
  const f = yearFreePrompt(Y, ANS);
  assert.doesNotMatch(f.facts.filter((x) => x.id.startsWith("A.") && x.id !== "A.travel_verdict").map((x) => x.text).join(" "), /dasha \([^)]*\) runs/);
  assert.match(JSON.stringify(composeYear(Y, ANS, true).areas), /\(sub-period\) runs/);
});
