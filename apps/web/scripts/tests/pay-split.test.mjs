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

test("split pay is off (22 Dec): a split request opens one full-match order at today's price", { skip }, async () => {
  const riya = client();
  const id = (await post(riya, "/api/check", CHECK)).body.id;
  const p = await post(riya, "/api/checkout", { checkId: id, tier: "match", split: true });
  assert.equal(p.status, 200, JSON.stringify(p.body));
  assert.equal(p.body.split ?? null, null);
  assert.equal(p.body.amount, 3900);
  const full = await post(riya, "/api/checkout", { checkId: id, tier: "match" });
  assert.equal(full.body.orderId, p.body.orderId, "same order either way");
  await mockPay(riya, p.body.orderId);
  assert.equal((await riya(`/api/checkout/state?checkId=${id}`)).body.unlocked, "match");
});

test("packs and the paid Daily are no longer sold (22 Dec)", { skip }, async () => {
  const me = client();
  const first = (await post(me, "/api/check", CHECK)).body.id;
  for (const product of ["match_pack3", "year_daily", "daily_day", "daily_pass30", "match_bundle"]) {
    const r = await post(me, "/api/checkout", { product, targetId: first });
    assert.equal(r.status, 400, product);
  }
  assert.equal((await me(`/api/checkout/state?checkId=${first}`)).body.credits, 0);
});

test("reconcile ('I paid, still locked') answers the current state", { skip }, async () => {
  const me = client();
  const id = (await post(me, "/api/check", CHECK)).body.id;
  const r = await post(me, "/api/checkout/reconcile", { checkId: id });
  assert.equal(r.status, 200);
  assert.equal(r.body.unlocked, null);
});
