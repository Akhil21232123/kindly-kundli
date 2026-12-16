// Tiny local mock of the Gemini (v1beta generateContent) and Anthropic (v1/messages) APIs for writer tests.
// Scenarios are consumed one per request from a queue: ok | invalid_cite | 429 | malformed | 500 | slow.
// Answers are built from the request's own schema + fact ids, and use only "Person A"/"Person B".
import http from "node:http";
import { anchorsIn } from "../../src/lib/writer/jyotish.ts";

// The writer rejects lines that don't name a graha/rashi/yoga/koota from their cited fact: name one, like a real model.
const WEAKA = new Set(["chandra", "lagna", "nakshatra", "dasha", "bindu", "gochar", "ashtakavarga"]);
function named(prompt, id) {
  const line = prompt.split("\n").find((l) => l.startsWith(`${id} |`)) ?? "";
  const all = [...anchorsIn(line)];
  const a = all.find((x) => !WEAKA.has(x)) ?? all[0];
  return a ? ` (${a})` : "";
}
const pickIds = (prompt) => [...prompt.matchAll(/^([a-z0-9_.]+) \|/gm)].map((m) => m[1]);
const lower = (t) => (typeof t === "string" ? t.toLowerCase() : t);

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** "Your 2027" answers (free / paid areas / paid months), shaped to pass the year validators like a real model. */
export function yearAnswer(schema, prompt, scenario = "ok") {
  const P = schema.properties;
  const it = (text, cites) => ({ text: `${text}${named(prompt, cites[0])}.`, cites });
  const tv = prompt.split("\n").find((l) => l.startsWith("A.travel_verdict |")) ?? "";
  const seg = tv.match(/(ABROAD|LONG JOURNEY|SHORT TRIPS)[^.]*/)?.[0] ?? "";
  const tvMonths = MONTHS.filter((m) => seg.includes(m));
  const tvWord = /ABROAD/.test(tv) ? "a real window to go abroad" : /LONG JOURNEY/.test(tv) ? "a window for a long trip" : /SHORT TRIPS/.test(tv) ? "mostly short trips" : "no clear travel window, a quiet year";
  const travel = `For travel, the year shows ${tvWord}${tvMonths.length ? `, best in ${tvMonths[0]}` : ""}`;
  const area = (k) => {
    const c = [`A.${k}`, ...(k === "travel" && tv ? ["A.travel_verdict"] : [])];
    return {
      possible: `Your ${k} area moves with the planet named here${named(prompt, c[0])}. It sets the pace for the year. Use the good months fully and rest in the slow ones. ${k === "travel" ? travel : "Keep plans simple and steady"}.`,
      succeed: `You can grow in ${k} with small, steady steps in the strong months, and by asking people who know more.`,
      cites: scenario === "invalid_cite" ? ["invented.fact"] : c,
    };
  };
  const out = {};
  if (P.headline) {
    Object.assign(out, { headline: it("For your focus, this year asks for steady work and clear plans", ["Y.shape", "Y.answers"]) });
    for (const g of ["jupiter", "saturn", "rahu", "ketu"]) out[g] = it(`This planet sits where it shapes a big part of your year, so plan your moves around it calmly`, [`Y.${g}`]);
    out.best = it("Your best month has the strongest support, so start the important things then", ["Y.shape"]);
    out.toughest = it("Your toughest month needs patience, so keep your plans light and sleep well", ["Y.shape"]);
  }
  if (P.areas) { out.areas = {}; for (const k of Object.keys(P.areas.properties)) out.areas[k] = area(k); }
  if (P.hooks) { out.hooks = {}; for (const k of Object.keys(P.hooks.properties)) out.hooks[k] = it(`A slow planet crosses the house that runs your ${k} this year, and the full reading says what it opens`, [`H.${k}`]); }
  if (P.travel) out.travel = it(`${travel}, and the planet behind it is named here`, ["A.travel_verdict"]);
  if (P.months) out.months = MONTHS.map((m, i) => {
    const id = `Y.m${String(i + 1).padStart(2, "0")}`;
    return { happening: `In ${m} the planet in this month's fact sets the tone${named(prompt, id)}. Move with it and keep your plans simple.`,
      do: `In ${m}, finish one focused task you have been putting off.`, avoid: `In ${m}, avoid saying yes to everything.`, cites: [id] };
  });
  return out;
}
/** "Ask one question" / "Big Decisions" answers (lib/writer/ask.ts), shaped to pass their validators like a real model. */
const bestMonths = (prompt, id) => {
  const line = prompt.split("\n").find((l) => l.startsWith(`${id} |`)) ?? "";
  const seg = line.includes("Best months:") ? line.slice(line.indexOf("Best months:"), line.indexOf("Harder months")) : line.includes("big moves") ? line.slice(0, line.indexOf("Keep light")) : "";
  return MONTHS.filter((m) => seg.includes(m));
};
export function askAnswer(prompt, scenario = "ok") {
  const ids = [...prompt.matchAll(/^([A-Za-z0-9_.]+) \|/gm)].map((m) => m[1]);
  const ev = ids.filter((i) => /^Q\.(e\d|d9|d10|tilt|travel|dasha)$/.test(i)).slice(0, 3);
  const bad = scenario === "invalid_cite";
  const best = bestMonths(prompt, "Q.summary");
  const it = (text, cites) => ({ text, cites: bad ? ["invented.fact"] : cites });
  return {
    short: it(`Mostly a tendency, not a promise: this stretch gives real support with some slow patches${named(prompt, "Q.summary")}.`, ["Q.summary"]),
    why: ev.map((id, i) => it(`${["First", "Next", "Also"][i]}, the planet in this fact${named(prompt, id)} shapes your question clearly. It shows where effort pays off and where to wait.`, [id])),
    windows: it(`Your best months are ${best.join(" and ") || "spread across the year"}. Go slower in the harder months and keep plans simple.`, ["Q.summary"]),
    do: [it("Take one clear, small step in your best month and finish it.", ["Q.summary"]), it("Ask someone who has done this before for honest advice.", ["Q.summary"])],
    avoid: [it("Avoid big, rushed decisions in the slower months.", ["Q.summary"])],
    caveat: it("This shows the tendency of the time, not a fixed outcome. Your own choices decide the rest.", ["Q.chart"]),
  };
}
export function decideAnswer(prompt, scenario = "ok") {
  const bad = scenario === "invalid_cite";
  const must = { career: ["D.career.summary", "D.business.summary"], study: ["D.study.summary"], relationships: ["D.love.summary", "D.marriage.summary"], money: ["D.money.summary"],
    place: ["D.travel.summary", "D.family.summary"], moves: ["D.moves"], remedies: ["D.remedies"] };
  const sections = {};
  for (const [k, ids] of Object.entries(must)) {
    const best = [...new Set(ids.flatMap((id) => bestMonths(prompt, id)))];
    sections[k] = {
      summary: `For ${k}, the planet named in your facts${k === "moves" || k === "remedies" ? "" : named(prompt, ids[0])} sets the pace over these months. It gives a steady tendency, and the timing below matters more than speed.`,
      points: [`In ${k}, lean on the supportive stretch${k === "moves" || k === "remedies" ? "" : named(prompt, ids[0])} and plan your bigger steps around it.`, `Keep the slower months for preparation in ${k}, not for big launches.`],
      windows: k === "remedies" ? "Start them on any calm weekend and keep them gentle for a few weeks." : `For ${k}, the best months are ${best.join(" and ") || "spread through the window"}, and the rest suit steady work.`,
      cites: bad ? ["invented.fact"] : ids,
    };
  }
  return { overview: { text: `Over these months your strongest areas carry clear support${named(prompt, "D.career.summary")}, while a few slower stretches ask for patience. Use the best months for the big moves and the rest for steady preparation and learning.`, cites: ["D.career.summary"] }, sections };
}
const isAsk = (P) => !!(P?.short && P?.caveat);
const isDecide = (P) => !!(P?.overview && P?.sections?.properties?.remedies);
const isYear = (P) => !!(P && (P.headline || (P.areas && !P.sections) || P.months?.items?.properties?.happening));

