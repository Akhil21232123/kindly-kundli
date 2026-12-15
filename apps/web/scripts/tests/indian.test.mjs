// Output filter: Indian names everywhere; coarse mode drops degrees and shrinks dates to years (QA v4.1 M1, B2).
import assert from "node:assert/strict";
import { test } from "node:test";
import { indianDeep, indianText } from "../../src/lib/indian.ts";

test("Western signs and English planet names become rashis and grahas", () => {
  assert.equal(indianText("Kabir's Saturn is debilitated in Aries"), "Kabir's Shani is debilitated in Mesha");
  assert.equal(indianText("Duo's Jupiter is exalted in Cancer"), "Duo's Guru is exalted in Karka");
  assert.equal(indianText("Venus 27.60° Sagittarius"), "Shukra 27.60° Dhanu");
  assert.equal(indianText("Sun in Leo, Mercury in Leo"), "Surya in Simha, Budh in Simha");
  assert.equal(indianText("Cancelled because: Mars in Scorpio"), "Cancelled because: Mangal in Vrishchika");
  assert.doesNotMatch(indianText("Sun sign Leo (Western)"), /Western|Leo/);
});

test("coarse mode drops degrees and exact dates", () => {
  assert.equal(indianText("Moon 1.40° Virgo (earth, dual)", true), "Chandra Kanya (earth, dual)");
  assert.equal(indianText("Rahu-Jupiter (2025-03-17 to 2027-08-10)", true), "Rahu-Guru (2025 to 2027)");
  assert.equal(indianText("Guru Antardasha 17 Mar 2025 → 10 Aug 2027", true), "Guru Antardasha 2025 → 2027");
});

test("names people typed are never changed; degree fields go in coarse mode", () => {
  const out = indianDeep({ a_nick: "Leo", b: { label: "Venus" }, remark: "Leo's Venus in Leo", planets: [{ planet: "Venus", degree: 12.3, sign: "Leo" }] }, true, ["Leo", "Venus"]);
  assert.equal(out.a_nick, "Leo");
  assert.equal(out.b.label, "Venus");
  assert.equal(out.remark, "Leo's Venus in Leo".replace(/in Leo$/, "in Simha"));
  assert.equal(out.planets[0].degree, undefined);
  assert.equal(out.planets[0].sign, "Simha");
});

test("coarse mode shrinks dates inside label fields too (paid timeline), but keeps names", () => {
  const out = indianDeep({ timeline: [{ date: "2027-08-10", label: "10 Aug 2027", text: "Tara enters Rahu–Shani" }], a: { label: "Tara" } }, true, ["Tara"]);
  assert.equal(out.timeline[0].date, "2027");
  assert.equal(out.timeline[0].label, "2027");
  assert.equal(out.a.label, "Tara");
  assert.equal(indianText("from Aug 2027", true), "from 2027");
});
