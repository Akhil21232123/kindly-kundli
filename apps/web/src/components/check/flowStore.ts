"use client";
/**
 * One check-form state shared by every mounted <CheckFlow/> (mobile "inline" + desktop "hero-card" can both be in
 * the DOM; whichever is visible drives it). Fields persist in sessionStorage for 30 minutes
 * (PRD 01 §6.4 / AC-23) and are cleared on submit.
 */
import { createStore, useStore } from "@/components/ds/hooks";
import type { City } from "@/components/ds";
import type { LogLine } from "@/components/instrument";
import type { Relationship } from "./lib";

export type Person = { nick: string; dob: string; time: string | null; city: City | null };
export type FieldKey = "a.nick" | "a.dob" | "a.time" | "a.place_id" | "b.nick" | "b.dob" | "b.time" | "b.place_id" | "relationship";
export type Phase = "form" | "computing" | "error" | "offline" | "done";

export type FlowState = {
  rel: Relationship;
  step: 1 | 2;
  dir: 1 | -1;
  a: Person;
  b: Person;
  hideNames: boolean;
  phase: Phase;
  /** user has focused / opened the form (sticky + header CTA states) */
  started: boolean;
  /** "Reading the stars" copy index (real progress) and slow flag (8s) */
  progress: number;
  /** 0 pressed · 1 spinner (150ms) · 2 compute log (400ms) */
  stage: 0 | 1 | 2;
  slow: boolean;
  /** compute log lines (real values from the inputs, then from the engine) and the submit start time */
  log: LogLine[];
  t0: number;
  errorMsg: string | null;
  serverErrors: Partial<Record<FieldKey, string>>;
  /** submit attempted on this step: show "required" errors */
  tried: { 1: boolean; 2: boolean };
  resultId: string | null;
  resultSummary: { names: [string, string] } | null;
};

const emptyPerson = (): Person => ({ nick: "", dob: "", time: null, city: null });
export const initialFlow = (): FlowState => ({
  rel: "partner", step: 1, dir: 1, a: emptyPerson(), b: emptyPerson(), hideNames: false,
  phase: "form", started: false, progress: 0, stage: 0, slow: false, log: [], t0: 0, errorMsg: null, serverErrors: {}, tried: { 1: false, 2: false },
  resultId: null, resultSummary: null,
});

export const flowStore = createStore<FlowState>(initialFlow());
export const useFlow = () => useStore(flowStore, flowStore.get());
export const setFlow = (patch: Partial<FlowState> | ((s: FlowState) => Partial<FlowState>)) =>
  flowStore.set((s) => ({ ...s, ...(typeof patch === "function" ? patch(s) : patch) }));

const KEY = "aa_flow";
const TTL = 30 * 60_000;
type Saved = { at: number; rel: Relationship; step: 1 | 2; a: Person; b: Person; hideNames: boolean };

let restored = false;
/** Restore once per page load. */
export function restoreFlow() {
  if (restored) return;
  restored = true;
  try {
    // Back after a result (even after the result tab was reloaded) returns to the result link, not an empty form
    // (PRD 01 §6.4). Only the check id + nicknames already on this device are kept; no birth details, no score.
    const d = JSON.parse(sessionStorage.getItem(DONE) || "null") as { at: number; resultId: string; resultSummary: FlowState["resultSummary"] } | null;
    if (d && Date.now() - d.at < TTL) {
      const names = d.resultSummary?.names;
      setFlow({ phase: "done", resultId: d.resultId, resultSummary: names ? { names } : null, started: true });
      return;
    }
    const s = JSON.parse(sessionStorage.getItem(KEY) || "null") as Saved | null;
    if (!s) return;
    if (Date.now() - s.at > TTL) { sessionStorage.removeItem(KEY); return; }
    setFlow({ rel: s.rel, step: s.step, a: s.a, b: s.b, hideNames: s.hideNames, started: true });
  } catch { /* ignore */ }
}

const DONE = "aa_flow_done";
let t = 0;
flowStore.subscribe(() => {
  if (typeof window === "undefined" || !restored) return;
  clearTimeout(t);
  t = window.setTimeout(() => {
    const s = flowStore.get();
    try {
      if (s.phase === "done" && s.resultId) sessionStorage.setItem(DONE, JSON.stringify({ at: Date.now(), resultId: s.resultId, resultSummary: s.resultSummary }));
      else sessionStorage.removeItem(DONE);
    } catch { /* ignore */ }
    if (s.phase === "done") return;
    const any = s.a.nick || s.a.dob || s.a.city || s.b.nick || s.b.dob || s.b.city;
    try {
      if (!any) sessionStorage.removeItem(KEY);
      else sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), rel: s.rel, step: s.step, a: s.a, b: s.b, hideNames: s.hideNames } satisfies Saved));
    } catch { /* ignore */ }
  }, 150);
});

export function clearSavedFlow() { try { sessionStorage.removeItem(KEY); } catch { /* ignore */ } }

/* ---------- validation (client mirror of /api/check; server copy wins on 400) ---------- */
export const COPY = {
  nick: "Add a name or nickname (up to 24 characters).",
  dob: "Enter the full date: DD / MM / YYYY.",
  place: "Pick a city from the list so we get the coordinates right.",
} as const;

export function personErrors(p: Person, side: "a" | "b"): Partial<Record<FieldKey, string>> {
  const e: Partial<Record<FieldKey, string>> = {};
  const n = p.nick.trim();
  if (n.length < 1 || n.length > 24) e[`${side}.nick`] = COPY.nick;
  if (!p.dob) e[`${side}.dob`] = COPY.dob;
  if (!p.city) e[`${side}.place_id`] = COPY.place;
  return e;
}
