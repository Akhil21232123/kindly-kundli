// Integration tests against a running dev server with MOCK_PAYMENTS=true (skipped if it isn't reachable).
// TEST_BASE_URL defaults to http://localhost:3000.
import assert from "node:assert/strict";
import { test } from "node:test";
import { factPool, labelsFor } from "../../src/lib/writer/facts.ts";

const BASE = process.env.TEST_BASE_URL ?? "http://localhost:3000";
const ENGINE = process.env.TEST_ENGINE_URL ?? "http://127.0.0.1:8000";
const up = await fetch(BASE + "/api/stats/week", { signal: AbortSignal.timeout(20000) }).then((r) => r.ok, () => false);
const skip = up ? false : `dev server not reachable at ${BASE}`;

let cookie = "";
async function api(path, init = {}) {
  const r = await fetch(BASE + path, { ...init, headers: { "content-type": "application/json", cookie, ...(init.headers ?? {}) } });
  const set = r.headers.get("set-cookie");
  if (set) cookie = set.split(";")[0];
  const text = await r.text();
  let body; try { body = JSON.parse(text); } catch { body = text; }
  return { status: r.status, body };
}
const CHECK = {
  relationship: "partner",
  a: { nick: "Riya", dob: "1999-05-14", time: "08:30", place_id: 1273294 },
  b: { nick: "Arjun", dob: "2000-11-02", time: null, place_id: 1275339 },
  hide_names: false, consent: true,
};
// a fresh pair each call: the same two people typed again open the match already made (intentional caching, 19 Dec)
let n = 0;
const newCheck = async (over = {}) => {
  const tag = `${Date.now().toString(36)}${n++}`.replace(/\d/g, (d) => "abcdefghij"[+d]); // letters only: the free result must hold no digits
  const body = { ...CHECK, a: { ...CHECK.a, nick: `Riya ${tag}` }, b: { ...CHECK.b, nick: `Arjun ${tag}` }, ...over };
  return (await api("/api/check", { method: "POST", body: JSON.stringify(body) })).body.id;
};

test("same two people typed again open the same match (no recompute)", { skip }, async () => {
  const a = (await api("/api/check", { method: "POST", body: JSON.stringify(CHECK) })).body.id;
  const b = await api("/api/check", { method: "POST", body: JSON.stringify(CHECK) });
  assert.equal(b.body.id, a);
  assert.equal(b.body.reused, true);
});
/** v4 invite path: both people have a Cosmic ID, so the bundle (both 2027s) is on offer (QA v4 S3). */
const newPairCheck = async () => {
  const a = (await api("/api/id", { method: "POST", body: JSON.stringify({ nick: "Riya", birth_date: "1999-05-14", birth_time: "08:30", place_id: 1273294 }) })).body.id;
  const r = await api("/api/pair/invite", { method: "POST", body: JSON.stringify({ to: a, relationship: "partner", me: { nick: "Arjun", birth_date: "2000-11-02", birth_time: null, place_id: 1275339 } }) });
  return r.body.checkId;
};

test("check → free result (score sealed) → 402 report", { skip }, async () => {
  const id = await newCheck();
  assert.match(id, /^[A-Za-z0-9]{8}$/);
  const fr = await api(`/api/check/${id}`);
  assert.equal(fr.status, 200);
  assert.equal("score" in fr.body, false, "score fully sealed: no first digit, no digit count");
  const { sky: _sky, id: _id, ...rest } = fr.body;
  assert.equal(/\d/.test(JSON.stringify(rest)), false, "no digits outside id/sky");
  assert.equal((await api(`/api/check/${id}/report`)).status, 402);
});

test("validation errors carry a field and human copy", { skip }, async () => {
  const r = await api("/api/check", { method: "POST", body: JSON.stringify({ ...CHECK, a: { ...CHECK.a, dob: "2001-02-31" } }) });
  assert.equal(r.status, 400);
  assert.equal(r.body.field, "a.dob");
  assert.equal(r.body.error, "That date doesn't exist — check the month.");
  // no age gate (owner, 14 Dec): a recent birth date is accepted
  const young = await api("/api/check", { method: "POST", body: JSON.stringify({ ...CHECK, a: { ...CHECK.a, dob: `${new Date().getFullYear() - 10}-01-01` } }) });
  assert.equal(young.status, 200);
  // v4: no 18+ checkbox (a notice line instead); `consent` is accepted and ignored
  const c = await api("/api/check", { method: "POST", body: JSON.stringify({ ...CHECK, consent: false }) });
  assert.equal(c.status, 200);
  assert.match(c.body.id, /^[A-Za-z0-9]{8}$/);
});

test("one order per (check, tier): rapid taps reuse it; price from pricing tiers", { skip }, async () => {
  const id = await newPairCheck();
  const tap = () => api("/api/checkout", { method: "POST", body: JSON.stringify({ checkId: id, tier: "match" }) });
  const [a, b, c] = await Promise.all([tap(), tap(), tap()]);
  assert.equal(a.status, 200, JSON.stringify(a.body));
  assert.equal(a.body.orderId, b.body.orderId);
  assert.equal(b.body.orderId, c.body.orderId);
  assert.equal(a.body.listPrice, 9900);
  const bundle = await api("/api/checkout", { method: "POST", body: JSON.stringify({ checkId: id, tier: "bundle" }) });
  assert.notEqual(bundle.body.orderId, a.body.orderId, "different tier => different order");
  assert.equal(bundle.body.listPrice, 14900);
  for (const tier of ["single", "squad"]) {
    const r = await api("/api/checkout", { method: "POST", body: JSON.stringify({ checkId: id, tier }) });
    assert.equal(r.status, 400, `${tier} is not sold`);
  }
  for (const product of ["roast_pack", "kalesh_decode", "squad_small"]) {
    const r = await api("/api/checkout", { method: "POST", body: JSON.stringify({ product, targetId: id }) });
    assert.equal(r.status, 400, `${product} is not sold`);
  }
  const tampered = await api("/api/checkout", { method: "POST", body: JSON.stringify({ checkId: id, tier: "match", amount: 100 }) });
  assert.equal(tampered.body.amount, a.body.amount, "client amount ignored");
});

