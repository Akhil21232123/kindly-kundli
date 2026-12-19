// Daily Kalesh v2 paid report: facts come from the engine's day (fixtures/day-v5.json = GET /engage/day for
// 2026-12-15, Mumbai, the chart-v5 Chandra), the prompt carries the rules, and the validator rejects invented numbers,
// generic text, Hinglish filler, Western names, health / money-outcome / fear wording and unknown cites.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { forecast } from "../../src/lib/engagement/forecast.ts";
import { REPORT_SECTIONS, subjectOf } from "../../src/lib/engagement/day.ts";
import { todayIST } from "../../src/lib/engagement/time.ts";
import { BANNED } from "../../src/lib/copy/id-lines.ts";
import { validateDaily, dailyFacts } from "../../src/lib/writer/daily-prompt.ts";
import { reportComplete, reportFacts, reportKey, reportPrompt, REPORT_SCHEMA, SLOTS, validateReport } from "../../src/lib/writer/daily-report.ts";

const J = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const CHART = J("./fixtures/chart-v5.json"), TRANSITS = J("./fixtures/transits-v5.json"), DAY = J("./fixtures/day-v5.json");
const f = forecast(CHART.moon.sign_index, "2026-12-15", TRANSITS, CHART.moon.nakshatra_index);
const F = reportFacts(DAY, f);
const it = (text, cites) => ({ text, cites });

const HOURS = {
  D1: "Rog choghadiya opens the day at 7:03 am: keep it for routine work and no arguments, Mangal is loud.",
  D2: "Udveg runs until 9:48 am: clear inbox and chores, no new starts, no big asks yet.",
  D3: "Char choghadiya is for errands and travel, but it overlaps Yamaganda, so move around without starting anything new.",
  D4: "Labh choghadiya from 11:10 am to 12:33 pm is today's best clean window: pitch, apply, start the important thing.",
  D5: "Amrit choghadiya is golden, yet Gulika Kaal sits on it, so only start what you want more of, like study.",
  D6: "Kaal choghadiya until 3:18 pm: pending chores only, finish the boring list and skip new commitments.",
  D7: "Shubh choghadiya overlaps Rahu Kaal from 3:18 pm, so keep it for family calls, not for new starts.",
  D8: "Rog choghadiya again until 6:03 pm: no new starts and no arguments, wrap up and head out.",
  N1: "Kaal choghadiya after sunset: pending chores only, tidy the room and the calendar.",
  N2: "Labh choghadiya from 7:41 pm is a good evening window for study and planning tomorrow.",
  N3: "Udveg choghadiya until 10:56 pm: routine only, screens down, no fresh debates.",
};
const GOOD = {
  overview: it("Mangalavara in Mumbai, ruled by Mangal, starts on a Shukla Shashthi, a Nanda tithi of joy, so make room for something fun. Chandra sits in Dhanishta, a Chara nakshatra that likes movement, then Shatabhisha. Harshana yoga helps until 1:37 pm before Vajra turns sticky. Your Kanya Chandra gets good Chandra Bala from Kumbha, while Vipat tara asks you to double-check everything until Kshema arrives. Mangal 12th from your Chandra keeps tempers warm. Game plan: errands early, start the real work in Labh, keep evenings light.",
    ["G.mangal", "P.tithi", "P.nakshatra", "P.yoga", "Me.chandra"]),
  hours: SLOTS.map((s) => ({ slot: s, ...it(HOURS[s], [`C.${s}`]) })),
  do: [
    it("Plan something fun tonight: Shashthi is a Nanda tithi, the joy class, made for meeting friends.", ["P.tithi"]),
    it("Run the errands and short trips while Dhanishta, a Chara nakshatra, favours movement and new routes.", ["P.nakshatra"]),
    it("Start the important task in the Labh choghadiya, today's best clean window.", ["M.best"]),
    it("Ask a Mesha Chandra friend for help: Chandra is in their 11th, so they feel generous.", ["Pe.rashi"]),
    it("Wear red for Mangal, the lord of Mangalavara, and keep the energy for sport.", ["R.kit"]),
  ],
  avoid: [
    it("Don't start anything new in Rahu Kaal, and hold big asks until it ends.", ["M.rahu"]),
    it("Skip permanent decisions while Dhanishta, a Chara nakshatra, keeps everything in motion.", ["P.nakshatra"]),
    it("Don't push a Karka Chandra friend today: they are in Chandrashtama and touchy.", ["Pe.rashi"]),
    it("Avoid heavy confrontations: Shashthi is a Nanda tithi and Mangal is already loud from your 12th.", ["P.tithi", "G.mangal"]),
    it("Avoid starting a trip north: Disha Shool, so eat a little jaggery first if you must.", ["R.shool"]),
  ],
  people: it("Go easy on anyone with a Karka Chandra: it is their Chandrashtama, so keep replies short and don't pull them into plans. Mesha Chandra people have Chandra in their 11th and feel generous, so that is who you ask for the favour, ideally in the Labh window. Kumbha, Dhanu, Simha and Vrishabha Chandras are easy company. By birth star, people born in Pushya, Anuradha or Uttara Bhadrapada have Naidhana tara today: give them space and skip teasing.",
    ["Pe.rashi", "Pe.nakshatra", "M.best"]),
  work: it("Work in waves: Udveg and Rog in the morning are for routine and inbox, then the Labh choghadiya is your launch slot for the pitch or the tough chapter. Harshana yoga helps before lunch; after Vajra arrives, review rather than start, and keep the afternoon for edits, revision and the slow, careful parts of the job.", ["C.D1", "C.D2", "M.best", "P.yoga"]),
  love: it("Shashthi is a Nanda tithi, so plans with friends or a date land well tonight in the Labh evening window. Mangal 12th from your Chandra makes you sharp, so read your text twice before sending, and let the friend who is late be late without a lecture.", ["P.tithi", "C.N2", "G.mangal"]),
  money: it("Mangalavara and Vipat tara say: pay the bill you already owe, but put the impulse cart on hold until tomorrow. If you must buy something, do it in the Labh choghadiya and compare prices twice.", ["P.day", "Me.tara", "M.best"]),
  mood: it("Good Chandra Bala from the 6th keeps you steady, but Vipat tara makes small things feel bigger until Kshema arrives at 11:53 am. Pace yourself: one task at a time, a walk after lunch, and an early night.", ["Me.chandra", "Me.tara"]),
  remedy: it("Wear red for Mangal, chant Om Angarakaya Namah for a few calm minutes, and give red masoor dal as daana. If you must travel north today, Disha Shool says eat a little jaggery before you leave.", ["R.kit", "R.shool"]),
};

