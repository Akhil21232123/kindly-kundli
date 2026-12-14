// node --test --import ./scripts/tests/register.mjs scripts/tests/
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { buildFreeResult } from "../../src/lib/check-view.ts";
import { factPool, subLabels } from "../../src/lib/writer/facts.ts";
import { fallbackFree, fallbackMatch, fallbackSingle } from "../../src/lib/writer/fallback.ts";
import { assembleReport, reportCitesValid, SPECS } from "../../src/lib/writer/report.ts";
import { safeText, validateFreeCopy, validatePart } from "../../src/lib/writer/validate.ts";

const FIX = JSON.parse(readFileSync(new URL("./fixture-matches.json", import.meta.url), "utf8"));
const LABELS = [{ a: "Riya", b: "Arjun" }, { a: "Person A", b: "Person B" }];

test("labels: A/B replaced, article 'A Venus period' kept", () => {
  const L = { a: "Riya", b: "Arjun" };
  assert.equal(subLabels("A's Venus sits in B's partnership house", L), "Riya's Venus sits in Arjun's partnership house");
  assert.equal(subLabels("B embodies A's partner house", L), "Arjun embodies Riya's partner house");
  assert.equal(subLabels("A Venus period is running: love is a theme", L), "A Venus period is running: love is a theme");
});

test("writer cite validation: invented cite is rejected, missing cites rejected, valid accepted", () => {
  const m = FIX[0], L = LABELS[0];
  const facts = factPool(m, L, "free");
  const good = fallbackFree(m, facts, L, "seed1234", "partner");
  assert.ok(validateFreeCopy(good, facts, L).ok, "fallback free copy validates");

  const invented = structuredClone(good);
  invented.roasts[0].cites = ["chart.a.placement.pluto"];
  const r1 = validateFreeCopy(invented, facts, L);
  assert.equal(r1.ok, false);
  assert.match(r1.errors.join(), /unknown cite chart\.a\.placement\.pluto/);

  const crossPerson = structuredClone(good);
  crossPerson.roasts[0].cites = ["chart.b.core"]; // A's roast may only cite A's facts
  assert.equal(validateFreeCopy(crossPerson, facts, L).ok, false);

  const noCite = structuredClone(good);
  noCite.roasts[1].cites = [];
  assert.equal(validateFreeCopy(noCite, facts, L).ok, false);

  const mfacts = factPool(m, L, "match");
  const ids = new Set(mfacts.map((f) => f.id));
  const parts = fallbackMatch(m, mfacts, L, "seed1234", "partner");
  assert.ok(validatePart(parts[0], SPECS.match[0], ids).ok);
  const bad = structuredClone(parts[0]);
  bad.sections[0].paragraphs[0].cites = ["finding.that.does.not.exist"];
  const r2 = validatePart(bad, SPECS.match[0], ids);
  assert.equal(r2.ok, false);
  assert.match(r2.errors.join(), /unknown cite/);
});

test("safety filter rejects body/caste/prediction copy", () => {
  assert.equal(safeText("Your Venus says you will get married next year"), false);
  assert.equal(safeText("Varna says you two are a match"), false);
  assert.equal(safeText("Mars makes them look ugly"), false);
  assert.equal(safeText("Mars in Leo: competitive about Ludo"), true);
});

