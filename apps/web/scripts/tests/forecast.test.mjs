// Daily Kalesh: computed from transits only (no dice); avoid/vibe follow Chandrashtama and labha (11th) rules.
import assert from "node:assert/strict";
import { test } from "node:test";
import { forecast, kaleshFactors } from "../../src/lib/engagement/forecast.ts";

const P = (sign_index, extra = {}) => ({ sign: "", rashi: "", sign_index, retrograde: false, ...extra });
const t = { date: "2027-01-01", planets: { Moon: P(4, { nakshatra: "Magha" }), Saturn: P(11), Mars: P(2), Jupiter: P(3), Rahu: P(11), Ketu: P(5), Mercury: P(8), Venus: P(9), Sun: P(8) } };

test("same inputs → same score, and the score has no randomness", () => {
  const a = forecast(4, "2027-01-01", t), b = forecast(4, "2027-01-01", t);
  assert.equal(a.kalesh, b.kalesh);
  const sum = kaleshFactors(4, t).reduce((s, x) => s + x.weight, 0);
  assert.equal(a.kalesh, Math.max(3, Math.min(97, 30 + sum)));
});

test("avoid = the Moon sign in Chandrashtama today; vibe = the sign whose 11th the Moon is in", () => {
  const f = forecast(0, "2027-01-01", t);           // today's Moon in Simha (4)
  // counting inclusively, Simha is the 8th sign from Makara: Makara Moons have Chandrashtama
  assert.equal(f.avoid.rashi, "Makara");
  // and the 11th from Tula (labha)
  assert.equal(f.vibe.rashi, "Tula");
});

test("Tara Bala joins in when the birth nakshatra is known", () => {
  const withTara = kaleshFactors(4, t, 9);          // janma Magha, today Magha → Janma tara
  assert.ok(withTara.some((x) => x.label.startsWith("Tara Bala: Janma")));
  assert.ok(!kaleshFactors(4, t, null).some((x) => x.label.startsWith("Tara Bala")));
});
