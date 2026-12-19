import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { BUNDLE_SEPARATE_PAISE, MENU, PRICE, PRICE_TEXT, TIERS, TIER_ORDER, splitParts, tierPrice } from "../../src/lib/pricing.ts";
import { PRODUCTS, isProduct } from "../../src/lib/products.ts";

test("prices (owner 16 Dec): match 99, 2027 99, bundle 149, pack 199, 2027 + Daily pass 149; every sold product reads pricing.ts", () => {
  assert.deepEqual(TIER_ORDER, ["match", "bundle"]);
  assert.deepEqual(TIER_ORDER.map((t) => TIERS[t].paise), [9900, 14900]);
  for (const t of TIER_ORDER) assert.equal(PRODUCTS[TIERS[t].product].paise, TIERS[t].paise, `${t} -> ${TIERS[t].product}`);
  assert.equal(PRODUCTS.year_full.paise, PRICE.year);
  assert.equal(PRODUCTS.year_full.table, "years");
  assert.equal(PRODUCTS.year_gift.paise, 9900);
  assert.equal(PRODUCTS.match_pack3.paise, 19900);
  assert.ok(PRODUCTS.match_pack3.paise < 3 * PRICE.match, "the pack is a real saving over three single matches");
  assert.equal(PRICE_TEXT.pack3Separate, "₹297");
  assert.equal(PRODUCTS.daily_day.paise, 1000);
  assert.equal(PRODUCTS.daily_pass30.paise, 9900);
  assert.equal(PRODUCTS.year_daily.paise, 14900);
  assert.equal(PRODUCTS.year_daily.table, "years");
  assert.equal(isProduct("year_daily"), true);
  assert.equal(PRICE_TEXT.yearDailySeparate, "₹198", "2027 + 30-day pass bought separately");
  assert.equal(BUNDLE_SEPARATE_PAISE, 29700, "separately = match + both 2027s");
  assert.equal(PRICE_TEXT.bundleSeparate, "₹297");
  assert.equal(tierPrice("bundle"), "₹149");
});

test("split pay is 50 / 49 and adds up to the price", () => {
  assert.deepEqual(splitParts(PRICE.match), [5000, 4900]);
  assert.deepEqual(PRICE_TEXT.split, ["₹50", "₹49"]);
  for (const p of [4900, 6900, 9900, 14900, 100, 4800]) assert.equal(splitParts(p)[0] + splitParts(p)[1], p);
});

test("Squad, Roast and Decoder are no longer sold; the menu keeps four products", () => {
  for (const p of ["single_scan", "roast_pack", "kalesh_decode", "squad_small"]) assert.equal(isProduct(p), false, p);
  for (const p of ["compat_scan", "match_bundle", "year_full", "match_pack3", "year_daily"]) assert.equal(isProduct(p), true, p);
  assert.equal(TIERS.single.sold || TIERS.squad.sold, false);
  assert.deepEqual(MENU.map((m) => m.name), ["Your sky", "Kundli milan", "Your year ahead", "Daily Kalesh"]);
});

const SCRIPT = fileURLToPath(new URL("../check-prices.mjs", import.meta.url));
function runOn(files) {
  const dir = mkdtempSync(join(tmpdir(), "prices-"));
  for (const [rel, body] of Object.entries(files)) {
    mkdirSync(join(dir, rel, ".."), { recursive: true });
    writeFileSync(join(dir, rel), body);
  }
  return spawnSync(process.execPath, [SCRIPT, dir], { encoding: "utf8" });
}

test("check-prices: fails on a hard-coded rupee amount in components/app, passes when clean", () => {
  const bad = runOn({ "components/Paywall.tsx": 'export const x = <b>Unlock for ₹49</b>;\n', "lib/pricing.ts": 'export const p = "₹29";\n' });
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /components\/Paywall\.tsx:1/);
  const spaced = runOn({ "app/page.tsx": "const a = '₹ 69';\n" });
  assert.equal(spaced.status, 1);
  const ok = runOn({ "components/Paywall.tsx": 'import { tierPrice } from "@/lib/pricing"; export const x = tierPrice("match");\n', "lib/pricing.ts": 'export const p = "₹29";\n', "app/x.tsx": "const r = '₹';\n" });
  assert.equal(ok.status, 0, ok.stderr);
});
