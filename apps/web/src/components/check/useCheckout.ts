"use client";
/**
 * Checkout state machine (PRD 01 §5.1–5.3, §6.3–6.4; PRD 02 §5.3–5.4, §6.3).
 * PAYWALL → ORDER_CREATING (≤ 8s) → RZP_OPEN → VERIFYING → PAID → REPORT, with ORDER_ERROR, CANCELLED (toast,
 * tier kept → PAYWALL), FAILED, UPI_PENDING (shown within 100ms of returning from a UPI app; poll 3s) and
 * PENDING_LONG (after 120s; poll 5s for 10 min). One order per (check, tier) server-side; a ref lock makes rapid
 * double taps create one request. checkId + tier + orderId are persisted to sessionStorage before the sheet opens
 * so a killed tab resumes at UPI_PENDING. In MOCK_PAYMENTS mode a dev sheet replaces Razorpay.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { registerOverlay, toast } from "@/components/ds";
import { track } from "@/lib/analytics";
import { TIERS, type TierId } from "@/lib/pricing";
import { clearPending, markLocalUnlocked, readPending, savePending } from "./lib";
import { displayConfig, loadRazorpay, trustColor, type RzpInstance, type RzpResponse } from "./razorpay";

export type PayState =
  | "PAYWALL" | "ORDER_CREATING" | "ORDER_ERROR" | "RZP_OPEN" | "UPI_PENDING" | "PENDING_LONG"
  | "VERIFYING" | "CANCELLED" | "FAILED" | "PAID" | "REPORT";

export const ORDER_ERROR_COPY = "Couldn't start payment. You weren't charged.";
export const BLOCKED_COPY = "Your browser blocked the payment window. Allow checkout.razorpay.com or try another browser.";
export const FAILED_COPY = "Payment didn't go through. You weren't charged.";
export const PENDING_COPY = "Waiting for your UPI app…";
export const PENDING_LONG_COPY = "Still confirming with your bank. You won't be charged twice. We'll unlock it here as soon as it lands.";
export const CANCEL_TOAST = "No worries — your result is saved.";

type Order = { orderId: string; amount: number; keyId: string; mock: boolean; prefill?: { email?: string; contact?: string } };

export function useCheckout({ checkId, unlocked, desktop, names, onPaid }: {
  checkId: string;
  unlocked: TierId | null;
  desktop: boolean;
  names: string;
  onPaid: (tier: TierId, already: boolean) => void;
}) {
  const [state, setStateRaw] = useState<PayState>(unlocked ? "REPORT" : "PAYWALL");
  const [tier, setTierRaw] = useState<TierId>("match");
  const [error, setError] = useState<string | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [devOpen, setDevOpen] = useState(false);
  const [offline, setOffline] = useState(false);
  const [isMock, setIsMock] = useState(false);

  const stateRef = useRef(state);
  const setState = useCallback((s: PayState) => { stateRef.current = s; setStateRaw(s); }, []);
  const tierRef = useRef(tier);
  const lock = useRef(false);
  const order = useRef<Order | null>(null);
  const rzp = useRef<RzpInstance | null>(null);
  const release = useRef<(() => void) | null>(null);
  const failed = useRef(false);
  const wentHidden = useRef(false);
  const pendingSince = useRef(0);
  const poll = useRef(0);
  const onPaidRef = useRef(onPaid);
  useEffect(() => { onPaidRef.current = onPaid; });

  const setTier = useCallback((t: TierId, silent = false) => {
    if (tierRef.current === t) return;
    tierRef.current = t; setTierRaw(t);
    if (!silent) track("tier_select", { tier: t }, checkId);
  }, [checkId]);

  const stopPoll = () => { if (poll.current) { clearTimeout(poll.current); poll.current = 0; } };
  const closeOverlay = () => { release.current?.(); release.current = null; };

  const paid = useCallback((t: TierId, already = false) => {
    stopPoll();
    clearPending();
    closeOverlay();
    setDevOpen(false);
    try { rzp.current?.close(); } catch { /* already closed */ }
    rzp.current = null;
    markLocalUnlocked(checkId, t);
    setState("PAID");
    onPaidRef.current(t, already);
  }, [checkId, setState]);

  /* ----- status polling (QR on desktop, UPI_PENDING, PENDING_LONG) ----- */
  const schedulePoll = useCallback(() => {
    stopPoll();
    const s = stateRef.current;
    if (!order.current || !["RZP_OPEN", "UPI_PENDING", "PENDING_LONG", "VERIFYING"].includes(s)) return;
    const long = s === "PENDING_LONG";
    if (long && Date.now() - pendingSince.current > 120_000 + 10 * 60_000) return; // stop after 10 min of PENDING_LONG
    poll.current = window.setTimeout(async () => {
      try {
        const r = await fetch(`/api/checkout/status?orderId=${encodeURIComponent(order.current!.orderId)}`, { cache: "no-store" });
        if (r.ok) {
          const j = (await r.json()) as { status: string; tier?: TierId };
          if (j.status === "paid") { paid((j.tier as TierId) ?? tierRef.current); return; }
          if (j.status === "failed" && stateRef.current !== "RZP_OPEN") { closeOverlay(); setError(FAILED_COPY); setState("FAILED"); return; }
        }
      } catch { /* offline: keep polling */ }
      const cur = stateRef.current;
      if (cur === "UPI_PENDING" && Date.now() - pendingSince.current >= 120_000) setState("PENDING_LONG");
      schedulePoll();
    }, long ? 5000 : 3000);
  }, [paid, setState]);

  const enterPending = useCallback((since = Date.now()) => {
    pendingSince.current = since;
    setState(Date.now() - since >= 120_000 ? "PENDING_LONG" : "UPI_PENDING");
    schedulePoll();
  }, [schedulePoll, setState]);

  /* ----- resume a killed tab (server lookup by order) ----- */
  useEffect(() => {
    if (unlocked) return;
    const p = readPending(checkId);
    if (!p) return;
    order.current = { orderId: p.orderId, amount: TIERS[p.tier].paise, keyId: "", mock: p.orderId.startsWith("order_mock_") };
    setIsMock(order.current.mock);
    tierRef.current = p.tier; setTierRaw(p.tier);
    enterPending(p.at);
    return stopPoll;
  }, [checkId, unlocked, enterPending]);

  /* ----- UPI intent return: show UPI_PENDING within 100ms (PRD 01 §5.3) ----- */
  useEffect(() => {
    const vis = () => {
      if (document.visibilityState === "hidden") { if (stateRef.current === "RZP_OPEN") wentHidden.current = true; return; }
      if (stateRef.current === "RZP_OPEN" && wentHidden.current) enterPending();
    };
    const on = () => setOffline(false), off = () => setOffline(true);
    setOffline(!navigator.onLine);
    document.addEventListener("visibilitychange", vis);
    window.addEventListener("online", on); window.addEventListener("offline", off);
    return () => { document.removeEventListener("visibilitychange", vis); window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, [enterPending]);

  useEffect(() => () => { stopPoll(); closeOverlay(); }, []);

  const cancelled = useCallback(() => {
    clearPending();
    track("payment_cancel", { tier: tierRef.current }, checkId);
    toast(CANCEL_TOAST, { tone: "trust", icon: "shield" });
    setState("PAYWALL");
  }, [checkId, setState]);

  const failNow = useCallback((reason: string) => {
    clearPending();
    track("payment_fail", { tier: tierRef.current, reason_code: reason.slice(0, 40) }, checkId);
    setError(FAILED_COPY);
    setState("FAILED");
  }, [checkId, setState]);

  const verify = useCallback(async (resp: RzpResponse) => {
    closeOverlay();
    setState("VERIFYING");
    const ctrl = new AbortController();
    const t = window.setTimeout(() => ctrl.abort(), 8000);
    try {
      const r = await fetch("/api/checkout/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(resp), signal: ctrl.signal });
      if (r.ok) { paid(tierRef.current); return; }
      failNow("verify_failed");
    } catch {
      schedulePoll(); // network blip: the webhook may still land
    } finally { clearTimeout(t); }
  }, [failNow, paid, schedulePoll, setState]);

  /* ----- Pay ----- */
  const pay = useCallback(async () => {
    const s = stateRef.current;
    if (lock.current || ["ORDER_CREATING", "RZP_OPEN", "VERIFYING", "PAID"].includes(s)) return;
    if (!navigator.onLine) { setError("You're offline. Payment opens as soon as you're back online."); setState("ORDER_ERROR"); return; }
    lock.current = true;
    stopPoll();
    setError(null); setBlocked(false); failed.current = false; wentHidden.current = false;
    setState("ORDER_CREATING");
    const t = tierRef.current;
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 8000);
    let o: Order;
    try {
      const r = await fetch("/api/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ checkId, tier: t }), signal: ctrl.signal });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.alreadyPaid) { lock.current = false; paid((j.unlocked as TierId) ?? t, true); return; }
      if (!r.ok || !j.orderId) throw new Error(r.status === 503 && j.error ? j.error : ORDER_ERROR_COPY);
      o = j as Order;
    } catch (e) {
      lock.current = false;
      const msg = (e as Error)?.name === "AbortError" ? ORDER_ERROR_COPY : (e as Error).message || ORDER_ERROR_COPY;
      setError(msg); setState("ORDER_ERROR");
      return;
    } finally { clearTimeout(timer); }
    order.current = o;
    setIsMock(o.mock);
    savePending({ checkId, tier: t, orderId: o.orderId, at: Date.now() });

    if (o.mock) {
      lock.current = false;
      setState("RZP_OPEN");
      setDevOpen(true);
      track("checkout_open", { tier: t, amount: o.amount }, checkId);
      return;
    }
    const R = await loadRazorpay(5000);
    if (!R) { lock.current = false; clearPending(); setBlocked(true); setError(BLOCKED_COPY); setState("ORDER_ERROR"); return; }
    const inst = new R({
      key: o.keyId, order_id: o.orderId, amount: o.amount, currency: "INR",
      name: "AstroApocalypse", description: `${TIERS[t].name} · ${names}`,
      theme: { color: trustColor() },
      ...(o.prefill ? { prefill: o.prefill } : {}),
      config: displayConfig(desktop),
      handler: (resp: RzpResponse) => { void verify(resp); },
      modal: {
        confirm_close: false,
        ondismiss: () => {
          closeOverlay();
          rzp.current = null;
          const cur = stateRef.current;
          if (cur === "VERIFYING" || cur === "PAID" || cur === "REPORT") return;
          if (cur === "UPI_PENDING" || cur === "PENDING_LONG") return; // the payment may still land: keep polling
          stopPoll();
          if (failed.current) { clearPending(); setError(FAILED_COPY); setState("FAILED"); }
          else cancelled();
        },
      },
    });
    inst.on("payment.failed", (r) => {
      failed.current = true;
      track("payment_fail", { tier: t, reason_code: (r.error?.reason ?? r.error?.code ?? "failed").slice(0, 40) }, checkId);
    });
    rzp.current = inst;
    release.current = registerOverlay();
    lock.current = false;
    setState("RZP_OPEN");
    inst.open();
    track("checkout_open", { tier: t, amount: o.amount }, checkId);
    if (desktop) { track("qr_shown", { tier: t }, checkId); schedulePoll(); }
  }, [cancelled, checkId, desktop, names, paid, schedulePoll, setState, verify]);

  /* ----- dev sheet (MOCK_PAYMENTS) ----- */
  const devConfirm = useCallback(async () => {
    if (!order.current) return;
    await fetch("/api/checkout/mock", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ orderId: order.current.orderId }) });
  }, []);
  const dev = {
    success: async () => {
      setDevOpen(false);
      setState("VERIFYING");
      await devConfirm();
      paid(tierRef.current);
    },
    failure: () => { setDevOpen(false); failNow("dev_failure"); },
    cancel: () => { setDevOpen(false); stopPoll(); cancelled(); },
    pending: () => { setDevOpen(false); enterPending(); },
    pendingLong: () => { setDevOpen(false); enterPending(Date.now() - 121_000); },
  };
  /** The dev sheet was dismissed by scrim/Esc = the Razorpay sheet being dismissed. */
  const devDismiss = () => { if (stateRef.current === "RZP_OPEN") dev.cancel(); else setDevOpen(false); };

  const backToPaywall = () => { stopPoll(); clearPending(); setError(null); setState("PAYWALL"); };
  const toReport = () => setState("REPORT");

  return {
    state, tier, setTier, pay, error, blocked, offline, isMock,
    devOpen, dev, devDismiss, devConfirm, backToPaywall, toReport, paid,
  };
}
export type Checkout = ReturnType<typeof useCheckout>;
