"use client";
/**
 * Checkout state for a check (match / bundle / split in two / 3-match pack). Server decides every amount.
 *   idle → creating → open (Razorpay or the dev sheet) → verifying → done
 *                              ↘ pending (back from a UPI app, poll 3s) → pending_long (after 120s, poll 5s, "I paid,
 *                                still locked" → reconcile) ; failed ; error ; half (one split part paid, still locked)
 * UPI return hardening: the order id goes into the URL (?order=) and sessionStorage BEFORE the sheet opens, so a tab
 * that the OS killed or reloaded resumes by polling that order. Unlock is server truth (status/state endpoints).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import { checkoutContext } from "./LockedSeal";
import { celebrate } from "@/components/celebrate/Celebrate";
import type { TierId } from "@/lib/pricing";
import { displayConfig, loadRazorpay, type RzpInstance, type RzpResponse } from "@/components/check/razorpay";

export type PayKind = { tier: "match" | "bundle"; split?: boolean } | { pack: true };
export type PayPhase = "idle" | "creating" | "open" | "verifying" | "pending" | "pending_long" | "half" | "failed" | "error" | "done";
/** `opened`: how many matches have been opened site-wide (real DB count), or null until that number means something. */
export type PayState = { unlocked: TierId | null; split: { paid: number[]; next: 1 | 2 | null; nextPaise: number | null }; credits: number; opened?: number | null };
type Order = { orderId: string; amount: number; keyId: string; mock: boolean; split?: 1 | 2 | null; prefill?: Record<string, string> };
type Pending = { checkId: string; orderId: string; at: number; pack?: boolean };

const KEY = "aa_pay2";
const savePending = (p: Pending) => { try { sessionStorage.setItem(KEY, JSON.stringify(p)); } catch { /* private mode */ } };
const readPending = (checkId: string): Pending | null => {
  try {
    const p = JSON.parse(sessionStorage.getItem(KEY) || "null") as Pending | null;
    return p && p.checkId === checkId && Date.now() - p.at < 30 * 60_000 ? p : null;
  } catch { return null; }
};
const clearPending = () => { try { sessionStorage.removeItem(KEY); } catch { /* ignore */ } };

/** Keep ?order=<id> in the address bar while a payment is in flight (survives a reload after the UPI app). */
function setOrderInUrl(orderId: string | null) {
  try {
    const u = new URL(location.href);
    if (orderId) u.searchParams.set("order", orderId); else u.searchParams.delete("order");
    history.replaceState(history.state, "", u.pathname + (u.search ? u.search : "") + u.hash);
  } catch { /* ignore */ }
}

export const COPY = {
  orderError: "Couldn't start payment. You weren't charged.",
  blocked: "Your browser blocked the payment window. Allow checkout.razorpay.com or try another browser.",
  failed: "Payment didn't go through. You weren't charged.",
  pending: "Waiting for your UPI app…",
  pendingLong: "Still confirming with your bank. You won't be charged twice. It opens here as soon as it lands.",
  cancelled: "Payment closed. Nothing was charged.",
};

