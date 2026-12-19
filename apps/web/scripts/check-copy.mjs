// Content governance (owner, 19 Dec): no literal forecast year in user-facing code or copy, and no "For entertainment
// only" line. Comments are ignored; the calendar year lives only in src/lib/year/when.ts. Runs in `pnpm build` and
// `pnpm check-copy`; fails the build on a hit so stale single-year copy never reaches production.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("../src/", import.meta.url).pathname;
const ALLOW = new Set(["lib/year/when.ts"]);
const SKIP_DIRS = new Set(["orbit", "quest", "styleguide", "roast", "decode", "squad", "leaderboard"]); // parked, never served
const RULES = [
  { re: /\b20(2[7-9]|3\d)\b/, why: "literal calendar year (say \"the year ahead\"; import FORECAST_YEAR if code needs the number)" },
  { re: /for entertainment only/i, why: "the entertainment line was removed site-wide (use the AI note)" },
];
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " ")).replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1");
const files = [];
(function walk(d) {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) { if (!SKIP_DIRS.has(n)) walk(p); continue; }
    if (/\.(tsx?|mjs)$/.test(n) && !/\.test\./.test(n)) files.push(p);
  }
})(ROOT);
const hits = [];
for (const f of files) {
  const rel = f.slice(ROOT.length);
  if (ALLOW.has(rel)) continue;
  strip(readFileSync(f, "utf8")).split("\n").forEach((line, i) => {
    for (const r of RULES) if (r.re.test(line)) hits.push(`${rel}:${i + 1}: ${r.why}\n    ${line.trim().slice(0, 140)}`);
  });
}
if (hits.length) { console.error(`check-copy: ${hits.length} problem(s)\n` + hits.join("\n")); process.exit(1); }
console.log(`check-copy: ok (${files.length} files)`);
