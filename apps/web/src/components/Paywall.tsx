"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { track } from "./track";
import { SignupGate } from "@/components/cosmic/SignupGate";
import { useSignupGate, useUnlockReturn } from "@/lib/use-signup-gate";

declare global {
  interface Window { Razorpay?: new (o: object) => { open: () => void; on: (e: string, cb: (r: unknown) => void) => void } }
}

function loadRazorpay() {
  return new Promise<boolean>((res) => {
    if (window.Razorpay) return res(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => res(true);
    s.onerror = () => res(false);
    document.body.appendChild(s);
  });
}

type Props = {
  /** product id from lib/products.ts (default compat_scan) */
  product?: string;
  /** row id of the thing being unlocked */
  targetId?: string;
  /** back-compat */
  scanId?: string;
  a?: string; b?: string;
  /** list price in paise, shown on the button */
  pricePaise?: number;
  /** button text before the price, e.g. "Unlock full report" */
  cta?: string;
  /** Razorpay description line */
  description?: string;
  /** small text in the sticky bar */
  stickyNote?: string;
};

export default function Paywall({ product = "compat_scan", targetId, scanId: legacy, a, b, pricePaise = 4900, cta = "Unlock full report", description, stickyNote = "Exact score + full kalesh report" }: Props) {
  const scanId = (targetId ?? legacy)!;
  const [quote, setQuote] = useState<{ payPaise: number; discountPaise: number; reason: string | null } | null>(null);
  useEffect(() => {
    fetch(`/api/price?product=${product}&targetId=${targetId ?? legacy ?? ""}`).then((r) => (r.ok ? r.json() : null)).then((q) => q && q.discountPaise > 0 && setQuote(q)).catch(() => {});
  }, [product, targetId, legacy]);
  const price = `₹${Math.round((quote?.payPaise ?? pricePaise) / 100)}`;
  const listPrice = `₹${Math.round(pricePaise / 100)}`;
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [mockOrder, setMockOrder] = useState<string | null>(null);

  const gate = useSignupGate(); // sign up before paying (owner, 15 Dec)
  useUnlockReturn("[data-legacy-pay]");
  const inlineRef = useRef<HTMLDivElement>(null);
  const [inlineVisible, setInlineVisible] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => { track("paywall_viewed", scanId, { product }); loadRazorpay(); }, [scanId, product]);
  useEffect(() => {
    const el = inlineRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setInlineVisible(e.isIntersecting), { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  async function pay() {
    setErr(""); setBusy(true);
    let r: Response;
    try { r = await fetch("/api/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ product, targetId: scanId }) }); }
    catch { setErr("Couldn't reach us. Check your connection and try again. You weren't charged."); setBusy(false); return; }
    const o = await r.json().catch(() => ({}));
    if (o.alreadyPaid) return router.refresh();
    if (!r.ok) { setErr(o.error ?? "Couldn't start payment. Try again."); setBusy(false); return; }
    if (o.mock) { setMockOrder(o.orderId); setBusy(false); return; }

    if (!(await loadRazorpay()) || !window.Razorpay) { setErr("Payment window didn't load. Check your connection."); setBusy(false); return; }
    const rzp = new window.Razorpay({
      key: o.keyId, order_id: o.orderId, amount: o.amount, currency: "INR",
      name: "AstroApocalypse", description: description ?? (a && b ? `Full kalesh report: ${a} × ${b}` : cta),
      theme: { color: getComputedStyle(document.documentElement).getPropertyValue("--trust-500").trim() },
      config: { display: { preferences: { show_default_blocks: true }, sequence: ["block.upi"], blocks: { upi: { name: "Pay with UPI", instruments: [{ method: "upi" }] } } } },
      handler: async (resp: object) => {
        const v = await fetch("/api/checkout/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(resp) });
        if (v.ok) router.refresh(); else setErr("Payment received but verification failed. Refresh in a minute; it'll unlock automatically.");
      },
      modal: { ondismiss: () => setBusy(false) },
    });
    rzp.on("payment.failed", () => { track("payment_failed", scanId); setErr("Payment failed. No money was taken. Try again or use another UPI app."); setBusy(false); });
    rzp.open();
  }

  async function simulate() {
    await fetch("/api/checkout/mock", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ orderId: mockOrder }) });
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <div ref={inlineRef} data-legacy-pay>
        <button className="btn-primary btn-pay min-h-14" disabled={busy} onClick={() => void gate.run(pay)} aria-label={`${cta}, ${price} one-time, pay with UPI`}>
          {busy ? "Opening UPI…" : <>{cta} <span className="rounded-full bg-ink/15 px-2.5 py-0.5 text-base">{price}</span></>}
        </button>
      </div>
      {mockOrder && (
        <button className="tap w-full rounded-full border border-dashed border-border-control px-4 py-3 text-sm text-secondary" onClick={simulate}>
          DEV MODE: simulate successful UPI payment
        </button>
      )}
      {err && <p role="alert" className="text-center text-sm font-semibold text-error-400">{err}</p>}
      <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px] text-muted" aria-label="Payment options">
        {["GPay", "PhonePe", "Paytm", "BHIM", "any UPI"].map((u) => <span key={u} className="rounded-md border border-bone/15 px-2 py-0.5">{u}</span>)}
      </div>
      {quote && <p className="text-center text-sm font-semibold text-trust-300"><s className="text-muted">{listPrice}</s> {price} · {quote.reason ?? "discount applied"}</p>}
      <p className="text-center text-xs text-muted">One-time {price}. No subscription, no auto-renew.</p>
      <SignupGate gate={gate} />
      {/* sticky CTA: portalled to <body> so a parent with backdrop-filter/transform can't trap position:fixed */}
      {mounted && createPortal(
        /* one thumb-tap away while they read the free part; hides while the main button is on screen */
      <div aria-hidden={inlineVisible} className={`fixed inset-x-0 bottom-0 z-30 border-t border-bone/10 bg-ink/90 px-4 pt-3 backdrop-blur transition-transform duration-300 ${inlineVisible ? "translate-y-full" : "translate-y-0"}`}
        style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
        <div className="mx-auto flex max-w-md items-center gap-3">
          <div className="max-w-[9.5rem] text-xs leading-tight text-secondary">{stickyNote}</div>
          <button tabIndex={inlineVisible ? -1 : 0} className="btn-primary btn-pay !w-auto min-h-12 flex-1 !py-3 !text-base" disabled={busy} onClick={() => void gate.run(pay)}>Unlock · {price}</button>
        </div>
      </div>
      , document.body)}
    </div>
  );
}
