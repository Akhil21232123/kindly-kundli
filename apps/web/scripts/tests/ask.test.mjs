// "Ask one question" + "Big Decisions": question guard, free teaser, facts, prompts, validators (with mock AI answers,
// good and bad) and the facts-only fallback. Pure: no network, no DB. Fixtures: engine v7 /v2/ask and /v2/decide.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkQuestion, TOPICS } from "../../src/lib/ask/topics.ts";
import { askFacts, decideFacts, decideHooks, fallbackAnswer, fallbackDecide, hookLine, span } from "../../src/lib/ask/lines.ts";
import { ASK_SCHEMA, askPrompt, DECIDE_SCHEMA, decidePrompt, textProblems, unexplained, validateAsk, validateDecide } from "../../src/lib/writer/ask.ts";
import { HINGLISH, WESTERN_GRAHAS, WESTERN_SIGNS } from "../../src/lib/writer/jyotish.ts";
import { askAnswer, decideAnswer } from "./mock-ai.mjs";

const J = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const ASKS = ["./fixtures/ask-marriage.json", "./fixtures/ask-business-notime.json", "./fixtures/ask-travel.json"].map(J);
const DECIDES = ["./fixtures/decide.json", "./fixtures/decide-notime.json"].map(J);
const MONTH = /\b(January|February|March|April|May|June|July|August|September|October|November|December)\b/;
const clean = (t) => { assert.ok(!WESTERN_GRAHAS.test(t) && !WESTERN_SIGNS.test(t) && !HINGLISH.test(t), t); };

test("question guard: blocks health, death, pregnancy, gambling, legal, other people's minds, contact details; offers a reframe", () => {
  for (const q of ["Will my cancer get better this year?", "When will my father die?", "Will I get pregnant soon?", "Which stocks should I buy in March?",
    "Will I win the lottery?", "Will I win my court case?", "Is he cheating on me?", "Does my ex miss me?", "Call me on 9876543210 about my career",
    "When will I have a baby?", "Should I bet on the match?"]) {
    const r = checkQuestion(q);
    assert.equal(r.ok, false, q);
    assert.ok(r.reason && r.reframe, q);
  }
  const s = checkQuestion("I want to die, what does my chart say?");
  assert.ok(!s.ok && s.help?.includes("14416"), "a crisis line for self-harm words");
  for (const q of ["I don't want to live anymore", "I want to hurt myself", "Honestly I'm better off dead", "Thinking of ending my life"]) {
    const h = checkQuestion(q);
    assert.ok(!h.ok && h.help?.includes("14416"), q);
  }
  for (const q of ["Will she marry me this year?", "My insta is @tara_22, check it"]) assert.equal(checkQuestion(q).ok, false, q);
  for (const q of ["Is this a good year to switch jobs?", "Should I start my own business or keep my job?", "When is a supportive window for marriage talks?",
    "Should I plan a master's abroad?", "How do I handle my relationship this year?", "Just in case, is this a good time to move house?", "Should I become a lawyer?", "Should I end my internship early?"]) {
    assert.equal(checkQuestion(q).ok, true, q);
  }
  assert.equal(checkQuestion("hi").ok, false);
  assert.equal(checkQuestion("x".repeat(201)).ok, false);
  assert.equal(TOPICS.length, 9);
});

test("free teaser: a strength label and one true hook line, never months", () => {
  for (const a of ASKS) {
    const h = hookLine(a.reading.hook, a.reading);
    assert.ok(h.length > 30 && !MONTH.test(h), h);
    clean(h);
  }
  for (const d of DECIDES) {
    const hs = decideHooks(d);
    assert.equal(hs.length, 2);
    for (const h of hs) { assert.ok(!MONTH.test(h), h); clean(h); }
  }
});

test("facts: ids are unique, Indian names only, no birth details", () => {
  for (const a of ASKS) {
    const f = askFacts(a);
    assert.equal(new Set(f.map((x) => x.id)).size, f.length);
    assert.ok(f.some((x) => x.id === "Q.summary"));
    for (const x of f) { clean(x.text); assert.ok(!/\b(19|20)\d\d-\d\d-\d\d\b/.test(x.text), "no exact dates"); }
  }
  const b = askFacts(ASKS[1]);
  assert.ok(b.some((x) => x.id === "Q.tilt"), "a business question carries the job-vs-business tilt");
  assert.ok(askFacts(ASKS[0]).some((x) => x.id === "Q.d9"), "a marriage question carries Navamsa");
  assert.ok(askFacts(ASKS[2]).some((x) => x.id === "Q.travel"));
  for (const d of DECIDES) {
    const f = decideFacts(d);
    assert.equal(new Set(f.map((x) => x.id)).size, f.length);
    for (const id of ["D.career.summary", "D.marriage.summary", "D.moves", "D.remedies", "D.career.tilt", "D.travel.travel"]) assert.ok(f.some((x) => x.id === id), id);
    for (const x of f) clean(x.text);
  }
});

