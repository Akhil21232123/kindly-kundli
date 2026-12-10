// Fails (exit 1) if any file under src/components or src/app hard-codes a ₹ amount (₹ followed by digits).
// Every price must come from src/lib/pricing.ts (PRD 01 AC-35). Usage: node scripts/check-prices.mjs [srcDir]
import { readdir, readFile } from "node:fs/promises";
import { join, relative, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";

const src = process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), "../src");
const ROOTS = ["components", "app"];
const EXCLUDE = new Set(["lib/pricing.ts"]);
const TEXT = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".md", ".mdx", ".json", ".css", ".html", ".txt"]);
const RUPEE = /₹\s?\d/;

async function* walk(dir) {
  let entries;
  try { entries = await readdir(dir, { withFileTypes: true }); } catch { return; }
  for (const e of entries) {
    const p = join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== "node_modules" && !e.name.startsWith(".")) yield* walk(p); }
    else if (TEXT.has(extname(e.name))) yield p;
  }
}

const hits = [];
for (const r of ROOTS) {
  for await (const file of walk(join(src, r))) {
    const rel = relative(src, file).split("\\").join("/");
    if (EXCLUDE.has(rel)) continue;
    const lines = (await readFile(file, "utf8")).split("\n");
    lines.forEach((l, i) => { if (RUPEE.test(l)) hits.push(`${rel}:${i + 1}: ${l.trim().slice(0, 120)}`); });
  }
}
if (hits.length) {
  console.error(`[check-prices] ${hits.length} hard-coded ₹ amount(s). Import from src/lib/pricing.ts instead:\n` + hits.map((h) => "  " + h).join("\n"));
  process.exit(1);
}
console.log("[check-prices] ok: no hard-coded ₹ amounts in src/components or src/app");
