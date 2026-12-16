"use client";
/**
 * One loader per kind of wait, each showing what is actually being worked out: the steps are the real calculation
 * steps the engine runs (owner, 16 Dec: "show like 10 words with progress, so people see the work"). A playful verb
 * line under the step is a clearly-a-joke spinner ("Bribing Mangal…"). Vector + CSS only.
 *
 * overlay (default): full screen, and the page behind is locked while it shows (inert + no scroll), so nothing else
 * can be tapped mid-request. inline: sits in place (route fallbacks, the paid report being written).
 *
 * Progress: eases toward ~90% while the work runs; when the work is done (`loaderDone()`, or the overlay leaving on a
 * navigation) it runs the remaining steps and closes. Compute flows (match, year, unlock, daily) stay up for a
 * deliberate minimum (MIN_MS, owner's wish) so the steps can be seen: if the work finishes first, a frozen, locked copy
 * of the overlay plays the remaining steps until the minimum, then the finish beat. Never longer than the work + the
 * minimum, and a failure (unmount without done or navigation) just fades at once. If the next page shows an inline
 * loader of the same kind, it carries on from the same progress instead of starting over.
 * Reduced motion: the steps show as a static checklist. Animation is transform / opacity only.
 */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

export type LoaderKind = "match" | "year" | "unlock" | "report" | "daily" | "ask" | "decide" | "page";