test("facts: every engine section is there, with real clock times and the people lists", () => {
  const ids = F.map((x) => x.id);
  for (const id of ["P.day", "P.tithi", "P.nakshatra", "P.yoga", "P.karana", "M.rahu", "M.yama", "M.gulika", "M.abhijit", "M.best", "Me.chandra", "Me.tara", "Pe.rashi", "Pe.nakshatra", "R.kit", "R.shool"])
    assert.ok(ids.includes(id), id);
  for (const s of SLOTS) assert.ok(ids.includes(`C.${s}`), s);
  const all = F.map((x) => x.text).join(" ");
  assert.match(all, /Rahu Kaal 3:18 pm–4:40 pm/);
  assert.match(all, /Nanda tithi/);
  assert.doesNotMatch(all, /\b(Mars|Moon|Sun|Saturn|Jupiter|Venus|Mercury)\b/, "Indian graha names only");
  assert.doesNotMatch(all, /bindu|Ashtakavarga/, "no per-chart facts: the cache key is (day, rashi, nakshatra, city)");
});

test("privacy: the AI never gets a city name (it may be the birth city); local times carry the place", () => {
  const city = DAY.city.name;
  assert.ok(city);
  assert.ok(!F.some((x) => x.text.includes(city)), "report facts");
  assert.ok(!reportPrompt(DAY, f, F).includes(city), "report prompt");
  const fp = forecast(CHART.moon.sign_index, "2026-12-15", TRANSITS, CHART.moon.nakshatra_index);
  if (fp.panchang) assert.ok(!dailyFacts(fp).some((x) => x.text.includes(fp.panchang.city)), "free line facts");
});

