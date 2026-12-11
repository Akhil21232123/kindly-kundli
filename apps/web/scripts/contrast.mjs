// WCAG 2.x contrast for every text/background token pair in src/styles/tokens.css.
// Usage: node scripts/contrast.mjs   (exits 1 if any pair misses its target)
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../src/styles/tokens.css", import.meta.url), "utf8").split("@media")[0];
const raw = Object.fromEntries([...css.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const val = (n) => { let v = raw[n]; for (let i = 0; i < 5 && v?.startsWith("var("); i++) v = raw[v.slice(6, -1)]; return v; };
const rgb = (c) => {
  if (c.startsWith("#")) { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1]; }
  const [r, g, b, a = 1] = c.match(/[\d.]+/g).map(Number); return [r, g, b, a];
};
const over = (fg, bg) => fg.slice(0, 3).map((x, i) => x * fg[3] + bg[i] * (1 - fg[3]));
const lum = ([r, g, b]) => [r, g, b].map((x) => x / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
  .reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (fgTok, bgTok) => {
  const bg = rgb(val(bgTok)); const bgs = bg[3] < 1 ? over(bg, rgb(val("bg-canvas"))) : bg;
  const fg = over(rgb(val(fgTok)), bgs);
  const [a, b] = [lum(fg), lum(bgs)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
};

const DARK = ["bg-canvas", "surface-1", "surface-2", "surface-3"];
// [text token, backgrounds, minimum ratio, note]
const PAIRS = [
  ["text-primary", DARK, 4.5, "body"], ["text-secondary", DARK, 4.5, "body"], ["text-muted", DARK, 4.5, "micro-copy"],
  ["text-faint", DARK, 3, "non-essential labels"], ["lime-400", DARK, 4.5, "kickers, scores"], ["pink-500", DARK, 4.5, "accent text"],
  ["error-400", DARK, 4.5, "errors"], ["warning-500", DARK, 4.5, "warnings"], ["info-400", DARK, 4.5, "notices"], ["success-500", DARK, 4.5, "success"],
  ["text-primary", ["surface-header"], 4.5, "header"],
  ["text-on-cta", ["cta-fill", "cta-fill-hover", "cta-fill-active"], 4.5, "primary CTA label"],
  ["text-on-cta", ["pay-fill", "pay-fill-hover", "pay-fill-active"], 4.5, "pay label"],
  ["text-on-cta", ["pink-500", "error-400", "bg-paper"], 4.5, "ink on pink pill / error / paper"],
  ["text-primary", ["trust-900"], 4.5, "trust body"], ["trust-300", ["trust-900", "bg-canvas", "surface-2"], 4.5, "trust text"],
  ["text-on-paper-muted", ["bg-paper"], 4.5, "paper share card"], ["pink-700", ["bg-paper"], 4.5, "paper accent"],
  ["text-secondary", ["surface-4"], 4.5, "disabled-look button label"],
  ["focus-ring", ["bg-canvas", "surface-2"], 3, "focus ring (non-text)"], ["trust-500", ["trust-900", "bg-canvas"], 3, "pay focus / seal ring"],
  ["border-control", ["bg-canvas", "surface-2"], 3, "secondary button outline (non-text)"],
  ["data-fill", ["data-track"], 3, "meter fill vs track"], ["data-low", ["data-track"], 3, "red-flag fill vs track"],
];

let bad = 0;
const rows = [];
for (const [fg, bgs, min, note] of PAIRS) for (const bg of bgs) {
  const r = ratio(fg, bg); const ok = r >= min; if (!ok) bad++;
  rows.push(`${ok ? "ok  " : "FAIL"} ${fg.padEnd(20)} on ${bg.padEnd(16)} ${r.toFixed(2).padStart(6)} : 1  (min ${min}, ${note})`);
}
console.log(rows.join("\n"));
console.log(bad ? `\n${bad} pair(s) below target` : `\nall ${rows.length} pairs pass`);
process.exit(bad ? 1 : 0);