export function usePay({ checkId, desktop, onUnlocked, onCredits }: {
  checkId: string; desktop: boolean;
  onUnlocked: (tier: TierId, fresh: boolean) => void;
  onCredits?: (n: number) => void;
}) {
  const [phase, setPhaseRaw] = useState<PayPhase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<PayState | null>(null);
  const [dev, setDev] = useState<Order | null>(null);
  const phaseRef = useRef<PayPhase>("idle");
  const verifyAt = useRef(0);
  const setPhase = useCallback((p: PayPhase) => {
    if (p === "verifying" && phaseRef.current !== "verifying") verifyAt.current = Date.now();
    phaseRef.current = p; setPhaseRaw(p);
  }, []);
  const order = useRef<Order | null>(null);
  const isPack = useRef(false);
  const poll = useRef(0);
  const since = useRef(0);
  const hidden = useRef(false);
  const lock = useRef(false);
  const cb = useRef({ onUnlocked, onCredits });
  useEffect(() => { cb.current = { onUnlocked, onCredits }; });

  const stopPoll = () => { if (poll.current) { clearTimeout(poll.current); poll.current = 0; } };

  const refresh = useCallback(async () => {
    try {
      const r = await fetch(`/api/checkout/state?checkId=${encodeURIComponent(checkId)}`, { cache: "no-store" });
      if (!r.ok) return null;
      const j = (await r.json()) as PayState;
      setState(j);
      return j;
    } catch { return null; }
  }, [checkId]);

  const finish = useCallback((tier: TierId) => {
    stopPoll(); clearPending(); setOrderInUrl(null); setDev(null);
    setPhase("done");
    celebrate("match");
    cb.current.onUnlocked(tier, true);
  }, [setPhase]);

  /** Ask the server about one order. Returns true when the flow is settled. */
  const check = useCallback(async (orderId: string): Promise<boolean> => {
    try {
      const r = await fetch(`/api/checkout/status?orderId=${encodeURIComponent(orderId)}`, { cache: "no-store" });
      if (!r.ok) return false;
      const j = (await r.json()) as { status: string; unlocked: TierId | null; split: number | null };
      if (j.status === "paid") {
        stopPoll(); clearPending(); setOrderInUrl(null); setDev(null);
        if (isPack.current || orderId.includes("match_pack3")) {
          isPack.current = false;
          const s = await refresh();
          setPhase("idle");
          cb.current.onCredits?.(s?.credits ?? 0);
          return true;
        }
        if (j.unlocked) { finish(j.unlocked); return true; }
        await refresh();
        setPhase("half"); // one split part paid; the other half is still open
        return true;
      }
      if (j.status === "failed" && phaseRef.current !== "open") {
        stopPoll(); clearPending(); setOrderInUrl(null);
        setError(COPY.failed); setPhase("failed");
        return true;
      }
    } catch { /* offline: keep polling */ }
    return false;
  }, [finish, refresh, setPhase]);

  const schedule = useCallback(() => {
    stopPoll();
    const o = order.current;
    const p = phaseRef.current;
    if (!o || !["open", "pending", "pending_long", "verifying"].includes(p)) return;
    if (p === "pending_long" && Date.now() - since.current > 12 * 60_000) return;
    poll.current = window.setTimeout(async () => {
      if (await check(o.orderId)) return;
      // The full-screen "confirming" loader locks the page; never hold it more than ~15 s. After that the payment
      // drops to the calm "pending" card (still polling, with "I paid, still locked") so people aren't trapped (QA L5).
      if (phaseRef.current === "verifying" && Date.now() - verifyAt.current >= 15_000) { since.current = verifyAt.current; setPhase("pending"); }
      if (phaseRef.current === "pending" && Date.now() - since.current >= 120_000) setPhase("pending_long");
      schedule();
    }, phaseRef.current === "pending_long" ? 5000 : 3000);
  }, [check, setPhase]);

  const enterPending = useCallback((at = Date.now()) => {
    since.current = at;
    setPhase(Date.now() - at >= 120_000 ? "pending_long" : "pending");
    schedule();
  }, [schedule, setPhase]);

  /* resume: ?order= in the URL (UPI app return, reload) or a pending order in this tab */
  useEffect(() => {
    void refresh();
    let id: string | null = null;
    try { id = new URLSearchParams(location.search).get("order"); } catch { /* ignore */ }
    const p = readPending(checkId);
    const orderId = id && /^order_[A-Za-z0-9_]{6,64}$/.test(id) ? id : p?.orderId;
    if (!orderId) return;
    order.current = { orderId, amount: 0, keyId: "", mock: orderId.startsWith("order_mock_") };
    isPack.current = !!p?.pack || orderId.includes("match_pack3");
    void check(orderId).then((settled) => { if (!settled) enterPending(p?.at ?? Date.now()); });
    return stopPoll;
  }, [checkId, check, enterPending, refresh]);

  /* back from the UPI app: show "waiting" at once and poll */
  useEffect(() => {
    const vis = () => {
      if (document.visibilityState === "hidden") { if (phaseRef.current === "open") hidden.current = true; return; }
      if (phaseRef.current === "open" && hidden.current && order.current && !order.current.mock) enterPending();
    };
    document.addEventListener("visibilitychange", vis);
    return () => { document.removeEventListener("visibilitychange", vis); stopPoll(); };
  }, [enterPending]);

  const verify = useCallback(async (resp: RzpResponse) => {
    setPhase("verifying");
    try {
      const r = await fetch("/api/checkout/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(resp) });
      if (r.ok) { if (await check(resp.razorpay_order_id)) return; }
      // Razorpay only calls this handler after the money moved. A bad signature (400) is a real failure; anything
      // else (our server hiccuping, rate limit) must NOT say "not charged": show "confirming" and keep polling (QA L2).
      else if (r.status === 400) { setError(COPY.failed); setPhase("failed"); track("payment_fail", { reason_code: "verify_failed" }, checkId); return; }
      else { track("payment_verify_retry", { status: r.status }, checkId); enterPending(); return; }
    } catch { /* network blip: the webhook still lands */ }
    schedule();
  }, [check, checkId, enterPending, schedule, setPhase]);

  const pay = useCallback(async (kind: PayKind) => {
    if (lock.current || ["creating", "open", "verifying"].includes(phaseRef.current)) return;
    if (!navigator.onLine) { setError("You're offline. Payment opens as soon as you're back online."); setPhase("error"); return; }
    lock.current = true;
    stopPoll(); setError(null); hidden.current = false;
    setPhase("creating");
    const pack = "pack" in kind;
    isPack.current = pack;
    const ctx = checkoutContext();
    const origin = ctx?.sku === "match_detail" ? { origin: ctx.originSection } : {};
    const body = pack ? { product: "match_pack3", targetId: checkId } : { checkId, tier: kind.tier, ...(kind.split ? { split: true } : {}), ...origin };
    let o: Order;
    try {
      const r = await fetch("/api/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(10_000) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.alreadyPaid) { lock.current = false; finish((j.unlocked as TierId) ?? "match"); return; }
      if (r.status === 409) { lock.current = false; await refresh(); setError(j.error ?? COPY.orderError); setPhase("half"); return; }
      if (!r.ok || !j.orderId) throw new Error(r.status === 503 && j.error ? j.error : COPY.orderError);
      o = j as Order;
    } catch (e) {
      lock.current = false;
      // a network failure rejects with the browser's own text ("Failed to fetch"): never show that
      const m = (e as Error)?.name === "TimeoutError" ? COPY.orderError
        : e instanceof TypeError ? "Couldn't reach us. Check your connection and try again. You weren't charged."
        : (e as Error)?.message || COPY.orderError;
      setError(m); setPhase("error");
      return;
    }
    order.current = o;
    savePending({ checkId, orderId: o.orderId, at: Date.now(), pack });
    setOrderInUrl(o.orderId);
    track("checkout_open", { tier: pack ? null : kind.tier, product: pack ? "match_pack3" : undefined, split: !pack && !!kind.split, amount: o.amount }, checkId);
    lock.current = false;
    if (o.mock) { setPhase("open"); setDev(o); return; }

    const R = await loadRazorpay(5000);
    if (!R) { clearPending(); setOrderInUrl(null); setError(COPY.blocked); setPhase("error"); return; }
    let failed = false;
    const inst: RzpInstance = new R({
      key: o.keyId, order_id: o.orderId, amount: o.amount, currency: "INR", name: "AstroApocalypse",
      description: pack ? "3-match pack" : kind.tier === "bundle" ? "Full match + both years ahead" : o.split ? `Full match, part ${o.split} of 2` : "Full match",
      theme: { color: getComputedStyle(document.documentElement).getPropertyValue("--bone-50").trim() || undefined },
      ...(o.prefill ? { prefill: o.prefill } : {}),
      config: displayConfig(desktop),
      handler: (resp: RzpResponse) => { void verify(resp); },
      modal: {
        confirm_close: false,
        ondismiss: () => {
          const p = phaseRef.current;
          if (p === "verifying" || p === "done" || p === "pending" || p === "pending_long") return;
          stopPoll(); clearPending(); setOrderInUrl(null);
          if (failed) { setError(COPY.failed); setPhase("failed"); }
          else { setError(null); setPhase("idle"); track("payment_cancel", {}, checkId); }
        },
      },
    });
    inst.on("payment.failed", (r) => { failed = true; track("payment_fail", { reason_code: (r.error?.reason ?? r.error?.code ?? "failed").slice(0, 40) }, checkId); });
    setPhase("open");
    inst.open();
    if (desktop) schedule(); // QR on desktop: the phone pays, this tab polls
  }, [checkId, desktop, finish, refresh, schedule, setPhase, verify]);

  /** Dev sheet (MOCK_PAYMENTS only). */
  const devAct = useCallback(async (a: "success" | "fail" | "cancel" | "pending") => {
    const o = order.current;
    setDev(null);
    if (!o) return;
    if (a === "success") {
      setPhase("verifying");
      await fetch("/api/checkout/mock", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ orderId: o.orderId }) });
      if (!(await check(o.orderId))) schedule();
    } else if (a === "fail") { clearPending(); setOrderInUrl(null); setError(COPY.failed); setPhase("failed"); }
    else if (a === "cancel") { clearPending(); setOrderInUrl(null); setPhase("idle"); }
    else enterPending();
  }, [check, enterPending, schedule, setPhase]);

  /** "I paid, still locked": server asks Razorpay about this check's open orders, then we re-check ours. */
  const reconcile = useCallback(async () => {
    track("reconcile_tap", {}, checkId);
    try {
      const r = await fetch("/api/checkout/reconcile", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ checkId }) });
      const j = await r.json().catch(() => ({}));
      if (j.unlocked) { finish(j.unlocked); return "unlocked" as const; }
      if (order.current && (await check(order.current.orderId))) return "settled" as const;
      if (r.status === 429) return "wait" as const;
    } catch { /* offline */ }
    return "still" as const;
  }, [check, checkId, finish]);

  const redeem = useCallback(async () => {
    setPhase("creating");
    try {
      const r = await fetch("/api/checkout/redeem", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ checkId }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.unlocked) { await refresh(); finish(j.unlocked); return; }
      setError(j.error ?? COPY.orderError);
    } catch { setError(COPY.orderError); }
    setPhase("error");
  }, [checkId, finish, refresh, setPhase]);

  const reset = useCallback(() => { stopPoll(); setError(null); setPhase("idle"); }, [setPhase]);

  return { phase, error, state, dev, pay, devAct, reconcile, redeem, refresh, reset };
}
export type Pay = ReturnType<typeof usePay>;
