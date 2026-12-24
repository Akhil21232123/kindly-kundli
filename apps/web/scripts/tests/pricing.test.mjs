import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { MENU, PACKS_SOLD, PRICE, PRICE_TEXT, SPLIT_SOLD, TIERS, TIER_ORDER, splitParts } from "../../src/lib/pricing.ts";
import { PRODUCTS, isProduct } from "../../src/lib/products.ts";

test("prices (owner 22 + 24 Dec): kundli 39, match 39, year 49, numerology 29, ask 29, decide 149; every sold product reads pricing.ts", () => {
  assert.deepEqual(TIER_ORDER, ["match"]);
  assert.deepEqual(TIER_ORDER.map((t) => TIERS[t].paise), [3900]);
  for (const t of TIER_ORDER) assert.equal(PRODUCTS[TIERS[t].product].paise, TIERS[t].paise, `${t} -> ${TIERS[t].product}`);
  assert.equal(PRODUCTS.compat_scan.paise, 3900);
  assert.equal(PRODUCTS.year_full.paise, 4900);
  assert.equal(PRODUCTS.year_gift.paise, PRICE.year, "the gift follows the year");
  assert.equal(PRODUCTS.kundli_detail.paise, 3900);
  assert.equal(PRODUCTS.kundli_detail.table, "cosmic_ids");
  assert.equal(PRODUCTS.numerology_detail.paise, 2900);
  assert.equal(PRODUCTS.numerology_detail.table, "numerology_readings");
  assert.equal(PRODUCTS.ask_question.paise, 2900); // 24 Dec
  assert.equal(PRODUCTS.decide_report.paise, 14900); // 24 Dec
  assert.deepEqual([PRICE_TEXT.kundli, PRICE_TEXT.match, PRICE_TEXT.year, PRICE_TEXT.numerology], ["₹39", "₹39", "₹49", "₹29"]);
});

test("no packs, no paid Daily, no split since 22 Dec; old orders still resolve", () => {
  for (const p of ["match_bundle", "match_pack3", "year_daily", "daily_day", "daily_pass30"]) {
    assert.equal(isProduct(p), false, p);
    assert.ok(p in PRODUCTS, `${p} stays known so paid orders resolve`);
  }
  assert.equal(TIERS.bundle.sold, false);
  assert.equal(SPLIT_SOLD, false);
  assert.equal(PACKS_SOLD, false);
  // a match half-paid before 22 Dec still gets its other half, and the parts still add up
  for (const p of [3900, 4900, 9900, 100]) assert.equal(splitParts(p)[0] + splitParts(p)[1], p);
});

test("Squad, Roast and Decoder are no longer sold; the menu badges say Try now / Free to use", () => {
  for (const p of ["single_scan", "roast_pack", "kalesh_decode", "squad_small"]) assert.equal(isProduct(p), false, p);
  for (const p of ["compat_scan", "year_full", "year_gift", "kundli_detail", "numerology_detail", "ask_question", "decide_report"]) assert.equal(isProduct(p), true, p);
  assert.equal(TIERS.single.sold || TIERS.squad.sold, false);
  assert.deepEqual(MENU.map((m) => m.name), ["Your kundli", "Kundli milan", "Your year ahead", "Daily Kalesh"]);
  assert.deepEqual(MENU.map((m) => m.price.split(" · ")[0]), ["Try now", "Try now", "Try now", "Free to use"]);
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
