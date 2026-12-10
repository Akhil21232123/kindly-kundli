import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { TIERS, TIER_ORDER, tierPrice } from "../../src/lib/pricing.ts";
import { PRODUCTS } from "../../src/lib/products.ts";

test("tier prices come from pricing.ts (29 / 49 / 69) and every sold product reads them", () => {
  assert.deepEqual(TIER_ORDER.map((t) => TIERS[t].paise), [2900, 4900, 6900]);
  for (const t of TIER_ORDER) assert.equal(PRODUCTS[TIERS[t].product].paise, TIERS[t].paise, `${t} -> ${TIERS[t].product}`);
  assert.equal(PRODUCTS.roast_pack.paise, TIERS.single.paise);
  assert.equal(PRODUCTS.kalesh_decode.paise, TIERS.single.paise);
  assert.equal("squad_large" in PRODUCTS, false, "4–6 person squads are not sold");
  assert.equal(tierPrice("squad"), "₹" + TIERS.squad.paise / 100);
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
