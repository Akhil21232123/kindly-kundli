// Your 2027 composition + Cosmic ID copy: privacy of free views, variety, banned topics.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { composeYear } from "../../src/lib/year/compose.ts";
import { BANNED, LORD_COUPLETS, YONI_LINE, seeded } from "../../src/lib/copy/id-lines.ts";
import { MONTH_LINE, THEME, YEAR_LINE, SHANI_LINE } from "../../src/lib/year/lines.ts";

const Y = JSON.parse(readFileSync(new URL("./fixtures/year-2027-riya.json", import.meta.url), "utf8"));

test("free 2027 view never carries the twelve months", () => {
  const free = composeYear(Y, { focus: "love" }, "abc12345", false);
  assert.equal("months" in free, false);
  assert.equal(free.strip.length, 12);
  assert.ok(free.best.line && free.toughest.line);
});

test("full 2027 months are varied: no identical consecutive lines, Shani note only when a phase starts", () => {
  const full = composeYear(Y, { focus: "career" }, "abc12345", true);
  assert.equal(full.months.length, 12);
  for (let i = 1; i < 12; i++) assert.notEqual(full.months[i].line, full.months[i - 1].line, `month ${i + 1} repeats`);
  const shani = full.months.filter((m) => m.shani).length;
  assert.ok(shani <= 2, `shani note shown ${shani} times`);
  for (const m of full.months) assert.match(m.line, /^[A-Z]/);
});

test("copy banks are clean (no caste/religion/body/outcome words)", () => {
  const all = [
    ...Object.values(LORD_COUPLETS).flat(2), ...Object.values(YONI_LINE), ...Object.values(MONTH_LINE).flat(),
    ...Object.values(THEME).flat(), ...Object.values(YEAR_LINE).flat(), ...Object.values(SHANI_LINE),
  ];
  for (const l of all) assert.equal(BANNED.test(l), false, l);
});

test("seeded picks are deterministic", () => {
  assert.equal(seeded([1, 2, 3, 4], "X1"), seeded([1, 2, 3, 4], "X1"));
});
