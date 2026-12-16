// Writer v5 (15 Dec 2026): specificity validators + prompts for Rashi Patra, Daily, 2027 and the paid report.
// Good and bad sample outputs for every validator. Pure: no network, no DB.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { forecast } from "../../src/lib/engagement/forecast.ts";
import { ANON, chartFacts, factPool } from "../../src/lib/writer/facts.ts";
import { anchorsIn, FILLER, isSpecific, numbersBacked } from "../../src/lib/writer/jyotish.ts";
import { dailyFacts, dailyKey, dailyPrompt, validateDaily } from "../../src/lib/writer/daily-prompt.ts";
import { idPrompt, validateReading } from "../../src/lib/writer/id.ts";
import { reportPrompt, STYLE } from "../../src/lib/writer/prompts.ts";
import { validateFreeCopy, validatePart } from "../../src/lib/writer/validate.ts";
import { validateYearFree, validateYearMonths, yearFacts, yearFreePrompt, yearMonthsPrompt } from "../../src/lib/writer/year.ts";
import { BANNED } from "../../src/lib/copy/id-lines.ts";

const J = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const CHART = J("./fixtures/chart-v5.json");
const YEAR = J("./fixtures/year-v5.json");
const TRANSITS = J("./fixtures/transits-v5.json");
const OLD = J("./fixture-matches.json")[0]; // engine v4 shapes: must keep working
const ANS = { focus: "career", status: "student", life: "single", lesson: "patience" };

test("jyotish kit: anchors, specificity, numbers, filler", () => {
  assert.ok(anchorsIn("Your Moon in Leo").has("chandra") && anchorsIn("Your Moon in Leo").has("simha"));
  const facts = [{ title: "Person A's Guru in Karka (exalted)", evidence: ["Guru 14° Karka, house 9"] }];
  assert.ok(isSpecific("Guru sits exalted in Karka, so teachers find you.", facts));
  assert.ok(!isSpecific("You are a wonderful person with big dreams.", facts));
  assert.ok(!isSpecific("Shani makes you patient.", facts), "an anchor the cited fact does not carry is not specific");
  assert.ok(numbersBacked("Guru in house 9", facts) && !numbersBacked("Guru in house 10", facts));
  assert.ok(FILLER.test("Trust the process, the stars align for you"));
  assert.ok(!FILLER.test("Shani asks for routine."));
  assert.match(STYLE, /never calculate astrology/i);
});

test("v5 chart facts: nakshatra lore, dispositor, lagna lord, Ashtakavarga, new yogas; v4 charts still work", () => {
  const f = chartFacts(CHART, "a", ANON);
  const ids = f.map((x) => x.id);
  for (const id of ["chart.a.nakshatra", "chart.a.lagna", "chart.a.ashtakavarga"]) assert.ok(ids.includes(id), id);
  assert.match(f.find((x) => x.id === "chart.a.nakshatra").evidence.join(" "), /deity Aryaman/);
  assert.ok(ids.some((i) => i.startsWith("chart.a.yoga.raja_")), "Raja yoga fact");
  // core fact never carries the tropical sun sign (it would be translated into a wrong rashi)
  assert.doesNotMatch(f.find((x) => x.id === "chart.a.core").evidence.join(" "), /Western/);
  // v4 match fixture (no v5 fields) still builds a pool
  assert.ok(factPool(OLD, ANON, "match").length > 10);
});

test("Rashi Patra: prompt carries the v5 facts and no birth data; validator wants a specific, cited reading", () => {
  const { prompt, ids, facts } = idPrompt({ chart: CHART });
  assert.match(prompt, /deity Aryaman/);
  for (const bad of ["2003", "22:40", "Jaipur", "26.91"]) assert.equal(prompt.includes(bad), false, bad);
  const good = "Your Chandra sits in Uttara Phalguni, ruled by Surya with Aryaman as its deity, so you are the friend who signs the group contract and actually keeps it. A Raja yoga from Mangal and Guru aspecting each other gives you real backing. Rahu running your era keeps you hungry, so point that hunger at one skill.";
  assert.ok(validateReading({ reading: good, cites: ["chart.a.nakshatra", "chart.a.yoga.raja_jupiter_mars"] }, ids, facts));
  assert.equal(validateReading({ reading: good.replace("one skill.", "one skill, yaar, bas."), cites: ["chart.a.nakshatra", "chart.a.yoga.raja_jupiter_mars"] }, ids, facts), null, "Hinglish filler is rejected");
  const generic = "You have a beautiful soul and a big heart, and the universe has plans for you. Keep shining and keep smiling because good things are coming your way this year, and you deserve every single one of them, truly and fully, yaar.";
  assert.equal(validateReading({ reading: generic, cites: ["chart.a.nakshatra", "chart.a.core"] }, ids, facts), null);
  const unanchored = "You are the friend who signs the group contract and actually keeps it, because loyalty is your whole personality. People trust you with plans and secrets, and you handle both with style, honestly better than most people you know, yaar, every time.";
  assert.equal(validateReading({ reading: unanchored, cites: ["chart.a.nakshatra"] }, ids, facts), null, "names nothing from its facts");
});