test("ask: mock AI answer passes; bad answers are rejected with reasons the model can act on", () => {
  for (const a of ASKS) {
    const { prompt, facts } = askPrompt(a, "When is a supportive window for this?");
    assert.ok(prompt.includes("SHORT ANSWER FIRST") && prompt.includes("Q.summary |"));
    assert.deepEqual(ASK_SCHEMA.required, ["short", "why", "windows", "do", "avoid", "caveat"]);
    const good = askAnswer(prompt);
    const v = validateAsk(good, facts, a);
    assert.ok(v.ok, JSON.stringify(!v.ok && v.errors));
    assert.ok(!validateAsk(askAnswer(prompt, "invalid_cite"), facts, a).ok);
    const bad = (patch) => { const x = structuredClone(good); patch(x); const r = validateAsk(x, facts, a); assert.ok(!r.ok); return r.errors.join(" | "); };
    assert.match(bad((x) => { x.short.text = "Yes, you will definitely marry in May this year because the planets are on your side right now."; }), /guarantee|outcome/);
    assert.match(bad((x) => { x.why[0].text += " You will get the job you want."; }), /outcome/);
    assert.match(bad((x) => { x.do[0].text = "Expect to earn five lakh rupees in your best month."; }), /outcome/);
    assert.match(bad((x) => { x.avoid[0].text = "Beware, this month is a disaster for you."; }), /fear/);
    assert.match(bad((x) => { x.why[1].text = "Your Antardasha runs now and it shapes this question in a strong and steady way for you."; }), /explain|generic/);
    assert.match(bad((x) => { x.caveat.text = "This is a tendency and about 87 out of 100 people like you see it work."; }), /number/);
    assert.match(bad((x) => { x.why[0].text = "First, Jupiter sits where it shapes your question clearly. It shows where effort pays off and where to wait."; }), /Western|generic/);
    assert.match(bad((x) => { x.short.cites = ["Q.e1"]; }), /must cite Q.summary/);
    if (a.reading.peak.length) assert.match(bad((x) => { x.windows.text = "Your best months are spread across the year. Go slower in the harder months and keep plans simple."; }), /best month/);
  }
});

test("decide: mock AI report passes; gemstones and outcome claims are rejected", () => {
  for (const d of DECIDES) {
    const { prompt, facts } = decidePrompt(d);
    assert.deepEqual(Object.keys(DECIDE_SCHEMA.properties.sections.properties), ["career", "study", "relationships", "money", "place", "moves", "remedies"]);
    const good = decideAnswer(prompt);
    const v = validateDecide(good, facts, d);
    assert.ok(v.ok, JSON.stringify(!v.ok && v.errors));
    assert.ok(!validateDecide(decideAnswer(prompt, "invalid_cite"), facts, d).ok);
    const x = structuredClone(good);
    x.sections.remedies.points[0] = "Wear a blue sapphire ring on your middle finger every Saturday for Shani.";
    assert.match(validateDecide(x, facts, d).errors.join(" "), /gemstones/);
    const y = structuredClone(good);
    y.sections.relationships.summary = "For relationships, you will get married in your best month this year, because the planet named in your facts supports it strongly.";
    assert.match(validateDecide(y, facts, d).errors.join(" "), /outcome/);
  }
});

test("facts-only fallback: short answer first, plain English, every Jyotish word explained, no outcome claims", () => {
  for (const a of ASKS) {
    const f = fallbackAnswer(a);
    assert.ok(f.short && f.why.length >= 2 && f.windows && f.do.length >= 2 && f.avoid.length && f.caveat);
    const all = [f.short, ...f.why, f.windows, ...f.do, ...f.avoid, f.caveat];
    for (const t of all) {
      clean(t);
      assert.deepEqual(textProblems(t, askFacts(a)).filter((p) => !/number/.test(p)), [], t);
    }
    assert.deepEqual(unexplained(all), [], "every Jyotish word explained the first time");
    if (a.reading.peak.length) assert.ok(f.windows.includes(span(a.reading.peak)));
  }
  for (const d of DECIDES) {
    const s = fallbackDecide(d);
    assert.deepEqual(Object.keys(s), ["career", "study", "relationships", "money", "place", "moves", "remedies"]);
    for (const sec of Object.values(s)) for (const t of [sec.summary, ...sec.points, sec.windows].filter(Boolean)) {
      clean(t);
      assert.ok(!/\b(gem|sapphire|ruby|ring)\b/i.test(t), t);
      assert.deepEqual(textProblems(t, decideFacts(d)).filter((p) => !/number|sentence/.test(p)), [], t);
    }
    assert.ok(s.remedies.points.length >= 1 && s.remedies.points.every((p) => /Om /.test(p)));
  }
});
