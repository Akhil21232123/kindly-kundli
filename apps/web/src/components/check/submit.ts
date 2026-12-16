"use client";
/**
 * Submit the check (PRD 01 §3.5.4, §6.2, §6.3; PRD 02 §6.3). Shared by both CheckFlow variants and the sticky bar.
 * Timeline: the match loader at once (real calculation steps, held for its minimum on success) → 8s "Taking longer than
 * usual" → 15s error + Retry (inputs preserved). Offline: message + auto-retry on `online`.
 * On success the FreeResult is cached client-side and the route changes to /check/[id] (prefetched meanwhile).
 */
import { track } from "@/lib/analytics";
import { clearSavedFlow, flowStore, setFlow, type FieldKey } from "./flowStore";
import { cacheResult, saveLocalCheck, type FreeResult } from "./lib";
import { loaderDone } from "@/components/loader/CosmicLoader";

type Router = { push: (href: string) => void; prefetch: (href: string) => void };

let running = false;
let onlineRetry: (() => void) | null = null;

const SIDE_STEP = (f: string): 1 | 2 => (f.startsWith("a.") ? 1 : 2);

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
  // the match loader comes up on the tap (owner, 16 Dec: instant feedback, the work shown while it runs)
  setFlow({ phase: "computing", stage: 2, progress: 0, slow: false, errorMsg: null, serverErrors: {} });
  const timers = [
    window.setTimeout(() => setFlow({ slow: true }), 8000),
  ];
  const rot = window.setInterval(() => setFlow((s) => (s.progress < 1 ? { progress: s.progress + 1 } : {})), 1200);
  const ctrl = new AbortController();
  const kill = window.setTimeout(() => ctrl.abort(), 15000);
  const done = () => { timers.forEach(clearTimeout); clearInterval(rot); clearTimeout(kill); running = false; };

  let ref: string | null = null;
  try { ref = new URLSearchParams(location.search).get("ref") ?? sessionStorage.getItem("aa_ref"); } catch { /* ignore */ }
  const body = {
    relationship: s0.rel,
    a: { nick: s0.a.nick.trim(), dob: s0.a.dob, time: s0.a.time, place_id: s0.a.city?.id },
    b: { nick: s0.b.nick.trim(), dob: s0.b.dob, time: s0.b.time, place_id: s0.b.city?.id },
    hide_names: s0.hideNames,
    ...(ref && /^[A-Za-z0-9]{6,16}$/.test(ref) ? { ref } : {}),
  };

  try {
    const r = await fetch("/api/check", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: ctrl.signal });
    const j = (await r.json().catch(() => ({}))) as { id?: string; error?: string; field?: string; code?: string };
    if (r.status === 400 && j.field) {
      done();
      const field = j.field as FieldKey;
      track("field_error", { field: field.replace(/^[ab]\./, "").replace("place_id", "city"), side: field.slice(0, 1), error_code: j.code ?? "server" });
      setFlow((s) => ({ phase: "form", serverErrors: { [field]: j.error ?? "Check this field." }, step: field === "consent" ? 2 : field === "relationship" ? 1 : SIDE_STEP(field), dir: -1, tried: { ...s.tried, [SIDE_STEP(field)]: true } }));
      return;
    }
    if (!r.ok || !j.id) {
      done();
      setFlow({ phase: "error", errorMsg: j.error ?? "The stars timed out. Your details are still here." });
      return;
    }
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
    loaderDone(); // success: the match loader plays its remaining steps for the deliberate minimum, like /id/add
    setFlow({
      phase: "done", resultId: id,
      resultSummary: fr ? { names: [fr.people[0].label, fr.people[1].label] } : null,
    });
    router.push(`/check/${id}`);
  } catch (e) {
    done();
    if (typeof navigator !== "undefined" && navigator.onLine === false) { setFlow({ phase: "offline" }); void submitCheck(router); return; }
    const aborted = (e as Error)?.name === "AbortError";
    setFlow({ phase: "error", errorMsg: aborted ? "The stars timed out. Your details are still here." : "Couldn't reach the stars. Your details are still here." });
  }
}

export function resetFlowForNewCheck() {
  setFlow((s) => ({
    phase: "form", step: 1, dir: -1, resultId: null, resultSummary: null, consent: false, errorMsg: null, serverErrors: {},
    tried: { 1: false, 2: false }, a: s.a, b: { nick: "", dob: "", time: null, city: null }, started: true,
  }));
}