async function payAndReport(id, tier) {
  const o = await api("/api/checkout", { method: "POST", body: JSON.stringify({ checkId: id, tier }) });
  assert.equal((await api(`/api/checkout/status?orderId=${o.body.orderId}`)).body.status, "created");
  await api("/api/checkout/mock", { method: "POST", body: JSON.stringify({ orderId: o.body.orderId }) });
  assert.equal((await api(`/api/checkout/status?orderId=${o.body.orderId}`)).body.status, "paid");
  for (let i = 0; i < 60; i++) {
    const r = await api(`/api/check/${id}/report`);
    if (r.body.status === "ready") return r.body;
    await new Promise((res) => setTimeout(res, 250));
  }
  throw new Error("report never ready");
}

test("match: paid report is ready and every cite exists in the engine facts", { skip }, async () => {
  const id = await newCheck();
  const rep = await payAndReport(id, "match");
  assert.equal(rep.tier, "match");
  assert.ok(rep.score.value >= 0 && rep.score.value <= 100 && rep.score.kootas.length === 8);
  // Recompute the fact pool from the same engine call to check the cites.
  const m = await fetch(ENGINE + "/v2/match", { method: "POST", headers: { "content-type": "application/json", "x-service-secret": process.env.ASTRO_SERVICE_SECRET ?? "dev-secret" },
    body: JSON.stringify({ a: { birth_date: CHECK.a.dob, birth_time: CHECK.a.time, place_id: CHECK.a.place_id }, b: { birth_date: CHECK.b.dob, birth_time: CHECK.b.time, place_id: CHECK.b.place_id } }) }).then((r) => r.json());
  const ids = new Set(factPool(m, labelsFor({ a_nick: "Riya", b_nick: "Arjun", hide_names: false }), "match").map((f) => f.id));
  const cites = [...rep.sections.flatMap((s) => s.paragraphs.flatMap((p) => { assert.ok(p.cites.length > 0); return p.cites; })), ...rep.story.flatMap((s) => s.cites)];
  for (const c of cites) assert.ok(ids.has(c), `cite ${c} exists`);
  assert.equal((await api(`/api/check/${id}`)).body.unlocked, "match");
});

test("bundle tier: full match report; both people can open it", { skip }, async () => {
  const id = await newPairCheck();
  const rep = await payAndReport(id, "bundle");
  assert.equal(rep.tier, "bundle");
  assert.equal(rep.score.kootas.length, 8);
  const other = await fetch(`${BASE}/api/check/${id}/report`).then((r) => r.json()); // no cookie = the other person
  assert.equal(other.status, "ready");
});

test("legacy /api/scan flow still works", { skip }, async () => {
  const r = await api("/api/scan", { method: "POST", body: JSON.stringify({ mode: "friend", a: { nick: "Riya", birth_date: "1999-05-14", birth_time: null, place_id: 1273294 }, b: { nick: "Arjun", birth_date: "2000-11-02", birth_time: null, place_id: 1275339 }, consent: true }) });
  assert.equal(r.status, 200);
  const page = await fetch(`${BASE}/s/${r.body.id}`);
  assert.equal(page.status, 200);
});

test("bundle needs both skies: refused on an 'add their details' check", { skip }, async () => {
  const id = await newCheck();
  const r = await api("/api/checkout", { method: "POST", body: JSON.stringify({ checkId: id, tier: "bundle" }) });
  assert.equal(r.status, 400);
  assert.equal((await api(`/api/check/${id}`)).body.bundleOk, false);
});

test("stats/week is cached and numeric", { skip }, async () => {
  const r = await fetch(BASE + "/api/stats/week");
  assert.match(r.headers.get("cache-control") ?? "", /max-age=300/);
  assert.equal(typeof (await r.json()).freeResults7d, "number");
});

test("warm-up GETs answer 204 and store nothing", { skip }, async () => {
  for (const p of ["/api/id", "/api/year", "/api/pair", "/api/check"]) {
    const r = await fetch(BASE + p);
    assert.equal(r.status, 204, p);
    assert.equal(r.headers.get("cache-control"), "no-store", p);
  }
});

test("sign-out without a session is harmless and drops the device id cookie", { skip }, async () => {
  const r = await fetch(BASE + "/api/me/signout", { method: "POST", headers: { cookie: "kk_anon=test-anon" } });
  assert.equal(r.status, 200);
  assert.match(r.headers.get("set-cookie") ?? "", /kk_anon=;/);
});

test("/api/me/claim needs a signed-in user", { skip }, async () => {
  const r = await fetch(BASE + "/api/me/claim", { method: "POST" });
  assert.equal(r.status, 401);
});

test("auth callback without a code goes back with auth=failed", { skip }, async () => {
  const r = await fetch(BASE + "/auth/callback?next=/me", { redirect: "manual" });
  assert.equal(r.status, 303);
  assert.match(r.headers.get("location") ?? "", /\/me\?auth=failed$/);
  const e = await fetch(BASE + "/auth/callback?error=access_denied&next=/me", { redirect: "manual" });
  assert.match(e.headers.get("location") ?? "", /auth=failed/);
});