test("paid report: numbers must come from cited facts; generic paragraphs are rejected", () => {
  const m = structuredClone(OLD);
  const { facts, spec } = reportPrompt(m, "match", "partner");
  const ids = new Set(facts.map((f) => f.id));
  const kootaTotal = facts.find((f) => f.id === "koota.total");
  const total = kootaTotal.title.match(/[\d.]+/)[0];
  const para = (text, cites) => ({ text, cites });
  const base = { sections: spec.sections.map((s) => ({ id: s.id, paragraphs: [] })), verdict: para(`Guna Milan ${total}/36 says workable.`, ["koota.total"]) };
  const one = (p) => validatePart({ sections: [{ id: "chemistry", paragraphs: [p] }] }, { sections: [{ id: "chemistry", min: 1, max: 1 }] }, ids, facts);
  assert.ok(one(para(`Your Guna Milan is ${total} of 36: workable, with effort on the hard kootas and a lot of patience from both of you.`, ["koota.total"])).ok);
  const wrongNum = one(para(`Your Guna Milan is 35 of 36: basically soulmates, no effort needed from anyone at all, ever, honestly.`, ["koota.total"]));
  assert.ok(!wrongNum.ok && wrongNum.errors.some((e) => /number/.test(e)));
  const generic = one(para("You two just get each other and the vibes are immaculate, honestly, and everything happens for a reason.", ["koota.total"]));
  assert.ok(!generic.ok && generic.errors.some((e) => /generic|filler/.test(e)));
  void base;
});

test("free copy: strict on new writes, lenient on cached copy read back", () => {
  const facts = factPool(OLD, ANON, "free");
  const aId = facts.find((f) => f.id.startsWith("chart.a.placement"))?.id ?? "chart.a.core";
  const copy = {
    roasts: [{ key: "a", text: "Honestly such a sweet human, nothing to roast here at all today.", cites: [aId] },
      { key: "b", text: "Also very sweet, nothing to roast, love that for them a lot.", cites: ["chart.b.core"] }],
    teasers: [{ id: "fight_trigger", title: "The fight you keep having" }, { id: "red_flag_ranking", title: "Ranked: the flags" }, { id: "survival_tip", title: "How to survive this" }],
  };
  const strict = validateFreeCopy(copy, facts, ANON);
  assert.ok(!strict.ok && strict.errors.some((e) => /generic/.test(e)));
  assert.ok(validateFreeCopy(copy, facts, ANON, false).ok);
});

