// Export static per-pose SVG fallbacks (PRD 03 §5.4) from the same geometry the live runtime renders.
// Run: node --experimental-strip-types scripts/gen-mascot.mjs   (Node ≥ 22.6)
import { writeFileSync, mkdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { buildMascot, buildMark, toSVG } from "../src/components/ds/mascot/geometry.ts";
import { POSE_IDS, POSE_LABEL } from "../src/components/ds/mascot/meta.ts";

const out = new URL("../public/mascot/", import.meta.url);
mkdirSync(out, { recursive: true });
for (const p of POSE_IDS) {
  const svg = toSVG(buildMascot(p, { id: `p${p}` }), { role: "img", "aria-label": POSE_LABEL[p] });
  const name = `pose-${String(p).padStart(2, "0")}.svg`;
  writeFileSync(new URL(name, out), svg);
  console.log(name, `${(svg.length / 1024).toFixed(1)} KB`, `gz ${(gzipSync(svg).length / 1024).toFixed(1)} KB`);
}
const mark = toSVG(buildMark({ id: "m" }), { role: "img", "aria-label": "AstroApocalypse" });
writeFileSync(new URL("mark.svg", out), mark);
console.log("mark.svg", `${(mark.length / 1024).toFixed(1)} KB`);
