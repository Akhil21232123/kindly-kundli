"use client";
/**
 * Film-style one-time unlock for a row product (year_full). Price comes from the server (`price` prop is display
 * only; /api/checkout computes the amount). Razorpay UPI first; MOCK_PAYMENTS shows a simulate button locally.
 */
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Btn, Caption, Panel, Title } from "@/components/film";

declare global { interface Window { Razorpay?: new (o: object) => { open: () => void; on: (e: string, cb: (r: unknown) => void) => void } } }
function loadRazorpay(): Promise<boolean> {
  return new Promise((res) => {
    if (window.Razorpay) return res(true);
    const s = document.createElement("script"); s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => res(true); s.onerror = () => res(false); document.head.appendChild(s);
  });
}

export function YearPay({ product, targetId, price, title, perks, description }: { product: string; targetId: string; price: string; title: string; perks: string[]; description: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [mock, setMock] = useState<string | null>(null);
  useEffect(() => { fetch("/api/event", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "paywall_viewed", props: { product }, scanId: targetId }) }).catch(() => {}); }, [product, targetId]);

  const done = () => { setTimeout(() => router.refresh(), 400); };
  async function start() {
    setErr(null); setBusy(true);
    const r = await fetch("/api/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ product, targetId }) });
    const o = await r.json().catch(() => ({}));
    if (o.alreadyPaid) return done();
    if (!r.ok) { setErr(o.error ?? "Couldn't start payment. You weren't charged."); setBusy(false); return; }
    if (o.mock) { setMock(o.orderId); setBusy(false); return; }
    if (!(await loadRazorpay()) || !window.Razorpay) { setErr("The payment window didn't load. Check your connection and try again."); setBusy(false); return; }
    const rzp = new window.Razorpay({
      key: o.keyId, order_id: o.orderId, amount: o.amount, currency: "INR", name: "AstroApocalypse", description,
      theme: { color: "#04050A" }, ...(o.prefill ? { prefill: o.prefill } : {}),
      config: { display: { preferences: { show_default_blocks: true }, sequence: ["block.upi"], blocks: { upi: { name: "Pay with UPI", instruments: [{ method: "upi" }] } } } },
      handler: async (resp: object) => {
        const v = await fetch("/api/checkout/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(resp) });
        if (v.ok) done(); else { setBusy(false); setErr("Payment received; confirming takes a minute. Refresh soon: it unlocks automatically."); }
      },
      modal: { ondismiss: () => setBusy(false) },
    });
    rzp.on("payment.failed", () => { setErr("Payment didn't go through. No money was taken. Try again or use another UPI app."); setBusy(false); });
    rzp.open();
  }
  async function simulate() {
    setBusy(true);
    const r = await fetch("/api/checkout/mock", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ orderId: mock }) });
    if (r.ok) done(); else { setBusy(false); setErr("Mock payment failed."); }
  }

  return (
    <Panel as="section" className="yp" aria-labelledby="yp-t">
      <Caption tone="bright">One-time unlock</Caption>
      <Title size="m" as="h2"><span id="yp-t">{title}</span></Title>
      <ul className="yp-perks">{perks.map((p) => <li key={p}>{p}</li>)}</ul>
      {mock ? <Btn block glyph="✓" busy={busy} onClick={simulate}>Simulate UPI payment (test mode)</Btn>
        : <Btn block glyph={price} busy={busy} onClick={start}>Unlock with UPI</Btn>}
      {err && <p className="hf-error" role="alert">{err}</p>}
      <Caption>One-time {price}. No subscription. No auto-debit. 24-hour refund if something&apos;s wrong.</Caption>
    </Panel>
  );
}
