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

export default function Paywall({ scanId, a, b }: { scanId: string; a: string; b: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [mockOrder, setMockOrder] = useState<string | null>(null);

  useEffect(() => { track("paywall_viewed", scanId); loadRazorpay(); }, [scanId]);

  async function pay() {
    setErr(""); setBusy(true);
    const r = await fetch("/api/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ scanId }) });
    const o = await r.json().catch(() => ({}));
    if (o.alreadyPaid) return router.refresh();
    if (!r.ok) { setErr("Couldn't start payment. Try again."); setBusy(false); return; }
    if (o.mock) { setMockOrder(o.orderId); setBusy(false); return; }

    if (!(await loadRazorpay()) || !window.Razorpay) { setErr("Payment window didn't load. Check your connection."); setBusy(false); return; }
    const rzp = new window.Razorpay({
      key: o.keyId, order_id: o.orderId, amount: o.amount, currency: "INR",
      name: "AstroApocalypse", description: `Full kalesh report: ${a} × ${b}`,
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
        {busy ? "Opening UPI…" : "Unlock full report · ₹49"}
      </button>
      {mockOrder && (
        <button className="w-full rounded-full border border-dashed border-haldi px-4 py-3 text-sm text-haldi" onClick={simulate}>
          DEV MODE: simulate successful UPI payment
        </button>
      )}
      {err && <p className="text-center text-sm font-semibold text-coral">{err}</p>}
      <p className="text-center text-xs text-cream/55">One-time ₹49. No subscription. GPay, PhonePe, Paytm or any UPI app.</p>
      {/* sticky CTA: always one thumb-tap away while they read the free roast */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-ink/90 px-5 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center gap-3">
          <div className="text-xs leading-tight text-cream/70">Exact score + full<br />kalesh report</div>
          <button className="btn-primary !w-auto flex-1 !py-3 !text-base" disabled={busy} onClick={pay}>Unlock · ₹49</button>
        </div>
      </div>
    </div>
  );
}
