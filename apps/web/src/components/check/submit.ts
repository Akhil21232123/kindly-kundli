"use client";
/**
 * Submit the check (PRD 01 §3.5.4, §6.2, §6.3; PRD 02 §6.3; design v3 §7.4). Shared by both CheckFlow variants and
 * the sticky bar. Timeline: 150ms button spinner → 400ms compute log (real values: city coordinates + UTC offset,
 * Julian day, Lahiri ayanamsa, then the engine's Moon placements) → 8s "taking longer" log line → 15s error + Retry
 * (inputs preserved). Offline: message + auto-retry on `online`. On success the FreeResult is cached client-side,
 * the log finishes typing, then the route changes to /check/[id] (prefetched meanwhile), which renders from cache.
 * Consent: revealing = confirming 18+ (mono line under the button), so the body always carries consent: true.
 */
import { track } from "@/lib/analytics";
import { inputLines, loadGeo, resultLines, typingMs } from "./compute";
import { clearSavedFlow, flowStore, setFlow, type FieldKey } from "./flowStore";
import { cacheResult, saveLocalCheck, type FreeResult } from "./lib";

type Router = { push: (href: string) => void; prefetch: (href: string) => void };

let running = false;
let onlineRetry: (() => void) | null = null;

const SIDE_STEP = (f: string): 1 | 2 => (f.startsWith("a.") ? 1 : 2);
const KNOWN: FieldKey[] = ["a.nick", "a.dob", "a.time", "a.place_id", "b.nick", "b.dob", "b.time", "b.place_id", "relationship"];
const TIMEOUT_MSG = "The stars timed out. Your details are still here.";

export async function submitCheck(router: Router) {
  if (running) return;
  const s0 = flowStore.get();
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    setFlow({ phase: "offline" });
    if (!onlineRetry) {
      onlineRetry = () => { onlineRetry = null; if (flowStore.get().phase === "offline") void submitCheck(router); };
      window.addEventListener("online", onlineRetry, { once: true });
    }
    return;
  }
  running = true;
  const t0 = performance.now();
  setFlow({ phase: "computing", stage: 0, progress: 0, slow: false, errorMsg: null, serverErrors: {}, t0, log: [] });
  // input lines as soon as the coordinates file is in (it is prefetched when a city field is focused)
  let base = inputLines(s0.a, s0.b);
  void loadGeo().then(() => {
    if (flowStore.get().phase !== "computing") return;
    base = inputLines(s0.a, s0.b);
    setFlow((s) => { const i = s.log.findIndex((l) => l.k === "EPHEMERIS"); return i < 0 ? {} : { log: [...base, ...s.log.slice(i)] }; });
  });
  setFlow({ log: [...base, ...resultLines(null)] });
  const timers = [
    window.setTimeout(() => setFlow({ stage: 1 }), 150),
    window.setTimeout(() => setFlow({ stage: 2 }), 400),
    window.setTimeout(() => setFlow((s) => ({ slow: true, log: [...s.log, { k: "STATUS", v: "taking longer than usual · still on it", status: "…" }] })), 8000),
  ];
  const ctrl = new AbortController();
  const kill = window.setTimeout(() => ctrl.abort(), 15000);
  const done = () => { timers.forEach(clearTimeout); clearTimeout(kill); running = false; };
  const fail = (msg: string) => {
    done();
    setFlow((s) => ({ phase: "error", errorMsg: msg, log: [...s.log.filter((l) => l.status !== "…"), { k: "ERROR", v: msg, status: "err" }] }));
  };

  let ref: string | null = null;
  try { ref = new URLSearchParams(location.search).get("ref") ?? sessionStorage.getItem("aa_ref"); } catch { /* ignore */ }
  const body = {
    relationship: s0.rel,
    a: { nick: s0.a.nick.trim(), dob: s0.a.dob, time: s0.a.time, place_id: s0.a.city?.id },
    b: { nick: s0.b.nick.trim(), dob: s0.b.dob, time: s0.b.time, place_id: s0.b.city?.id },
    hide_names: s0.hideNames,
    consent: true,
    ...(ref && /^[A-Za-z0-9]{6,16}$/.test(ref) ? { ref } : {}),
  };

  try {
    const r = await fetch("/api/check", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: ctrl.signal });
    const j = (await r.json().catch(() => ({}))) as { id?: string; error?: string; field?: string; code?: string };
    if (r.status === 400 && j.field && KNOWN.includes(j.field as FieldKey)) {
      done();
      const field = j.field as FieldKey;
      track("field_error", { field: field.replace(/^[ab]\./, "").replace("place_id", "city"), side: field.slice(0, 1), error_code: j.code ?? "server" });
      setFlow((s) => ({ phase: "form", log: [], serverErrors: { [field]: j.error ?? "Check this field." }, step: field === "relationship" ? 1 : SIDE_STEP(field), dir: -1, tried: { ...s.tried, [SIDE_STEP(field)]: true } }));
      return;
    }
    if (!r.ok || !j.id) { fail(j.error ?? TIMEOUT_MSG); return; }
    const id = j.id;
    setFlow({ progress: 2 });
    router.prefetch(`/check/${id}`);
    let fr: FreeResult | null = null;
    try {
      const g = await fetch(`/api/check/${id}`, { signal: ctrl.signal, cache: "no-store" });
      if (g.ok) fr = (await g.json()) as FreeResult;
    } catch { /* the result page fetches it itself */ }
    if (fr) { cacheResult(fr); saveLocalCheck(fr); }
    done();
    clearSavedFlow();
    // let the engine lines finish typing (bounded), then hand over to the result page (rendered from cache)
    const before = flowStore.get().log;
    const after = [...before.filter((l) => l.k !== "STATUS" && l.k !== "EPHEMERIS" && !l.k.startsWith("MOON") && l.k !== "ASHTAKOOTA"), ...resultLines(fr)];
    // a fast engine answers before the log is even on screen: show it anyway, it's the receipt for the maths
    const shown = Math.max(0, performance.now() - t0 - 400);
    setFlow({ log: after, stage: 2 });
    const wait = Math.min(2400, Math.max(450, typingMs(after) - shown + 450));
    const reduce = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(() => {
      router.push(`/check/${id}`);
      // the form keeps showing the finished log while the route changes; "done" (back = result link) after that
      window.setTimeout(() => setFlow({ phase: "done", resultId: id, resultSummary: fr ? { names: [fr.people[0].label, fr.people[1].label] } : null }), 900);
    }, reduce ? 150 : wait);
  } catch (e) {
    if (typeof navigator !== "undefined" && navigator.onLine === false) { done(); setFlow({ phase: "offline", log: [] }); void submitCheck(router); return; }
    const aborted = (e as Error)?.name === "AbortError";
    fail(aborted ? TIMEOUT_MSG : "Couldn't reach the stars. Your details are still here.");
  }
}

export function resetFlowForNewCheck() {
  setFlow((s) => ({
    phase: "form", step: 1, dir: -1, resultId: null, resultSummary: null, errorMsg: null, serverErrors: {}, log: [],
    tried: { 1: false, 2: false }, a: s.a, b: { nick: "", dob: "", time: null, city: null }, started: true,
  }));
}