/** What the engine (and the writer) really do, in order, in plain words. */
const STEPS: Record<LoaderKind, string[]> = {
  match: [
    "Casting both birth charts", "Placing both Chandras in their nakshatras", "Checking work-ethic vibe, the first koota",
    "Vashya koota: who pulls whom", "Tara koota: counting from one birth star to the other", "Yoni koota: matching your nakshatra animals",
    "Graha Maitri: are your Chandra lords friends?", "Gana koota: Deva, Manushya or Rakshasa", "Bhakoot: the distance between your Chandra rashis",
    "Nadi koota: the heaviest of the eight", "Checking Mangal Dosh, both ways", "Looking for dosha cancellations",
    "Adding up the 36 gunas", "Sealing your score until you open it",
  ],
  year: [
    "Rewinding the sky to your birth night", "Placing Chandra in your nakshatra", "Counting your Vimshottari dasha",
    "Walking Shani through 2027, day by day", "Checking Sade Sati and Dhaiya", "Tracking Guru across the year",
    "Marking Rahu–Ketu shifts", "Spotting vakri (retrograde) turns", "Weighing Ashtakavarga support points",
    "Checking vedha, the blocking houses", "Scoring your twelve months", "Writing your year in plain English",
  ],
  unlock: [
    "Waiting for your bank's reply", "Checking the payment signature", "Matching the amount to your order",
    "Recording your unlock", "Breaking the seal", "Getting the full report ready",
  ],
  report: [
    "Reading both kundlis", "Picking the strongest facts", "Weighing every koota", "Mangal Dosh and its cancellations",
    "Reading both running dashas", "Writing chemistry and communication", "Writing fights and red flags",
    "Writing survival tips", "Checking every line against your charts", "Making your story cards", "Finishing your marksheet",
  ],
  daily: [
    "Finding sunrise in your city", "Reading today's tithi", "Finding today's nakshatra and yoga", "Checking the karana for Bhadra",
    "Timing Rahu Kaal, Yamaganda and Gulika", "Marking Abhijit, the strong midday window", "Laying out the day's choghadiya",
    "Checking Disha Shool, the direction to skip", "Counting Chandra from your rashi", "Checking Shani, Guru and Rahu from your Chandra",
    "Finding who to avoid and who to call", "Writing your day in plain English",
  ],
  ask: [
    "Rewinding the sky to your birth night", "Finding your lagna and Chandra", "Reading the houses your question lives in",
    "Checking their lords and the karaka", "Counting your Mahadasha, Antardasha and Pratyantardasha", "Walking Guru and Shani through the next 12 months",
    "Weighing Ashtakavarga support, month by month", "Checking vedha, the blocking houses", "Looking for the Guru–Shani double transit",
    "Checking your Navamsa and Dashamsha", "Picking your best and slower months", "Sealing your answer until you open it",
  ],
  decide: [
    "Rewinding the sky to your birth night", "Laying out 24 months of Gochar", "Career: 10th house, Shani, Budh, Surya",
    "Job or business: weighing the 6th against the 7th", "Reading your Dashamsha, the career chart", "Studies: 4th, 5th and 9th houses",
    "Relationships: 7th house, Shukra, Guru and Navamsa", "Money habits: 2nd and 11th houses", "Abroad: 12th house, Rahu and the travel yogas",
    "Lining up every dasha change", "Scoring all 24 months for big moves", "Choosing remedies for the grahas you lean on",
  ],
  page: ["Opening the sky"],
};
/** The joke line under the step, like a spinner. Obviously not a claim. */
const VERBS: Record<LoaderKind, string[]> = {
  match: ["Introducing two Chandras", "Asking Nadi nicely", "Calming Mangal down", "Bribing Shukra with sweets", "Untangling Rahu", "Counting gunas twice", "Not peeking at the score"],
  year: ["Consulting Shani", "Untangling Rahu", "Bribing Mangal", "Asking Guru for good news", "Reasoning with Ketu", "Flipping through 365 days", "Aligning nakshatras"],
  unlock: ["Knocking on the bank's door", "Finding the key", "Polishing the seal", "Unrolling the scroll"],
  report: ["Consulting Shani", "Arguing with Mangal", "Cross-checking with Guru", "Untangling Rahu", "Cutting the jargon", "Sharpening every line"],
  daily: ["Waking up Surya", "Checking on Chandra", "Dodging Rahu Kaal", "Asking the panchang", "Bribing Budh", "Making chai for Shani"],
  ask: ["Consulting Shani", "Asking Guru nicely", "Untangling Rahu", "Reading the fine print of your dasha", "Not peeking at your answer"],
  decide: ["Consulting Shani", "Weighing job vs business", "Asking Shukra about timing", "Untangling Rahu", "Cross-checking with Guru", "Picking your best months"],
  page: [],
};
/** Deliberate minimum on screen for the compute flows (owner, 16 Dec), in ms. */
export const MIN_MS: Record<LoaderKind, number> = { match: 4200, year: 4500, unlock: 3500, daily: 4000, ask: 4500, decide: 5200, report: 0, page: 0 };
/** Time scale of the ease while the work runs (about where it reaches two thirds). */
const EXPECT: Record<LoaderKind, number> = { match: 4200, year: 4500, unlock: 3500, daily: 4000, ask: 4500, decide: 5200, report: 9000, page: 1500 };
const FINISH: Record<LoaderKind, string> = { match: "Both skies, matched", year: "Your 2027 is ready", unlock: "Unlocked", report: "Marksheet ready", daily: "Your day is ready", ask: "Your answer is ready", decide: "Your report is ready", page: "" };
const VERB_MS = 1700;

let doneAt = 0;
const doneSubs = new Set<() => void>();
/** The work behind the current loader succeeded (used where success doesn't change the URL, e.g. an unlock). */
export function loaderDone() { doneAt = Date.now(); doneSubs.forEach((f) => f()); }
/** When the frozen copy of a finished overlay will be gone (it may still be holding for the minimum). */
let holdUntil = 0;
/** ms until no loader covers the page: a reveal underneath (EclipseReveal) waits this long so it is seen. */
export const loaderClearIn = () => Math.max(0, holdUntil - Date.now());
/** Hand-over to an inline loader of the same kind on the next page (it continues the same progress). */
let carry: { kind: LoaderKind; t0: number; at: number } | null = null;
/** Last Back / Forward (popstate): leaving a loader that way is the person walking away, never a success to hold. */
let popAt = 0;
if (typeof window !== "undefined") window.addEventListener("popstate", () => { popAt = Date.now(); });
const noop = () => () => {};
/** true on every client render after hydration, false on the server and while hydrating (no mismatch). */
const useHydrated = () => useSyncExternalStore(noop, () => true, () => false);

