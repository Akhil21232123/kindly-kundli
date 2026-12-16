"use client";
/**
 * Daily Kalesh: unlock the full day report. Default = today only; the 30-day pass is the clear alternative for the
 * same person (one-time, no auto-debit). Prices are display strings from the server (lib/pricing.ts via the page);
 * /api/daily/pass makes the row from the server-side choice, /api/checkout prices it. Sign-up first (owner).
 * Razorpay UPI; MOCK_PAYMENTS shows "Simulate UPI payment" locally.
 */
import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { Btn, Caption, Panel, Title } from "@/components/film";
import { SignupGate } from "@/components/cosmic/SignupGate";
import { CosmicLoader, loaderDone } from "@/components/loader/CosmicLoader";
import { PayTrust } from "@/components/pay/PayParts";
import { displayConfig, loadRazorpay, type RzpResponse } from "@/components/check/razorpay";
import "@/components/pay/pay.css";
import { postJSON } from "@/lib/net";
import { useSignupGate, useUnlockReturn } from "@/lib/use-signup-gate";

type Kind = "day" | "pass30";
export type DailyPrices = { day: string; pass: string; passSeparate: string; passDays: number };

export function DailyPay({ who, sections, prices, until }: { who: string; sections: readonly string[]; prices: DailyPrices; until: string }) {
  const router = useRouter();
  const gid = useId();
  const [kind, setKind] = useState<Kind>("day");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [mock, setMock] = useState<{ orderId: string; amount: number } | null>(null);
  const [unlocking, setUnlocking] = useState(false);
  const gate = useSignupGate();
  useUnlockReturn(".dk-pay");
  useEffect(() => {
    fetch("/api/event", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "paywall_viewed", props: { product: "daily_day" } }) }).catch(() => {});
  }, []);

  const done = () => { loaderDone(); setUnlocking(true); setTimeout(() => router.refresh(), 400); };

  async function start() {
    setErr(null); setBusy(true);
    const row = await postJSON<{ id?: string; product?: string; alreadyPaid?: boolean }>("/api/daily/pass", { kind }, "Couldn't start payment. You weren't charged.");
    if (row.ok && row.data.alreadyPaid) return done();
    if (!row.ok || !row.data.id) { setErr(row.ok ? "Couldn't start payment. You weren't charged." : row.error); setBusy(false); return; }
    const r = await postJSON<{ alreadyPaid?: boolean; mock?: boolean; orderId: string; keyId: string; amount: number; prefill?: Record<string, string> }>(
      "/api/checkout", { product: row.data.product, targetId: row.data.id }, "Couldn't start payment. You weren't charged.");
    if (r.ok && r.data.alreadyPaid) return done();
    if (!r.ok) { setErr(`${r.error}${r.status === 0 ? " You weren't charged." : ""}`); setBusy(false); return; }
    const o = r.data;
    if (o.mock) { setMock({ orderId: o.orderId, amount: o.amount }); setBusy(false); return; }
    const R = await loadRazorpay(5000);
    if (!R) { setErr("The payment window didn't load. Check your connection and try again."); setBusy(false); return; }
    const rzp = new R({
      key: o.keyId, order_id: o.orderId, amount: o.amount, currency: "INR", name: "AstroApocalypse",
      description: kind === "day" ? "Daily Kalesh: full day report" : `Daily Kalesh: ${prices.passDays}-day pass`,
      ...(o.prefill ? { prefill: o.prefill } : {}),
      config: displayConfig(window.matchMedia("(min-width: 900px)").matches),
      handler: async (resp: RzpResponse) => {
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
    if (!mock) return;
    setBusy(true);
    const r = await postJSON("/api/checkout/mock", { orderId: mock.orderId });
    if (r.ok) done(); else { setBusy(false); setErr(r.error); }
  }

  const price = kind === "day" ? prices.day : prices.pass;
  return (
    <Panel as="section" className="dk-pay" aria-labelledby={`${gid}-t`}>
      {unlocking && <CosmicLoader kind="daily" note="Paid. Writing your day, hour by hour." />}
      <Caption tone="bright">Full day report</Caption>
      <Title size="m" as="h2"><span id={`${gid}-t`}>{who}: the whole day, <em>hour by hour</em></span></Title>
      <p className="dk-muted">Everything below is computed for today&apos;s real sky and your city, then written out for {who === "You" ? "you" : who}. What&apos;s inside:</p>
      <ol className="dk-toc">{sections.map((s) => <li key={s}>{s}</li>)}</ol>
      <fieldset className="pw-opts">
        <legend className="sr-only">Choose what to open</legend>
        <label className={`pw-opt${kind === "day" ? " is-on" : ""}`}>
          <input type="radio" name={`${gid}-k`} checked={kind === "day"} onChange={() => { setKind("day"); setMock(null); }} />
          <span className="pw-opt__name">Today only</span>
          <span className="pw-opt__price">{prices.day}</span>
          <span className="pw-opt__sub">Today&apos;s full report for {who === "You" ? "you" : who}</span>
        </label>
        <label className={`pw-opt${kind === "pass30" ? " is-on" : ""}`}>
          <input type="radio" name={`${gid}-k`} checked={kind === "pass30"} onChange={() => { setKind("pass30"); setMock(null); }} />
          <span className="pw-opt__name">{prices.passDays}-day pass</span>
          <span className="pw-opt__price">{prices.pass}</span>
          <span className="pw-opt__sub">Every day&apos;s full report until {until}, same person. {prices.passDays} single days would be {prices.passSeparate}. Pay once; nothing renews.</span>
        </label>
      </fieldset>
      {mock ? <Btn block glyph="✓" busy={busy} onClick={simulate}>Simulate UPI payment (test mode)</Btn>
        : <Btn block className="pw-cta" glyph={price} busy={busy} onClick={() => { let ran = false; setBusy(true); void gate.run(() => { ran = true; return start(); }).then(() => { if (!ran) setBusy(false); }); }}>
          {busy ? "Opening UPI…" : kind === "day" ? "Open today's full report" : `Open ${prices.passDays} days`}
        </Btn>}
      {err && <p className="dk-err" role="alert">{err}</p>}
      <SignupGate gate={gate} />
      <PayTrust opened={null} forBoth={false} />
      <Caption className="pw-fine">One-time {price}. No subscription, no auto-debit. Opens instantly; no refunds once unlocked.</Caption>
    </Panel>
  );
}
