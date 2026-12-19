"use client";
/**
 * Film-style one-time unlock for a row product (year_full). Price comes from the server (`price` prop is display
 * only; /api/checkout computes the amount). Razorpay UPI first; MOCK_PAYMENTS shows a simulate button locally.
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

declare global { interface Window { Razorpay?: new (o: object) => { open: () => void; on: (e: string, cb: (r: unknown) => void) => void } } }
function loadRazorpay(): Promise<boolean> {
  return new Promise((res) => {
    if (window.Razorpay) return res(true);
    const s = document.createElement("script"); s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => res(true); s.onerror = () => res(false); document.head.appendChild(s);
  });
}

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

/** `plus`: an optional second, clearly separate choice (never pre-selected): the same unlock bundled with something more. */
type Plus = { product: string; price: string; separate: string; label: string; line: string };

export function YearPay({ product, targetId, price, title, perks, description, cta = "Open all 12 months", plus }: { product: string; targetId: string; price: string; title: string; perks: string[]; description: string; cta?: string; plus?: Plus }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [mock, setMock] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);
  const gate = useSignupGate(); // sign up before paying; back here with ?unlock=1 and the button ready
  useUnlockReturn(".yp");
  useEffect(() => { fetch("/api/event", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "paywall_viewed", props: { product }, scanId: targetId }) }).catch(() => {}); }, [product, targetId]);

  const done = () => { loaderDone(); setUnlocking(true); setTimeout(() => router.refresh(), 400); };
  const [which, setWhich] = useState(product);
  async function start(prod = product) {
    setErr(null); setBusy(true); setWhich(prod);
    const r = await postJSON<{ alreadyPaid?: boolean; mock?: boolean; orderId: string; keyId: string; amount: number; prefill?: object }>("/api/checkout", { product: prod, targetId }, "Couldn't start payment. You weren't charged.");
    if (r.ok && r.data.alreadyPaid) return done();
    if (!r.ok) { setErr(`${r.error}${r.status === 0 ? " You weren't charged." : ""}`); setBusy(false); return; }
    const o = r.data;
    if (o.mock) { setMock(o.orderId); setBusy(false); return; }
    if (!(await loadRazorpay()) || !window.Razorpay) { setErr("The payment window didn't load. Check your connection and try again."); setBusy(false); return; }
    const rzp = new window.Razorpay({
      key: o.keyId, order_id: o.orderId, amount: o.amount, currency: "INR", name: "AstroApocalypse", description,
      theme: { color: "#04050A" }, ...(o.prefill ? { prefill: o.prefill } : {}),
      config: { display: { preferences: { show_default_blocks: true }, sequence: ["block.upi"], blocks: { upi: { name: "Pay with UPI", instruments: [{ method: "upi" }] } } } },
      handler: async (resp: object) => {
        setUnlocking(true);
        const v = await postJSON("/api/checkout/verify", resp);
        if (v.ok) done(); else { setUnlocking(false); setBusy(false); setErr("Payment received; confirming takes a minute. Refresh soon: it unlocks automatically."); }
      },
      modal: { ondismiss: () => setBusy(false) },
    });
    rzp.on("payment.failed", () => { setErr("Payment didn't go through. No money was taken. Try again or use another UPI app."); setBusy(false); });
    rzp.open();
  }
  function pay(prod: string) { let ran = false; setBusy(true); setWhich(prod); void gate.run(() => { ran = true; return start(prod); }).then(() => { if (!ran) setBusy(false); }); }
  async function simulate() {
    setBusy(true);
    const r = await postJSON("/api/checkout/mock", { orderId: mock });
    if (r.ok) done(); else { setBusy(false); setErr(r.error); }
  }

  return (
    <Panel as="section" className="yp" aria-labelledby="yp-t">
      {unlocking && <CosmicLoader kind="unlock" note="Your full year ahead is being opened: nine life areas and twelve months." />}
      <Caption tone="bright">One-time unlock</Caption>
      <Title size="m" as="h2"><span id="yp-t">{title}</span></Title>
      <ul className="yp-months" aria-label="Sealed until you unlock: all twelve months of the year ahead">
        {MONTHS.map((m, i) => <li key={m} style={{ ["--i" as string]: i }}><i aria-hidden="true" />{m}</li>)}
      </ul>
      <ul className="yp-perks">{perks.map((p) => <li key={p}>{p}</li>)}</ul>
      {mock ? <Btn block glyph="✓" busy={busy} onClick={simulate}>Simulate UPI payment (test mode)</Btn>
        : <>
          <Btn block className="pw-cta" glyph={price} busy={busy && which === product} disabled={busy} onClick={() => pay(product)}>{busy && which === product ? "Opening UPI…" : cta}</Btn>
          {plus && (
            <div className="yp-plus">
              <p><b>{plus.label}</b> · {plus.price} <s aria-label={`${plus.separate} if bought separately`}>{plus.separate}</s></p>
              <p className="yp-plus__line">{plus.line}</p>
              <Btn block variant="line" glyph={plus.price} busy={busy && which === plus.product} disabled={busy} onClick={() => pay(plus.product)}>{busy && which === plus.product ? "Opening UPI…" : "Get both"}</Btn>
            </div>
          )}
        </>}
      {err && <p className="hf-error" role="alert">{err}</p>}
      <SignupGate gate={gate} />
      <PayTrust opened={null} forBoth={false} />
      <Caption className="yp-fine">One-time {which === plus?.product ? plus.price : price}. No subscription, no auto-debit. Opens instantly; no refunds once unlocked.</Caption>
    </Panel>
  );
}