type Plan = { t0: number; done?: { at: number; p: number; i: number; end: number } };
/** Progress (0..1) and step index at time t. Before done: eases toward 0.9; after: linear to 1 by `end`. */
function progressAt(kind: LoaderKind, n: number, pl: Plan, t: number): { p: number; i: number } {
  if (pl.done) {
    const d = pl.done, u = d.end <= d.at ? 1 : Math.min(1, Math.max(0, (t - d.at) / (d.end - d.at)));
    return { p: d.p + (1 - d.p) * u, i: Math.min(n - 1, d.i + Math.round((n - 1 - d.i) * u)) };
  }
  const f = 1 - Math.exp(-(t - pl.t0) / (EXPECT[kind] * 0.85));
  return { p: 0.9 * f, i: Math.min(n - 1, Math.floor(f * n)) };
}
/** Mark the work done at `now`: the rest of the steps run until the minimum (and for at least a short beat). */
function finishPlan(kind: LoaderKind, n: number, pl: Plan, now: number): Plan {
  if (pl.done) return pl;
  const { p, i } = progressAt(kind, n, pl, now);
  const steps = n - 1 - i;
  return { ...pl, done: { at: now, p, i, end: Math.max(pl.t0 + MIN_MS[kind], now + (steps > 0 ? Math.min(900, 160 * steps) : 250)) } };
}

/** Writes a progress state into a loader's DOM (the live overlay renders it; the frozen copy is driven by this). */
function paint(node: HTMLElement, kind: LoaderKind, n: number, p: number, i: number, verb?: string) {
  node.style.setProperty("--p", p.toFixed(3));
  // only touch what changed: re-writing the same attribute every tick keeps restarting the step transitions
  const set = (x: Element, a: string, v: string | null) => { if (x.getAttribute(a) !== v) { if (v === null) x.removeAttribute(a); else x.setAttribute(a, v); } };
  node.querySelectorAll<HTMLElement>(".cl-step:not(.cl-step--finish)").forEach((x, k) => set(x, "data-state", k < i ? "done" : k === i ? "now" : "next"));
  const c = node.querySelector(".cl-count"), ct = `Step ${i + 1} of ${n}`;
  if (c && c.textContent !== ct) c.textContent = ct;
  if (verb) { const v = node.querySelector(".cl-verb"); if (v && v.textContent !== `${verb}…`) v.textContent = `${verb}…`; }
  const lit = (sel: string, total: number) => node.querySelectorAll(sel).forEach((x, k) => set(x, "data-on", k < Math.round(p * total) ? "" : null));
  node.querySelectorAll(".cl-pip").forEach((x, k) => set(x, "data-state", k < i ? "done" : k === i ? "now" : "next"));
  if (kind === "match") { lit(".cl-bead", 27); lit(".cl-tick", 8); }
  if (kind === "year") { lit(".cl-month", 12); lit(".cl-mlabel", 12); }
  if (kind === "daily") lit(".cl-chog", 8);
  if (kind === "unlock") lit(".cl-petal", 12);
  if (kind === "report" || kind === "ask" || kind === "decide") lit(".cl-house", 12);
}

/**
 * Locks the page behind `keep` (no taps, no focus, no scroll). Returns the unlock. Scroll is locked with an attribute
 * (counted: the live overlay and its copy can overlap), never by saving and restoring html.style.overflow, which
 * would fight other locks (a pay sheet closing in the same moment) and could leave the page unscrollable.
 */
let locks = 0;
function lockPage(keep: HTMLElement) {
  const els = Array.from(document.body.children).filter((e): e is HTMLElement => e instanceof HTMLElement && !e.contains(keep) && !e.hasAttribute("inert"));
  els.forEach((e) => e.setAttribute("inert", ""));
  locks++;
  document.documentElement.setAttribute("data-cl-lock", "");
  let on = true;
  return () => {
    if (!on) return;
    on = false;
    els.forEach((e) => e.removeAttribute("inert"));
    if (--locks <= 0) { locks = 0; document.documentElement.removeAttribute("data-cl-lock"); }
  };
}

/**
 * Plays the exit of an overlay that React just removed, on a frozen copy. Success: if the minimum has not passed,
 * the copy stays up (and keeps the page locked) running the remaining steps, then the finish beat. Failure: a fade.
 */