test("cache key and subject", () => {
  assert.equal(reportKey("2026-12-15", "Kanya", 11, 1275339), "2026-12-15:Kanya:11:1275339");
  assert.equal(reportKey("2026-12-15", "Kanya", null, null), "2026-12-15:Kanya:x:delhi");
  assert.equal(subjectOf({ skyId: "abc123", moon: 5, nak: 11 }), "c:abc123");
  assert.equal(subjectOf({ skyId: null, moon: 5, nak: null }), "r:5:x");
  assert.equal(REPORT_SECTIONS.length, 10);
});

test("IST day boundary: 23:59 IST is still today, 00:00 IST is tomorrow", () => {
  assert.equal(todayIST(Date.UTC(2026, 11, 16, 18, 29)), "2026-12-16");
  assert.equal(todayIST(Date.UTC(2026, 11, 16, 18, 30)), "2026-12-17");
});

test("prompt: rules, language, every fact, schema with all sections", () => {
  const p = reportPrompt(DAY, f, F);
  for (const x of F) assert.ok(p.includes(`${x.id} | `), x.id);
  assert.match(p, /very simple, normal English/);
  assert.match(p, /never "Karka Moons"/);
  assert.match(p, /No Hinglish filler/);
  assert.match(p, /Money habits only/);
  assert.match(p, /janma nakshatra Uttara Phalguni/);
  assert.deepEqual(REPORT_SCHEMA.required, ["overview", "hours", "do", "avoid", "people", "work", "love", "money", "mood", "remedy"]);
});

test("validator accepts a specific, fact-backed report", () => {
  const v = validateReport(GOOD, F, BANNED);
  assert.deepEqual(v.errors, []);
  assert.ok(reportComplete(v.copy));
  assert.equal(v.copy.hours.length, SLOTS.length);
});

test("validator rejects invented numbers, unknown cites, wrong slot cites and missing slots", () => {
  const bad = structuredClone(GOOD);
  bad.work = it(bad.work.text.replace("Labh choghadiya", "Labh choghadiya at 2:45 pm"), bad.work.cites);
  bad.love.cites = ["P.tithi", "X.made_up"];
  bad.hours[3].cites = ["C.D5"];
  bad.hours = bad.hours.filter((h) => h.slot !== "N3");
  const v = validateReport(bad, F, BANNED);
  assert.ok(v.errors.some((e) => /^work: a number/.test(e)), v.errors.join("\n"));
  assert.ok(v.errors.some((e) => /^love: unknown cite X\.made_up/.test(e)));
  assert.ok(v.errors.some((e) => /hours\[D4\]: must cite C\.D4/.test(e)));
  assert.ok(v.errors.some((e) => /missing slot N3/.test(e)));
  assert.ok(!v.copy.work && !v.copy.love && v.copy.overview, "good sections survive, bad ones drop");
  assert.ok(v.copy.hours && v.copy.hours.length === 9, "hours kept with 9 good slots");
});

test("validator rejects Hinglish, Western names, health, money outcomes, fear and generic filler", () => {
  const cases = {
    mood: [it("Yaar, good Chandra Bala from the 6th keeps you steady, but Vipat tara makes small things feel bigger until Kshema arrives at 11:53 am. Pace yourself today, one task at a time, a walk after lunch, early night.", ["Me.chandra", "Me.tara"]), /Hinglish/],
    love: [it("Shashthi is a Nanda tithi, so plans with friends land well tonight in the evening window. Mars twelfth from your Moon makes you sharp, so read your text twice before you send it, and let the late friend be late without a lecture tonight, please.", ["P.tithi", "C.N2", "G.mangal"]), /Western planet/],
    remedy: [it("Wear red for Mangal and chant Om Angarakaya Namah for a few calm minutes; the daana of red masoor dal will cure your headache and fix your sleep by evening, promise, so do it right after your bath and before breakfast.", ["R.kit"]), /health/],
    money: [it("Mangalavara with Vipat tara is a classic setup for a sudden windfall, so keep your wallet open and watch for money from an old friend in the Labh window, maybe before dinner tonight or right after it.", ["P.day", "Me.tara", "M.best"]), /money outcome/],
    overview: [it("Today is a day to trust the process because good things are coming and the stars align for you. Everything happens for a reason, so keep your head up, stay positive, and let life flow the way it wants to flow today, from morning to night, with patience and calm and kindness for everyone around you always, because that is what a good day really looks like for all of us.", ["P.day"]), /filler|generic/],
    work: [it("Do the remedy or else Mangal will curse your work: the Labh choghadiya is the only window that is safe today, and Rahu Kaal is dangerous for anything you start, so stay home, keep quiet, and do nothing important until the whole evening is over.", ["M.best", "M.rahu"]), /fear/],
  };
  const bad = structuredClone(GOOD);
  for (const [k, [v]] of Object.entries(cases)) bad[k] = v;
  const r = validateReport(bad, F, BANNED);
  for (const [k, [, rx]] of Object.entries(cases)) assert.ok(r.errors.some((e) => e.startsWith(`${k}:`) && rx.test(e)), `${k}: ${r.errors.filter((e) => e.startsWith(k)).join(" | ")}`);
});