test("rule-based fallback: every report validates, cites exist, copy is safe (all fixtures, both label modes)", () => {
  for (const m of FIX) for (const L of LABELS) {
    const mfacts = factPool(m, L, "match");
    const ids = new Set(mfacts.map((f) => f.id));
    const parts = fallbackMatch(m, mfacts, L, "x" + m.guna_milan.total, "crush");
    parts.forEach((p, i) => {
      const v = validatePart(p, SPECS.match[i], ids);
      assert.ok(v.ok, `match part ${i}: ${v.ok ? "" : v.errors.join("; ")}`);
    });
    const rep = assembleReport("match", parts, mfacts, m, false);
    assert.ok(reportCitesValid(rep, mfacts));
    assert.equal(rep.score.value, m.guna_milan.score_100);
    assert.equal(rep.story.length, 9);
    assert.ok(rep.sections.every((s) => s.paragraphs.every((p) => p.chips.length > 0)), "chips derived for every paragraph");
    assert.ok(rep.redFlags.length > 0 && rep.tips.length > 0 && rep.verdict);

    const sfacts = factPool(m, L, "single");
    const sids = new Set(sfacts.map((f) => f.id));
    assert.ok(sfacts.every((f) => f.scope === "a"), "single pool has only person A's own facts");
    const sp = fallbackSingle(m, sfacts, L, "y");
    const sv = validatePart(sp[0], SPECS.single[0], sids);
    assert.ok(sv.ok, sv.ok ? "" : sv.errors.join("; "));
    const srep = assembleReport("single", sp, sfacts, m, false);
    assert.equal(srep.score, null, "single tier never gets the compatibility score");
    assert.ok(reportCitesValid(srep, sfacts));
    assert.ok(!JSON.stringify(srep).includes(L.b), "single report mentions only person A");
  }
});

test("rule-based match report: each finding used at most once in the body; verdict never repeats a finding sentence", () => {
  const key = (id) => {
    const g = /^guna\.(yoni|maitri|gana|total|nadi|bhakoot)_/.exec(id) ?? /^(?:koota|dosha)\.(yoni|graha_maitri|gana|total|nadi|bhakoot)$/.exec(id);
    return g ? "koota." + (g[1] === "maitri" ? "graha_maitri" : g[1]) : id;
  };
  for (const m of FIX) for (const L of LABELS) for (const rel of ["partner", "crush", "bestie"]) {
    const facts = factPool(m, L, "match");
    const parts = fallbackMatch(m, facts, L, "dd" + m.guna_milan.total + rel, rel);
    const sections = parts.flatMap((p) => p.sections);
    const seen = new Map();
    for (const s of sections) for (const p of s.paragraphs) for (const c of p.cites) {
      if (c === "koota.total" || /^chart\.[ab]\.(placement\.jupiter|dasha\.|manglik)/.test(c)) continue; // generic/neutral citations
      const k = key(c);
      assert.ok(!seen.has(k), `${k} used in ${seen.get(k)} and ${s.id}`);
      seen.set(k, s.id);
    }
    const single = fallbackSingle(m, factPool(m, L, "single"), L, "dd" + rel)[0].sections;
    const sc = single.flatMap((s) => s.paragraphs.flatMap((p) => p.cites)).filter((c) => c !== "chart.a.core");
    assert.equal(new Set(sc).size, sc.length, `single report reuses a finding: ${sc}`);
    const body = sections.flatMap((s) => s.paragraphs.map((p) => p.text)).join(" ");
    const verdict = parts.at(-1).verdict.text;
    for (const f of facts.filter((f) => f.scope === "pair" && f.id !== "koota.total"))
      if (body.includes(f.title)) assert.ok(!verdict.includes(f.title), `verdict repeats "${f.title}"`);
    const lines = body.match(/[^.!?]+[.!?]/g).map((x) => x.trim()).filter((x) => x.split(" ").length > 5 && !/^\d\./.test(x));
    const dup = lines.find((x, i) => lines.indexOf(x) !== i);
    assert.ok(!dup || /^(Fix|Why|Keep it simple):/.test(dup), `repeated sentence: ${dup}`);
  }
});

test("FreeResult never contains any part of the score (sealed)", () => {
  for (const m of FIX) for (const L of LABELS) {
    const facts = factPool(m, L, "free");
    const copy = fallbackFree(m, facts, L, "seed" + m.guna_milan.total, "partner");
    const fr = buildFreeResult({ id: "abcd1234", relationship: "partner", hideNames: L.a === "Person A", labels: L, result: m, copy, facts, unlocked: null, ai: false, created: "2026-12-11T10:00:00Z" });
    assert.deepEqual(fr.score, { sealed: true });
    assert.equal(fr.created, "2026-12-11");
    const json = JSON.stringify(fr).replace(/"id":"[^"]*"/, "").replace(/"created":"[^"]*"/, "");
    assert.equal(/\d/.test(json), false, `no digits anywhere outside id/created: ${json.match(/.{20}\d.{20}/)?.[0]}`);
    for (const k of ["score_100", "total", "kootas", "findings", "guna", "value", "firstDigit", "digits", "sidereal_lon", "degree"]) assert.equal(json.includes(`"${k}"`), false, k);
    assert.ok(fr.people[0].planets.length === 9 && fr.people[0].planets.every((p) => /^[A-Z]{2}$/.test(p.id) && p.rashi), "graha ids + rashi names for the chart");
  }
});