function playExit(node: HTMLElement, kind: LoaderKind, success: boolean, pl: Plan) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const n = STEPS[kind].length;
  const now = Date.now();
  const plan = success ? finishPlan(kind, n, pl, now) : pl;
  const hold = success && n > 1 ? plan.done!.end - now : 0;
  if (reduced && hold < 250) return;
  const c = node.cloneNode(true) as HTMLElement;
  c.style.removeProperty("display");
  c.removeAttribute("role"); c.removeAttribute("aria-live"); c.removeAttribute("tabindex"); c.setAttribute("aria-hidden", "true");
  c.querySelectorAll(".cl-stage, .cl-steps, .cl-meta").forEach((x) => ((x as HTMLElement).style.animation = "none"));
  document.body.appendChild(c);
  const finish = () => {
    c.classList.remove("cl--holding");
    c.classList.add("cl--leaving");
    if (!success) { window.setTimeout(() => c.remove(), 320); return; }
    if (reduced) { c.remove(); return; }
    c.classList.add("cl--done");
    paint(c, kind, n, 1, n - 1);
    c.querySelectorAll(".cl-step").forEach((x) => x.setAttribute("data-state", "done"));
    if (FINISH[kind]) {
      const f = document.createElement("p"); f.className = "cl-step cl-step--finish"; f.textContent = FINISH[kind];
      c.querySelector(".cl-steps")?.appendChild(f);
    }
    window.setTimeout(() => c.remove(), 900);
  };
  if (hold < 250) { finish(); return; }
  // still inside the deliberate minimum: keep the page locked and play the remaining steps
  holdUntil = plan.done!.end + 450;
  c.classList.add("cl--holding");
  const unlock = lockPage(c);
  const verbs = VERBS[kind];
  const pop0 = popAt;
  const tick = () => {
    const t = Date.now();
    // Back / Forward while holding: the person is going elsewhere, so unlock and fade now (no stuck, inert page)
    if (popAt !== pop0) { clearInterval(iv); unlock(); holdUntil = 0; success = false; finish(); return; }
    // the next page shows its own loader of this kind (it carries on from here): hand over without a finish beat
    if ([...document.querySelectorAll(`.cl--inline[data-kind="${kind}"]`)].some((e) => e.getClientRects().length)) { clearInterval(iv); unlock(); holdUntil = 0; success = false; finish(); return; }
    const { p, i } = progressAt(kind, n, plan, t);
    paint(c, kind, n, p, i, verbs.length ? verbs[Math.floor((t - plan.t0) / VERB_MS) % verbs.length] : undefined);
    if (t >= plan.done!.end) { clearInterval(iv); unlock(); finish(); }
  };
  const iv = window.setInterval(tick, 120);
  tick();
}

const R2 = (v: number) => Math.round(v * 100) / 100;
const pt = (r: number, deg: number, cx = 100, cy = 100) => [R2(cx + r * Math.cos((deg * Math.PI) / 180)), R2(cy + r * Math.sin((deg * Math.PI) / 180))] as const;
const ring = (n: number, r: number, cx = 100, cy = 100, start = -90) => Array.from({ length: n }, (_, i) => pt(r, start + (i * 360) / n, cx, cy));
/** SVG arc from a0 to a1 (degrees, clockwise, 0 = east). */
const arc = (r: number, a0: number, a1: number, cx = 100, cy = 100) => {
  const [x0, y0] = pt(r, a0, cx, cy), [x1, y1] = pt(r, a1, cx, cy);
  return `M${x0} ${y0}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`;
};
/** Match: 27 nakshatra beads light from where the two Chandras start (beads 12 and 15) toward where they meet (bead 0). */
const BEAD_ORDER = [13, 14, ...Array.from({ length: 13 }, (_, k) => [12 - k, 15 + k]).flat().filter((v) => v <= 26)];
const MONTHS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
const lit = (p: number, n: number) => Math.round(p * n);

/**
 * The progress itself is astrological: each kind's art fills as the work runs (CSS var --p plus lit segments, so the
 * frozen exit copy can be painted the same way). match: two Chandras walk the ring of 27 nakshatras toward each other
 * and the 8 kootas light. year: Shani walks the twelve months of 2027. daily: Surya rises across the eight
 * choghadiya of the day. unlock: the twelve petals of a seal open and the seal splits. report: a kundli draws itself
 * and its twelve houses are numbered in turn. page: a comet runs the 27 nakshatras.
 */