function answer(schema, prompt, scenario) {
  if (isAsk(schema.properties)) return askAnswer(prompt, scenario);
  if (isDecide(schema.properties)) return decideAnswer(prompt, scenario);
  if (isYear(schema.properties)) return yearAnswer(schema, prompt, scenario);
  const ids = pickIds(prompt);
  const a = ids.find((i) => i.startsWith("chart.a.")) ?? ids[0];
  const b = ids.find((i) => i.startsWith("chart.b.")) ?? ids[0];
  const bad = scenario === "invalid_cite";
  const P = schema.properties;
  const tag = (o) => ({ ...o, text: o.text.replace(/([.!])?$/, (m) => `${named(prompt, o.cites[0])}${m || "."}`) });
  if (P.roasts) {
    const r = {
      roasts: [
        { key: "a", text: "Person A has the stars on speed dial: snacks first, feelings later.", cites: [bad ? "chart.a.placement.pluto" : a] },
        { key: "b", text: "Person B replies with memes and plans with vibes. Classic.", cites: [b] },
      ],
      teasers: [{ id: "fight_trigger", title: "Who starts the fight" }, { id: "red_flag_ranking", title: "Red flags, ranked" }, { id: "survival_tip", title: "How to survive this" }],
    };
    r.roasts = r.roasts.map(tag);
    return r;
  }
  const out = {};
  let n = 0;
  const cite = () => [bad && n === 0 ? (n++, "invented.fact") : ids[(n++) % ids.length]];
  if (P.sections) {
    out.sections = P.sections.items.properties.id.enum.map((id) => ({
      id,
      paragraphs: [
        { text: `For ${id.replace(/_/g, " ").replace(/\d+ ?/g, "")}, Person A and Person B get a calm, funny line grounded in the cited fact.`, cites: cite() },
        ...(id === "survival_tips" ? [{ text: "Pause before replying when the vibe heats up. It works.", cites: cite() }] : []),
      ],
    }));
  }
  if (P.verdict) out.verdict = { text: "Person A and Person B: cosmically chaotic but genuinely fun together.", cites: cite() };
  if (out.sections) out.sections = out.sections.map((x) => ({ ...x, paragraphs: x.paragraphs.map(tag) }));
  if (out.verdict) out.verdict = tag(out.verdict);
  if (P.story) out.story = P.story.items.properties.kind.enum.map((kind) => ({ kind, title: "Tap through", body: `The ${kind} slide, kept light and kind.`, cites: cite() })).map((x) => ({ ...x, body: tag({ text: x.body, cites: x.cites }).text }));
  return out;
}

