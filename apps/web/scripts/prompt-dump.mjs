// Dump the EXACT prompts + schemas the writer sends, for sample charts computed by the local engine, so they can be read
// (and live-tested on a preview) without calling any model.
//   cd apps/web && node --import ./scripts/tests/register.mjs scripts/prompt-dump.mjs [outDir]
// Needs the astro engine on ASTRO_SERVICE_URL (default http://127.0.0.1:8000). Writes one .txt per prompt.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { factPool, ANON } from "../src/lib/writer/facts.ts";
import { FREE_SCHEMA, freePrompt, reportPrompt, STYLE } from "../src/lib/writer/prompts.ts";
import { idPrompt } from "../src/lib/writer/id.ts";
import { areasSchema, freeSchema, MONTHS_SCHEMA as YEAR_MONTHS_SCHEMA, yearAreasPrompt, yearFreePrompt, yearMonthsPrompt } from "../src/lib/writer/year.ts";
import { dailyFacts, dailyPrompt } from "../src/lib/writer/daily-prompt.ts";
import { REPORT_SCHEMA, reportFacts, reportPrompt as dayReportPrompt } from "../src/lib/writer/daily-report.ts";
import { forecast } from "../src/lib/engagement/forecast.ts";

const OUT = process.argv[2] ?? "/home/claude/scripts/qa/prompts";
const BASE = process.env.ASTRO_SERVICE_URL ?? "http://127.0.0.1:8000";
const H = { "content-type": "application/json", "x-service-secret": process.env.ASTRO_SERVICE_SECRET ?? "dev-secret" };
const post = async (path, body) => { const r = await fetch(BASE + path, { method: "POST", headers: H, body: JSON.stringify(body) }); if (!r.ok) throw new Error(`${path} ${r.status} ${await r.text()}`); return r.json(); };
const get = async (path) => (await fetch(BASE + path, { headers: H })).json();

const P = {
  jaipur: { birth_date: "2003-04-14", birth_time: "22:40", lat: 26.9124, lon: 75.7873, tz: "Asia/Kolkata" },
  unknown: { birth_date: "1999-08-21", birth_time: null, lat: 19.076, lon: 72.8777, tz: "Asia/Kolkata" },
  blr: { birth_date: "2001-11-30", birth_time: "13:05", lat: 12.9716, lon: 77.5946, tz: "Asia/Kolkata" },
};
const ANSWERS = { focus: "career", status: "student", life: "situationship", lesson: "saying_no" };

mkdirSync(OUT, { recursive: true });
const write = (name, prompt, schema) => {
  const body = `=== SYSTEM ===\n${STYLE}\n\n=== USER ===\n${prompt}\n\n=== SCHEMA ===\n${JSON.stringify(schema, null, 1)}\n`;
  writeFileSync(join(OUT, `${name}.txt`), body);
  console.log(`${name}.txt  ~${Math.round(body.length / 4)} tokens`);
};

// Rashi Patra readings
for (const k of ["jaipur", "unknown"]) {
  const chart = await post("/v2/chart", P[k]);
  write(`id-${k}`, idPrompt({ chart }).prompt, { reading: "string", cites: ["fact ids"] });
}
// Match: free + paid
const m = await post("/v2/match", { a: P.jaipur, b: P.blr, symmetric: true });
write("match-free", freePrompt(factPool(m, ANON, "free"), ANON, "partner"), FREE_SCHEMA);
const rp = reportPrompt(m, "match", "partner");
write("match-paid", rp.prompt, rp.schema);
const ms = await post("/v2/match", { a: P.unknown, b: P.unknown, symmetric: true });
const sp = reportPrompt(ms, "single", "partner");
write("single-paid-unknown-time", sp.prompt, sp.schema);
// 2027
for (const k of ["jaipur", "unknown"]) {
  const { year } = await post("/v2/year", { person: P[k], year: 2027 });
  const yf = yearFreePrompt(year, ANSWERS);
  write(`year-free-${k}`, yf.prompt, freeSchema(yf.open));
  const ya = yearAreasPrompt(year, ANSWERS);
  write(`year-areas-${k}`, ya.prompt, areasSchema(ya.keys, ya.travel));
  write(`year-months-${k}`, yearMonthsPrompt(year, ANSWERS).prompt, YEAR_MONTHS_SCHEMA);
}
// Daily
const chart = await post("/v2/chart", P.jaipur);
for (const day of ["2026-12-15", "2027-06-03"]) {
  const t = await get(`/engage/transits?date=${day}`);
  const f = forecast(chart.moon.sign_index, day, t, chart.moon.nakshatra_index, chart.ashtakavarga?.bav?.Moon ?? null);
  write(`daily-${day}`, dailyPrompt(f, dailyFacts(f)), "line/tip: {text, cites}");
}
// Daily paid full day report: with a janma nakshatra in Mumbai, and a picked rashi only (no nakshatra) in New Delhi
for (const [day, place, withNak] of [["2026-12-16", 1275339, true], ["2027-06-03", null, false]]) {
  const t = await get(`/engage/transits?date=${day}`);
  const nak = withNak ? chart.moon.nakshatra_index : null;
  const d = await get(`/engage/day?date=${day}&moon=${chart.moon.sign_index}${nak != null ? `&nak=${nak}` : ""}${place ? `&place_id=${place}` : ""}`);
  const f = forecast(chart.moon.sign_index, day, t, nak);
  write(`daily-report-${day}${withNak ? "-nak" : "-rashi"}`, dayReportPrompt(d, f, reportFacts(d, f)), REPORT_SCHEMA);
}
