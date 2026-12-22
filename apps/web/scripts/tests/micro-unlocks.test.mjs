// Post-launch spec v2.0 (22 Dec) against a running dev server with MOCK_PAYMENTS=true (skipped if unreachable):
// Kundli in detail (₹39) and Numerology in detail (₹29) are sealed server-side until paid; My day today is free.
import assert from "node:assert/strict";
import { test } from "node:test";

const BASE = process.env.TEST_BASE_URL ?? "http://localhost:3000";
const up = await fetch(BASE + "/api/stats/week", { signal: AbortSignal.timeout(20000) }).then((r) => r.ok, () => false);
const skip = up ? false : `dev server not reachable at ${BASE}`;

function client() {
  let cookie = "";
  const ip = `10.7.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;
  return async (path, init = {}) => {
    const r = await fetch(BASE + path, { ...init, headers: { "content-type": "application/json", "x-forwarded-for": ip, cookie, ...(init.headers ?? {}) } });
    // keep every cookie the server sets (the device id and the daily choice are separate cookies)
    const jar = new Map(cookie ? cookie.split("; ").map((c) => [c.split("=")[0], c]) : []);
    for (const c of r.headers.getSetCookie?.() ?? []) { const kv = c.split(";")[0]; jar.set(kv.split("=")[0], kv); }
    cookie = [...jar.values()].join("; ");
    const text = await r.text();
    let body; try { body = JSON.parse(text); } catch { body = text; }
    return { status: r.status, body };
  };
}
const post = (api, path, body) => api(path, { method: "POST", body: JSON.stringify(body) });
const letters = () => Array.from({ length: 6 }, () => String.fromCharCode(97 + Math.floor(Math.random() * 26))).join("");

test("kundli in detail: the sealed blocks are not in the page until paid, then they are", { skip }, async () => {
  const me = client();
  const id = (await post(me, "/api/id", { nick: `Rohan Mehta ${letters()}`, birth_date: "1998-07-23", birth_time: "06:40", place_id: 1275339 })).body.id;
  assert.ok(id);
  let html = (await me(`/id/${id}`)).body;
  assert.match(html, /The detailed kundli is sealed/);
  assert.match(html, /data-locked="true"/);
  assert.match(html, /Unlock detailed reading|Unlock Yogas in your chart/);
  assert.doesNotMatch(html, /Vimshottari dasha: 120 years/, "the dasha timeline is not sent before payment");
  assert.doesNotMatch(html, /Cancelled because|Formed, but cancelled|Present, and not cancelled/, "no Mangal Dosh verdict before payment");
  const o = await post(me, "/api/checkout", { product: "kundli_detail", targetId: id, origin: "dasha" });
  assert.equal(o.status, 200, JSON.stringify(o.body));
  assert.equal(o.body.amount, 3900);
  await post(me, "/api/checkout/mock", { orderId: o.body.orderId });
  await post(me, "/api/checkout/mock", { orderId: o.body.orderId }); // idempotent
  html = (await me(`/id/${id}`)).body;
  assert.match(html, /Vimshottari dasha: 120 years/);
  assert.match(html, /Navamsa \(D9\)/);
  assert.doesNotMatch(html, /The detailed kundli is sealed/);
  assert.equal((await post(me, "/api/checkout", { product: "kundli_detail", targetId: id })).body.alreadyPaid, true);
});

test("numerology in detail: free core + real hook; the detail only after paying; owner only", { skip }, async () => {
  const me = client(), other = client();
  const r = await post(me, "/api/numerology", { domain: "life", full_name: `Rohan Mehta ${letters()}`, birth_date: "1998-07-23" });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.ok(r.body.words.lines.length >= 3);
  assert.equal(r.body.paid, false);
  assert.equal(r.body.deep, undefined, "no detail before payment");
  assert.match(r.body.teaser.lead, /Lo Shu grid has 2 missing numbers/); // 23-07-1998 misses 4 and 6
  assert.equal(JSON.stringify(r.body).includes("Om Budhaya"), false);
  const back = await me(`/api/numerology/${r.body.id}`);
  assert.equal(back.status, 200);
  assert.equal(back.body.deep, undefined);
  assert.equal((await other(`/api/numerology/${r.body.id}`)).status, 404, "someone else's reading");
  const o = await post(me, "/api/checkout", { product: "numerology_detail", targetId: r.body.id });
  assert.equal(o.body.amount, 2900);
  await post(me, "/api/checkout/mock", { orderId: o.body.orderId });
  const paid = await me(`/api/numerology/${r.body.id}`);
  assert.equal(paid.body.paid, true);
  assert.deepEqual(paid.body.deep.sections.map((s) => s.h), ["Your Lo Shu grid", "Your four pinnacles", "Remedies for your grahas"]);
  assert.equal(paid.body.deep.grid.flat().find((c) => c.number === 9).count, 2);
});

test("my day today: the full day report is free (no pay sheet)", { skip }, async () => {
  const me = client();
  await post(me, "/api/engagement/profile", { pick: 4 });
  const html = (await me("/daily")).body;
  assert.match(html, /Full day report/);
  assert.match(html, /Free to use/);
  assert.doesNotMatch(html, /30-day pass/);
});
