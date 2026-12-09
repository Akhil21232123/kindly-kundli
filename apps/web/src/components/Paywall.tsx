"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { track } from "./track";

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
  const price = `₹${Math.round(pricePaise / 100)}`;
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [mockOrder, setMockOrder] = useState<string | null>(null);

  useEffect(() => { track("paywall_viewed", scanId, { product }); loadRazorpay(); }, [scanId, product]);

  async function pay() {
    setErr(""); setBusy(true);
    const r = await fetch("/api/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ product, targetId: scanId }) });
    const o = await r.json().catch(() => ({}));
    if (o.alreadyPaid) return router.refresh();
    if (!r.ok) { setErr("Couldn't start payment. Try again."); setBusy(false); return; }
    if (o.mock) { setMockOrder(o.orderId); setBusy(false); return; }

    if (!(await loadRazorpay()) || !window.Razorpay) { setErr("Payment window didn't load. Check your connection."); setBusy(false); return; }
    const rzp = new window.Razorpay({
      key: o.keyId, order_id: o.orderId, amount: o.amount, currency: "INR",
      name: "AstroApocalypse", description: description ?? (a && b ? `Full kalesh report: ${a} × ${b}` : cta),
      theme: { color: "#e8743b" },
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
      <button className="btn-primary" disabled={busy} onClick={pay}>
        {busy ? "Opening UPI…" : `${cta} · ${price}`}
      </button>
      {mockOrder && (
        <button className="w-full rounded-full border border-dashed border-haldi px-4 py-3 text-sm text-haldi" onClick={simulate}>
          DEV MODE: simulate successful UPI payment
        </button>
      )}
      {err && <p className="text-center text-sm font-semibold text-coral">{err}</p>}
      <p className="text-center text-xs text-cream/55">One-time {price}. No subscription. GPay, PhonePe, Paytm or any UPI app.</p>
      {/* sticky CTA: always one thumb-tap away while they read the free roast */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-ink/90 px-5 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center gap-3">
          <div className="max-w-[9rem] text-xs leading-tight text-cream/70">{stickyNote}</div>
          <button className="btn-primary !w-auto flex-1 !py-3 !text-base" disabled={busy} onClick={pay}>Unlock · {price}</button>
        </div>
      </div>
    </div>
  );
}
