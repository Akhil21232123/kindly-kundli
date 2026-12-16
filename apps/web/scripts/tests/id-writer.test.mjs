// Cosmic ID AI reading: the prompt carries only computed facts (no nickname, no birth data); validation rules.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { idPrompt, validateReading } from "../../src/lib/writer/id.ts";

const chart = JSON.parse(readFileSync(new URL("./fixtures/chart-riya.json", import.meta.url), "utf8"));

test("ID prompt has facts only: no name, no birth date/time/place", () => {
  const { prompt, ids } = idPrompt({ chart });
  assert.ok(ids.size > 5);
  assert.ok(prompt.includes("Uttara Phalguni"));
  for (const bad of ["Riya", "2003", "22:40", "Jaipur", "1269515"]) assert.equal(prompt.includes(bad), false, bad);
});

test("reading validation: cites must exist, 30-105 words, no digits, no Western signs, no Hinglish, no banned topics", () => {
  const { ids } = idPrompt({ chart });
  const cite = [...ids].slice(0, 2);
  const good = "Your Chandra sits in Uttara Phalguni, so you are the friend who plans the trip and then carries everyone through it. Rahu running your show keeps you hungry for something big, and your steady Shani patience means you actually get there.";
  assert.ok(validateReading({ reading: good, cites: cite }, ids));
  assert.equal(validateReading({ reading: good, cites: ["chart.a.fake"] }, ids), null);
  assert.equal(validateReading({ reading: good + " Since 2003.", cites: cite }, ids), null);
  assert.equal(validateReading({ reading: good.replace("Uttara Phalguni", "Virgo"), cites: cite }, ids), null);
  assert.equal(validateReading({ reading: "Too short.", cites: cite }, ids), null);
  assert.equal(validateReading({ reading: good.replace("get there.", "get there, yaar."), cites: cite }, ids), null, "Hinglish");
});
