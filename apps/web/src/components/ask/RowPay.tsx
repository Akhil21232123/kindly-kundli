"use client";
/**
 * One-time unlock for "Ask one question" and "Big Decisions" (row products, like the 2027 unlock). The amount is
 * decided by /api/checkout from lib/products.ts; `price` is display text from the server page. Sign up first
 * (useSignupGate; the server enforces it too), then Razorpay UPI; HMAC verify, webhook backup, idempotent markPaid.
 * MOCK_PAYMENTS shows a simulate button locally. Honest persuasion only: what is inside, nothing fake.
 */
import { CosmicLoader, loaderDone } from "@/components/loader/CosmicLoader";
import { PayTrust } from "@/components/pay/PayParts";
import "@/components/pay/pay.css";
import { postJSON } from "@/lib/net";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Btn, Caption, Panel, Title } from "@/components/film";
import { SignupGate } from "@/components/cosmic/SignupGate";
import { useSignupGate, useUnlockReturn } from "@/lib/use-signup-gate";
import { celebrate } from "@/components/celebrate/Celebrate";

type Rzp = new (o: object) => { open: () => void; on: (e: string, cb: (r: unknown) => void) => void };
function loadRazorpay(): Promise<Rzp | null> {
  return new Promise((res) => {
    const w = window as unknown as { Razorpay?: Rzp };
    if (w.Razorpay) return res(w.Razorpay);
    const s = document.createElement("script"); s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => res(w.Razorpay ?? null); s.onerror = () => res(null); document.head.appendChild(s);
  });
}

export function RowPay({ product, targetId, price, title, perks, description, cta, unlockNote }: {
  product: "ask_question" | "decide_report"; targetId: string; price: string; title: string; perks: string[]; description: string; cta: string; unlockNote: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [mock, setMock] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);
  const gate = useSignupGate();
  useUnlockReturn(".rp");
  useEffect(() => { fetch("/api/event", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "paywall_viewed", props: { product }, scanId: targetId }) }).catch(() => {}); }, [product, targetId]);

  const done = () => { loaderDone(); setUnlocking(true); celebrate(product === "decide_report" ? "decide" : "ask"); setTimeout(() => router.refresh(), 400); };
  async function start() {
    setErr(null); setBusy(true);
    const r = await postJSON<{ alreadyPaid?: boolean; mock?: boolean; orderId: string; keyId: string; amount: number; prefill?: object }>("/api/checkout", { product, targetId }, "Couldn't start payment. You weren't charged.");
    if (r.ok && r.data.alreadyPaid) return done();
    if (!r.ok) { setErr(`${r.error}${r.status === 0 ? " You weren't charged." : ""}`); setBusy(false); return; }
    const o = r.data;
    if (o.mock) { setMock(o.orderId); setBusy(false); return; }
    const R = await loadRazorpay();
    if (!R) { setErr("The payment window didn't load. Check your connection and try again."); setBusy(false); return; }
    const rzp = new R({
      key: o.keyId, order_id: o.orderId, amount: o.amount, currency: "INR", name: "AstroApocalypse", description,
      theme: { color: "#04050A" }, ...(o.prefill ? { prefill: o.prefill } : {}),
      config: { display: { preferences: { show_default_blocks: true }, sequence: ["block.upi"], blocks: { upi: { name: "Pay with UPI", instruments: [{ method: "upi" }] } } } },
      handler: async (resp: object) => {
        setUnlocking(true);
        const v = await postJSON("/api/checkout/verify", resp);
        if (v.ok) done(); else { setUnlocking(false); setBusy(false); setErr("Payment received; confirming takes a minute. Refresh soon: it opens automatically."); }
      },
      modal: { ondismiss: () => setBusy(false) },
    });
    rzp.on("payment.failed", () => { setErr("Payment didn't go through. No money was taken. Try again or use another UPI app."); setBusy(false); });
    rzp.open();
  }
  async function simulate() {
    setBusy(true);
    const r = await postJSON("/api/checkout/mock", { orderId: mock });
    if (r.ok) done(); else { setBusy(false); setErr(r.error); }
  }

  return (
    <Panel as="section" className="rp" aria-labelledby="rp-t">
      {unlocking && <CosmicLoader kind="unlock" note={unlockNote} />}
      <Caption tone="bright">One-time unlock</Caption>
      <Title size="m" as="h2"><span id="rp-t">{title}</span></Title>
      <ul className="rp-perks">{perks.map((p) => <li key={p}>{p}</li>)}</ul>
      {mock ? <Btn block glyph="✓" busy={busy} onClick={simulate}>Simulate UPI payment (test mode)</Btn>
        : <Btn block className="pw-cta" glyph={price} busy={busy} onClick={() => { let ran = false; setBusy(true); void gate.run(() => { ran = true; return start(); }).then(() => { if (!ran) setBusy(false); }); }}>{busy ? "Opening UPI…" : cta}</Btn>}
      {err && <p className="hf-error" role="alert">{err}</p>}
      <SignupGate gate={gate} />
      <PayTrust opened={null} forBoth={false} />
      <Caption className="rp-fine">One-time {price}. No subscription. Opens instantly; no refunds once unlocked.</Caption>
    </Panel>
  );
}