test("free line: Hinglish filler is rejected now too", () => {
  const ff = forecast(CHART.moon.sign_index, "2026-12-15", TRANSITS, CHART.moon.nakshatra_index, CHART.ashtakavarga.bav.Moon);
  const DF = dailyFacts(ff);
  const v = validateDaily({ line: { text: "Vipat tara today, yaar, the danger star, so your Chandra is on edge. Mangalavara plus Mangal in your twelfth means double-check every text before sending it.", cites: ["D.tara", "D.panchang", "D.mangal"] },
    tip: { text: "Reply to the tricky message after lunch, not before.", cites: ["D.tara"] } }, DF, BANNED);
  assert.ok(!v.ok && v.errors.some((e) => /Hinglish/.test(e)));
});

test("free line: Western planet names (also plural, 'Karka Moons') and hard English are rejected", () => {
  const ff = forecast(CHART.moon.sign_index, "2026-12-15", TRANSITS, CHART.moon.nakshatra_index, CHART.ashtakavarga.bav.Moon);
  const DF = dailyFacts(ff);
  const tip = { text: "Reply to the tricky message after lunch, not before.", cites: ["D.tara"] };
  const moons = validateDaily({ line: { text: "Vipat tara today, the danger star, puts your Chandra on edge. Dodge spicy debates with your Karka Moon buddies and hang with Mesha Moons instead.", cites: ["D.tara", "D.meter"] }, tip }, DF, BANNED);
  assert.ok(!moons.ok && moons.errors.some((e) => /Western planet name "Moon/.test(e) && /Chandra/.test(e)), moons.ok ? "accepted" : moons.errors.join(" | "));
  const fancy = validateDaily({ line: { text: "Vipat tara today, the danger star, asks you to navigate a tapestry of tense feelings. Keep texts short and kind with everyone today.", cites: ["D.tara"] }, tip }, DF, BANNED);
  assert.ok(!fancy.ok && fancy.errors.some((e) => /fancy word/.test(e)));
  const plain = validateDaily({ line: { text: "Vipat tara today, the danger star, puts your Chandra on edge. Keep texts short and double-check plans with Karka Chandra people.", cites: ["D.tara", "D.meter"] }, tip }, DF, BANNED);
  assert.ok(plain.ok, plain.ok ? "" : plain.errors.join(" | "));
});

test("forecast has no canned or random lines left", () => {
  const a = forecast(4, "2027-01-01", TRANSITS), b = forecast(4, "2027-01-01", TRANSITS);
  assert.equal(a.oneLiner, b.oneLiner);
  assert.ok(!("chai" in a));
  const top = [...a.factors].sort((x, y) => Math.abs(y.weight) - Math.abs(x.weight))[0];
  // the headline is the strongest factor in plain words (owner, 19 Dec): same factor, same line; the label stays in "why"
  if (top) { const c = forecast(4, "2027-01-01", TRANSITS); assert.equal(c.oneLiner, a.oneLiner); assert.ok(a.oneLiner.length > 20 && a.oneLiner.endsWith(".")); assert.ok(a.factors.some((f) => f.label === top.label)); }
});