function Art({ kind, p }: { kind: LoaderKind; p: number }) {
  if (kind === "match") {
    const beads = ring(27, 84), on = lit(p, 27), kootas = ring(8, 50, 100, 100, -90 + 22.5), k8 = lit(p, 8);
    return (
      <svg viewBox="0 0 200 200" className="cl-art cl-art--match" aria-hidden>
        <circle cx="100" cy="100" r="84" className="cl-hair" />
        <circle cx="100" cy="100" r="66" className="cl-hair cl-hair--dot" />
        {BEAD_ORDER.map((b, r) => { const [x, y] = beads[b]; return <circle key={b} cx={x} cy={y} r={b === 0 ? 3.6 : 2.4} className="cl-bead" data-on={r < on || undefined} data-new={r === on - 1 || undefined} />; })}
        {kootas.map(([x, y], i) => <path key={i} d={`M${x} ${y - 4.5}L${x + 3} ${y}L${x} ${y + 4.5}L${x - 3} ${y}Z`} className="cl-tick" data-on={i < k8 || undefined} data-new={i === k8 - 1 || undefined} />)}
        <g className="cl-walk cl-walk--a"><circle cx="100" cy="16" r="7.5" className="cl-moon cl-moon--a" /></g>
        <g className="cl-walk cl-walk--b"><circle cx="100" cy="16" r="7.5" className="cl-moon cl-moon--b" /></g>
        <circle cx="100" cy="100" r="22" className="cl-conj" />
        <text x="100" y="106" textAnchor="middle" className="cl-mid" lang="hi">मिलान</text>
      </svg>
    );
  }
  if (kind === "year") {
    const on = lit(p, 12);
    return (
      <svg viewBox="0 0 200 200" className="cl-art cl-art--year" aria-hidden>
        <circle cx="100" cy="100" r="66" className="cl-hair cl-hair--dot" />
        {MONTHS.map((m, i) => {
          const a0 = -90 + i * 30 + 2.5, a1 = a0 + 25, [tx, ty] = pt(95, a0 + 12.5);
          return <g key={i}>
            <path d={arc(80, a0, a1)} className="cl-month" data-on={i < on || undefined} data-new={i === on - 1 || undefined} />
            <text x={tx} y={ty + 3} textAnchor="middle" className="cl-mlabel" data-on={i < on || undefined}>{m}</text>
          </g>;
        })}
        <g className="cl-walk cl-walk--shani">
          <circle cx="100" cy="20" r="6" className="cl-g cl-g--shani" /><ellipse cx="100" cy="20" rx="11" ry="3" className="cl-ringlet" transform="rotate(-18 100 20)" />
        </g>
        <g className="cl-orb cl-orb--guru"><circle cx="100" cy="46" r="3.6" className="cl-g cl-g--guru" /></g>
        <text x="100" y="104" textAnchor="middle" className="cl-yr">2027</text>
        <text x="100" y="122" textAnchor="middle" className="cl-mid cl-mid--s" lang="hi">शनि की चाल</text>
      </svg>
    );
  }
  if (kind === "unlock") {
    const on = lit(p, 12);
    return (
      <svg viewBox="0 0 200 200" className="cl-art cl-art--unlock" aria-hidden>
        <circle cx="100" cy="100" r="86" className="cl-hair cl-hair--dot" />
        {Array.from({ length: 12 }, (_, i) => (
          <g key={i} transform={`rotate(${i * 30} 100 100)`}>
            <path d="M100 18 C110 32 110 44 100 54 C90 44 90 32 100 18Z" className="cl-petal" data-on={i < on || undefined} data-new={i === on - 1 || undefined} />
          </g>
        ))}
        <g className="cl-seal">
          <path d={`${arc(38, 90, 270)}Z`} className="cl-half cl-half--l" />
          <path d={`${arc(38, -90, 90)}Z`} className="cl-half cl-half--r" />
          <path d="M100 76 L124 100 L100 124 L76 100Z M100 76 V124 M76 100 H124" className="cl-sigil" />
        </g>
        <circle cx="100" cy="100" r="16" className="cl-conj" />
      </svg>
    );
  }
  if (kind === "report" || kind === "ask" || kind === "decide") {
    // North Indian kundli: square, both diagonals, inner diamond; houses fill with progress, grahas drop in
    const H = [[100, 52], [58, 30], [30, 58], [52, 100], [30, 142], [58, 170], [100, 148], [142, 170], [170, 142], [148, 100], [170, 58], [142, 30]];
    const G = ["सू", "चं", "मं", "बु", "गु", "शु", "श", "रा", "के"], on = lit(p, 12);
    return (
      <svg viewBox="0 0 200 200" className="cl-art cl-art--report" aria-hidden>
        {H.map(([x, y], i) => <text key={i} x={x} y={y - 12} textAnchor="middle" className="cl-house" data-on={i < on || undefined}>{i + 1}</text>)}
        <path d="M10 10 H190 V190 H10 Z" className="cl-draw" pathLength={100} />
        <path d="M10 10 L190 190 M190 10 L10 190" className="cl-draw cl-draw--2" pathLength={100} />
        <path d="M100 10 L190 100 L100 190 L10 100 Z" className="cl-draw cl-draw--3" pathLength={100} />
        {G.map((g, i) => { const [x, y] = H[(i * 5 + 1) % 12]; return <text key={g} x={x} y={y + 5} textAnchor="middle" className="cl-graha" style={{ animationDelay: `${1.2 + i * 0.32}s` }}>{g}</text>; })}
      </svg>
    );
  }
  if (kind === "daily") {
    // the day's eight choghadiya along Surya's arc, sunrise (left) to sunset (right)
    const on = lit(p, 8);
    return (
      <svg viewBox="0 0 200 200" className="cl-art cl-art--daily" aria-hidden>
        <defs><radialGradient id="cl-sun"><stop offset="0" stopColor="#FFF3D6" /><stop offset=".45" stopColor="#F2C46D" /><stop offset="1" stopColor="#F2C46D" stopOpacity="0" /></radialGradient></defs>
        {ring(12, 92).map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.3" className="cl-rashi" />)}
        {Array.from({ length: 8 }, (_, i) => <path key={i} d={arc(74, 180 + i * 22.5 + 1.6, 180 + (i + 1) * 22.5 - 1.6, 100, 128)} className="cl-chog" data-on={i < on || undefined} data-new={i === on - 1 || undefined} />)}
        <path d={arc(58, 180, 360, 100, 128)} className="cl-hair cl-hair--dot" />
        <line x1="14" y1="128" x2="186" y2="128" className="cl-horizon" />
        {[0, 1, 2].map((k) => <line key={k} x1={60 + k * 8} y1={140 + k * 9} x2={140 - k * 8} y2={140 + k * 9} className="cl-reflect" />)}
        <g className="cl-walk cl-walk--surya"><circle cx="26" cy="128" r="22" fill="url(#cl-sun)" /><circle cx="26" cy="128" r="7.5" className="cl-surya" /></g>
        <text x="100" y="118" textAnchor="middle" className="cl-mid cl-mid--s" lang="hi">चौघड़िया</text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 200 200" className="cl-art cl-art--page" aria-hidden>
      {ring(27, 70).map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2" className="cl-nak" style={{ animationDelay: `${(i * 2.4) / 27}s` }} />)}
      <circle cx="100" cy="100" r="6" className="cl-core" />
    </svg>
  );
}

export function CosmicLoader({ kind, names, label, overlay = true, note }: {
  kind: LoaderKind; names?: [string, string]; label?: string; overlay?: boolean; note?: ReactNode;
}) {
  const steps = label ? [label] : STEPS[kind];
  const n = steps.length;
  const verbs = label ? [] : VERBS[kind];
  const hydrated = useHydrated();
  // the plan lives in a ref (time-based); React state only changes when the step or the verb changes
  const plan = useRef<Plan | null>(null);
  const [st, setSt] = useState({ p: 0, i: 0, v: 0 });
  const boxRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const now = Date.now();
    // an inline loader right after an overlay of the same kind carries on from the overlay's progress
    const c = carry && carry.kind === kind && now - carry.at < 4000 ? carry : null;
    plan.current = { t0: c && !overlay ? c.t0 : now };
    if (n < 2) return;
    const tick = () => {
      const pl = plan.current!;
      const t = Date.now();
      const { p, i } = progressAt(kind, n, pl, t);
      const v = verbs.length ? Math.floor((t - pl.t0) / VERB_MS) % verbs.length : 0;
      boxRef.current?.style.setProperty("--p", p.toFixed(3));
      setSt((x) => (x.i === i && x.v === v && Math.abs(x.p - p) < 0.02 ? x : { p, i, v }));
    };
    const onDone = () => { if (plan.current) plan.current = finishPlan(kind, n, plan.current, Date.now()); tick(); };
    doneSubs.add(onDone);
    tick();
    const iv = window.setInterval(tick, 120);
    return () => { clearInterval(iv); doneSubs.delete(onDone); };
  }, [kind, n, overlay, verbs.length]);
  // lock the page behind a full-screen loader: no taps, no keyboard focus, no scrolling
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const attach = useCallback((el: HTMLDivElement | null) => { if (el) boxRef.current = el; setBox(el); }, []);
  useEffect(() => {
    if (!overlay || !box) return;
    const unlock = lockPage(box);
    box.focus({ preventScroll: true });
    return unlock;
  }, [overlay, box]);
  // exit: once React has really removed the overlay (not a Strict Mode re-run), play the leave on a copy
  useEffect(() => {
    if (!overlay) return;
    const href = location.href, kindAt = kind;
    return () => {
      const node = boxRef.current;
      const pl = plan.current ?? { t0: Date.now() };
      // gone for real: removed from the DOM, or hidden by the router keeping the old page around (<Activity>).
      // Still visible = a Strict Mode re-run, nothing to play.
      if (!node) return;
      // the router may hide a kept page a little after this cleanup: look for a few frames
      let k = 0;
      const look = () => {
        if (node.isConnected && getComputedStyle(node).display !== "none") { if (++k < 12) window.setTimeout(look, 50); return; }
        const ok = popAt < pl.t0 && (doneAt >= pl.t0 - 2000 || location.href !== href);
        if (ok) carry = { kind: kindAt, t0: pl.t0, at: Date.now() };
        playExit(node, kindAt, ok, pl);
      };
      look();
    };
  }, [overlay, kind]);

  const { p, i } = st;
  const body = (
    <div ref={attach} className={`cl ${overlay ? "cl--overlay" : "cl--inline"}`} data-kind={kind} role="status" aria-live="polite" aria-busy="true" tabIndex={-1}
      style={{ ["--p" as string]: (n < 2 ? 0.7 : p).toFixed(3) }}>
      <div className="cl-stars" aria-hidden />
      <div className="cl-stage">
        <i key={i} className="cl-glow" aria-hidden />
        <Art kind={kind} p={n < 2 ? 0.7 : p} />
        <i className="cl-burst" aria-hidden />
      </div>
      {kind === "match" && names && <p className="cl-names" aria-hidden>{short(names[0])} × {short(names[1])}</p>}
      <div className="cl-steps">
        {steps.map((s, k) => <p key={s} className="cl-step" data-state={k < i ? "done" : k === i ? "now" : "next"} aria-hidden={k !== i}>{s}</p>)}
      </div>
      {verbs.length > 0 && <p key={st.v} className="cl-verb" aria-hidden>{verbs[st.v]}…</p>}
      {n > 1 && (
        <div className="cl-meta" aria-hidden>
          <span className="cl-pips">{steps.map((s, k) => <i key={s} className="cl-pip" data-state={k < i ? "done" : k === i ? "now" : "next"} />)}</span>
          <span className="cl-count">Step {i + 1} of {n}</span>
        </div>
      )}
      {note && <p className="cl-note">{note}</p>}
    </div>
  );
  if (!overlay) return body;
  return hydrated ? createPortal(body, document.body) : null;
}

/** Long nicknames would run off the art (QA L4/L10). */
function short(n: string) { return n.length > 12 ? n.slice(0, 11) + "…" : n; }
