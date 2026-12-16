// Split pay, pay link, pack credits and payment state against a running dev server with MOCK_PAYMENTS=true
// (skipped if it isn't reachable). TEST_BASE_URL defaults to http://localhost:3000.
import assert from "node:assert/strict";
import { test } from "node:test";

const BASE = process.env.TEST_BASE_URL ?? "http://localhost:3000";
const up = await fetch(BASE + "/api/stats/week", { signal: AbortSignal.timeout(20000) }).then((r) => r.ok, () => false);
const skip = up ? false : `dev server not reachable at ${BASE}`;

// each test browser gets its own client IP so the per-IP rate limits don't couple test files run in parallel
function client() {
  let cookie = "";
  const ip = `10.9.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;
  return async (path, init = {}) => {
    const r = await fetch(BASE + path, { ...init, headers: { "content-type": "application/json", "x-forwarded-for": ip, cookie, ...(init.headers ?? {}) } });
    const set = r.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0];
    const text = await r.text();
    let body; try { body = JSON.parse(text); } catch { body = text; }
    return { status: r.status, body };
  };
}
const CHECK = {
  relationship: "crush",
  a: { nick: "Riya", dob: "1999-05-14", time: "08:30", place_id: 1273294 },
  b: { nick: "Arjun", dob: "2000-11-02", time: null, place_id: 1275339 },
};
const post = (api, path, body) => api(path, { method: "POST", body: JSON.stringify(body) });
const mockPay = (api, orderId) => post(api, "/api/checkout/mock", { orderId });

test("split pay: ₹50 + ₹49 on one check from two browsers; unlocks only when both land; idempotent", { skip }, async () => {
  const riya = client(), arjun = client();
  // invite path so both people have a sky (the bundle is only offered then) and the mid-split bundle guard is what answers
  const aId = (await post(riya, "/api/id", { nick: "Riya", birth_date: "1999-05-14", birth_time: "08:30", place_id: 1273294 })).body.id;
  const id = (await post(riya, "/api/pair/invite", { to: aId, relationship: "partner", me: { nick: "Arjun", birth_date: "2000-11-02", birth_time: null, place_id: 1275339 } })).body.checkId;
  const p1 = await post(riya, "/api/checkout", { checkId: id, tier: "match", split: true });
  assert.equal(p1.status, 200, JSON.stringify(p1.body));
  assert.equal(p1.body.split, 1);
  assert.equal(p1.body.amount, 5000);
  const again = await post(riya, "/api/checkout", { checkId: id, tier: "match", split: true, amount: 1 });
  assert.equal(again.body.orderId, p1.body.orderId, "re-tap reuses part 1; client amount ignored");
  await mockPay(riya, p1.body.orderId);
  await mockPay(riya, p1.body.orderId); // replay: no double effect

  let st = await riya(`/api/checkout/state?checkId=${id}`);
  assert.deepEqual(st.body.split, { paid: [1], next: 2, nextPaise: 4900 });
  assert.equal(st.body.unlocked, null, "half paid = still locked");
  assert.equal((await riya(`/api/check/${id}/report`)).status, 402);
  const s1 = await riya(`/api/checkout/status?orderId=${p1.body.orderId}`);
  assert.equal(s1.body.status, "paid");
  assert.equal(s1.body.unlocked, null);

  // the pay link (/check/<id>?pay=1) opened by the other person: a plain full-match request gets the other half
  const bundleBlocked = await post(arjun, "/api/checkout", { checkId: id, tier: "bundle" });
  assert.equal(bundleBlocked.status, 409, "no overpaying with a bundle mid-split");
  const p2 = await post(arjun, "/api/checkout", { checkId: id, tier: "match" });
  assert.equal(p2.body.split, 2);
  assert.equal(p2.body.amount, 4900);
  await mockPay(arjun, p2.body.orderId);
  st = await arjun(`/api/checkout/state?checkId=${id}`);
  assert.equal(st.body.unlocked, "match");
  assert.deepEqual(st.body.split.paid, [1, 2]);
  const done = await post(riya, "/api/checkout", { checkId: id, tier: "match", split: true });
  assert.equal(done.body.alreadyPaid, true);
});

test("3-match pack: credits on this browser only; one credit per check; never spent on an open check", { skip }, async () => {
  const me = client(), other = client();
  const first = (await post(me, "/api/check", CHECK)).body.id;
  const pack = await post(me, "/api/checkout", { product: "match_pack3", targetId: first });
  assert.equal(pack.status, 200, JSON.stringify(pack.body));
  assert.equal(pack.body.amount, 19900);
  await mockPay(me, pack.body.orderId);
  await mockPay(me, pack.body.orderId);
  assert.equal((await me(`/api/checkout/state?checkId=${first}`)).body.credits, 3);
  assert.equal((await other(`/api/checkout/state?checkId=${first}`)).body.credits, 0);

  const id = (await post(me, "/api/check", CHECK)).body.id;
  const r1 = await post(me, "/api/checkout/redeem", { checkId: id });
  assert.equal(r1.body.unlocked, "match");
  assert.equal(r1.body.spent, true);
  const r2 = await post(me, "/api/checkout/redeem", { checkId: id });
  assert.equal(r2.body.spent, false, "same check twice costs one credit");
  assert.equal((await me(`/api/checkout/state?checkId=${id}`)).body.credits, 2);
  assert.equal((await post(other, "/api/checkout/redeem", { checkId: (await post(other, "/api/check", CHECK)).body.id })).status, 402);
});

test("reconcile ('I paid, still locked') answers the current state", { skip }, async () => {
  const me = client();
  const id = (await post(me, "/api/check", CHECK)).body.id;
  const r = await post(me, "/api/checkout/reconcile", { checkId: id });
  assert.equal(r.status, 200);
  assert.equal(r.body.unlocked, null);
});