// Broader coverage: random charts from the live engine (skipped if the astro service isn't running).
const ENGINE = process.env.TEST_ENGINE_URL ?? "http://127.0.0.1:8000";
const engineUp = await fetch(ENGINE + "/health", { signal: AbortSignal.timeout(2000) }).then((r) => r.ok, () => false);
test("fuzz: 40 random engine pairs → fallback free + reports validate, no score leak", { skip: engineUp ? false : "engine down" }, async () => {
  let seed = 42;
  const rnd = (n) => ((seed = (seed * 1103515245 + 12345) % 2147483648) % n);
  const places = [1273294, 1275339];
  const person = () => ({ birth_date: `${1960 + rnd(45)}-${String(1 + rnd(12)).padStart(2, "0")}-${String(1 + rnd(28)).padStart(2, "0")}`,
    birth_time: rnd(3) ? `${String(rnd(24)).padStart(2, "0")}:${String(rnd(60)).padStart(2, "0")}` : null, place_id: places[rnd(2)] });
  for (let i = 0; i < Number(process.env.FUZZ_N ?? 40); i++) {
    const m = await fetch(ENGINE + "/v2/match", { method: "POST", headers: { "content-type": "application/json", "x-service-secret": process.env.ASTRO_SERVICE_SECRET ?? "dev-secret" },
      body: JSON.stringify({ a: person(), b: person() }) }).then((r) => r.json());
    const L = LABELS[i % 2];
    const ff = factPool(m, L, "free");
    const copy = fallbackFree(m, ff, L, "f" + i, ["partner", "crush", "ex", "bestie", "cofounder", "roommate"][i % 6]);
    assert.ok(validateFreeCopy(copy, ff, L).ok, JSON.stringify(validateFreeCopy(copy, ff, L)));
    const fr = buildFreeResult({ id: "abcdefgh", relationship: "partner", hideNames: false, labels: L, result: m, copy, facts: ff, unlocked: null, ai: false });
    assert.deepEqual(fr.score, { sealed: true });
    assert.equal(/\d/.test(JSON.stringify(fr).replace(/"id":"[^"]*"/, "")), false);
    const mf = factPool(m, L, "match");
    const ids = new Set(mf.map((f) => f.id));
    fallbackMatch(m, mf, L, "m" + i, "partner").forEach((p, k) => {
      const v = validatePart(p, SPECS.match[k], ids);
      assert.ok(v.ok, `pair ${i} part ${k}: ${v.ok ? "" : v.errors.join("; ")}`);
    });
    const sf = factPool(m, L, "single");
    const sv = validatePart(fallbackSingle(m, sf, L, "s" + i)[0], SPECS.single[0], new Set(sf.map((f) => f.id)));
    assert.ok(sv.ok, `pair ${i} single: ${sv.ok ? "" : sv.errors.join("; ")}`);
  }
});

test("rule-based report for bestie/cofounder/roommate never uses dating language", () => {
  const ROMANTIC = /\b(dates?|dating|romance|romantic|spark|attraction)\b/i;
  for (const m of FIX) for (const rel of ["bestie", "cofounder", "roommate"]) for (const seed of ["p1", "p2", "p3"]) {
    const L = LABELS[0];
    const parts = fallbackMatch(m, factPool(m, L, "match"), L, seed + rel, rel);
    // Fact titles come from the engine; only our own closing lines/tips/fixes must stay platonic.
    const facts = factPool(m, L, "match");
    for (const p of parts) for (const s of p.sections) for (const para of s.paragraphs) {
      let own = para.text;
      for (const f of facts) own = own.split(f.title).join("").split(f.title.replace(/\.$/, "")).join("");
      assert.doesNotMatch(own, ROMANTIC, `${rel}: "${para.text}"`);
    }
  }
});