export async function startMock(port = 0) {
  const queue = [];
  const log = [];
  const server = http.createServer((req, res) => {
    if (req.method === "GET" && req.url.startsWith("/v1beta/models")) {
      res.writeHead(200, { "content-type": "application/json" });
      return res.end(JSON.stringify({ models: ["gemini-2.5-flash", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.6-flash"].map((m) => ({ name: `models/${m}`, supportedGenerationMethods: ["generateContent"] })) }));
    }
    if (req.method === "GET" && req.url.startsWith("/v1/models/user")) {
      // models THIS key may use (an org key with guardrails: no Anthropic)
      res.writeHead(200, { "content-type": "application/json" });
      return res.end(JSON.stringify({ data: ["openai/gpt-x-mini", "google/gemini-9-flash", "openai/text-embedding-x"].map((id) => ({ id })) }));
    }
    if (req.method === "GET" && req.url.startsWith("/v1/models")) {
      res.writeHead(200, { "content-type": "application/json" });
      return res.end(JSON.stringify({ data: ["anthropic/claude-haiku-5.5", "anthropic/claude-sonnet-5.5", "openai/gpt-x"].map((id) => ({ id })) }));
    }
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      const p = JSON.parse(body || "{}");
      const gemini = req.url.includes(":generateContent");
      const or = req.url.startsWith("/v1/chat/completions");
      const prompt = gemini ? p.contents.map((c) => c.parts.map((x) => x.text).join("")).join("\n")
        : p.messages.filter((m) => m.role !== "system").map((m) => m.content).join("\n");
      const system = gemini ? p.systemInstruction?.parts?.[0]?.text ?? "" : or ? p.messages.find((m) => m.role === "system")?.content ?? "" : p.system ?? "";
      const hinted = () => { const sys = p.messages.find((m) => m.role === "system")?.content ?? ""; const i = sys.indexOf("matching this JSON schema:\n"); return i >= 0 ? JSON.parse(sys.slice(i + 28)) : null; };
      const schema = gemini ? p.generationConfig.responseSchema : or ? (p.response_format?.json_schema?.schema ?? hinted()) : p.output_config.format.schema;
      const scenario = queue.shift() ?? "ok";
      log.push({ provider: gemini ? "gemini" : or ? "openrouter" : "anthropic", url: req.url, scenario, prompt, system, key: req.headers["x-goog-api-key"] ?? req.headers["x-api-key"] ?? req.headers["authorization"], schemaType: lower(schema.type), body: p });
      const send = (status, obj) => setTimeout(() => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify(obj)); }, scenario === "slow" ? 3000 : 20);
      if (or && (scenario === "429" || scenario === "500")) return send(Number(scenario), { error: { code: Number(scenario), message: "x" } });
      if (or && scenario === "guardrail" && String(p.model).startsWith("anthropic/")) { queue.unshift("guardrail"); return send(404, { error: { code: 404, message: "0 endpoints out of 5 requested are available matching your guardrail restrictions and data policy." } }); }
      if (or && scenario === "guardrail") queue.length = 0;
      if (or && scenario === "noschema" && p.response_format) { queue.unshift("noschema"); return send(400, { error: { code: 400, message: "response_format json_schema is not supported by this model" } }); }
      if (scenario === "429") return send(429, gemini ? { error: { code: 429, status: "RESOURCE_EXHAUSTED", message: "quota" } } : { type: "error", error: { type: "rate_limit_error", message: "rate" } });
      if (scenario === "500") return send(500, gemini ? { error: { code: 500, status: "INTERNAL" } } : { type: "error", error: { type: "api_error", message: "x" } });
      const text = scenario === "malformed" ? '{"roasts": [ {"key": "a", "text": "unterminated' : JSON.stringify(answer(schema, prompt, scenario));
      const usage = { in: Math.round((prompt.length + system.length) / 4), out: Math.round(text.length / 4) };
      if (or) send(200, { id: "gen_mock", model: p.model, choices: [{ message: { role: "assistant", content: text }, finish_reason: "stop" }], usage: { prompt_tokens: usage.in, completion_tokens: usage.out } });
      else if (gemini) send(200, { candidates: [{ content: { role: "model", parts: [{ text }] }, finishReason: "STOP" }], usageMetadata: { promptTokenCount: usage.in, candidatesTokenCount: usage.out } });
      else send(200, { id: "msg_mock", type: "message", role: "assistant", model: p.model, stop_reason: "end_turn", content: [{ type: "text", text }], usage: { input_tokens: usage.in, output_tokens: usage.out } });
    });
  });
  await new Promise((r) => server.listen(port, r));
  return { url: `http://127.0.0.1:${server.address().port}`, queue, log, close: () => new Promise((r) => { server.closeAllConnections(); server.close(r); }) };
}

// `node scripts/tests/mock-ai.mjs 4011` runs it standalone (for a dev server started with WRITER_MOCK_URL).
if (import.meta.url === `file://${process.argv[1]}`) {
  const m = await startMock(Number(process.argv[2] ?? 4011));
  console.log("mock AI on", m.url);
}