test("2027: facts cite-able, answers included, no dasha dates; validators good and bad", () => {
  const F = yearFacts(YEAR, ANS, false);
  const text = F.map((f) => f.text).join("\n");
  assert.match(text, /Ashtakavarga support/);
  assert.match(text, /career/);
  assert.doesNotMatch(text, /\d{4}-\d{2}-\d{2}/, "no exact dates in year facts");
  assert.ok(!F.some((f) => f.id === "Y.lagna"), "lagna double transit is paid-only");
  assert.ok(yearFacts(YEAR, ANS, true).some((f) => f.id === "Y.lagna"));
  assert.match(yearFreePrompt(YEAR, ANS).prompt, /Y\.answers/);
  assert.match(yearMonthsPrompt(YEAR, ANS).prompt, /pratyantardasha/);
  const it = (t, c) => ({ text: t, cites: c });
  const free = {
    headline: it("For your career focus, Guru's strong support makes this a build-up year, with Shani asking for routine.", ["Y.shape", "Y.jupiter", "Y.answers"]),
    jupiter: it("Guru sits in your twelfth from Chandra most of the year, a testing house, but strong Ashtakavarga support means quiet study pays off.", ["Y.jupiter"]),
    saturn: it("Shani in your seventh from Chandra tests partnerships with very thin support, so keep group projects in writing and deadlines early.", ["Y.saturn"]),
    rahu: it("Rahu in your fifth from Chandra makes study and creative work obsessive, so pick one subject and go deep, not wide.", ["Y.rahu"]),
    ketu: it("Ketu in your eleventh from Chandra is classically kind, so trimming your circle of friends will feel lighter than expected.", ["Y.ketu"]),
    best: it("February is your best month because Guru in your eleventh from Chandra has strong support: ask seniors for that recommendation then.", ["Y.shape"]),
    toughest: it("January is hardest as Shani presses your seventh from Chandra; say no to extra commitments and protect your study hours.", ["Y.shape"]),
  };
  const v = validateYearFree(free, F);
  assert.ok(v.ok, v.ok ? "" : v.errors.join("; "));
  const bad = structuredClone(free);
  bad.rahu = it("This year the universe has plans for you, so stay positive and keep working hard every single day.", ["Y.rahu"]);
  bad.best = it("February works because Guru is in Leo with seven bindus helping you out a lot this time.", ["Y.shape"]);
  const r = validateYearFree(bad, F);
  assert.ok(!r.ok && r.errors.some((e) => /rahu/.test(e)) && r.errors.some((e) => /best/.test(e)));
  const mo = (happening, i, d = `Keep a fixed study slot in month ${["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"][i]}.`) =>
    ({ happening, do: d, avoid: "Avoid saying yes to every extra plan.", cites: [`Y.m${String(i + 1).padStart(2, "0")}`] });
  const months = Array.from({ length: 12 }, (_, i) => mo(`Month ${i}`, i));
  assert.ok(!validateYearMonths({ months }, yearFacts(YEAR, ANS, true)).ok);
  const ok = Array.from({ length: 12 }, (_, i) => mo("Shani and Guru set the tone here from your Chandra. Keep your days simple, finish one pending application, and rest well.", i));
  const vm = validateYearMonths({ months: ok }, yearFacts(YEAR, ANS, true));
  assert.ok(vm.ok, vm.ok ? "" : vm.errors.slice(0, 3).join("; "));
  const missing = structuredClone(ok); missing[3].cites = ["Y.m01"];
  assert.ok(!validateYearMonths({ months: missing }, yearFacts(YEAR, ANS, true)).ok, "each month must cite its own month fact");
});

test("Daily: panchang + tara facts, cache key, validator", () => {
  const f = forecast(CHART.moon.sign_index, "2026-12-15", TRANSITS, CHART.moon.nakshatra_index, CHART.ashtakavarga.bav.Moon);
  assert.ok(f.panchang && f.panchang.rahu_kaal);
  assert.equal(dailyKey(f), `2026-12-15:${f.rashi}:${f.taraIdx}:${f.avBucket}`);
  const F = dailyFacts(f);
  assert.ok(F.some((x) => x.id === "D.panchang") && F.some((x) => x.id === "D.tara"));
  assert.doesNotMatch(F.map((x) => x.text).join(" "), /\d{1,2}:\d{2}/, "no Rahu Kaal clock time in facts");
  assert.match(dailyPrompt(f, F), /Tara Bala/);
  const good = { line: { text: "Vipat tara today, the danger star, so your Chandra is on edge even with Kumbha's support. Mangalavara plus Mangal in your twelfth means double-check every text before sending.", cites: ["D.tara", "D.panchang", "D.mangal"] },
    tip: { text: "Reply to the tricky message after lunch, not before.", cites: ["D.tara"] } };
  const v = validateDaily(good, F, BANNED);
  assert.ok(v.ok, v.ok ? "" : v.errors.join("; "));
  const bad = { line: { text: "Today is a great day to shine and trust the process because the stars align for you, my friend, truly.", cites: ["D.tara"] }, tip: { text: "Leave at 4:30 pm.", cites: ["D.rahu_kaal"] } };
  const r = validateDaily(bad, F, BANNED);
  assert.ok(!r.ok && r.errors.some((e) => /filler|generic/.test(e)) && r.errors.some((e) => /digits/.test(e)));
});
