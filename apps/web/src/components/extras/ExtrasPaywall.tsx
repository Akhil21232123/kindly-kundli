"use client";
/**
 * Paywall for the extra products (Rashi Roast pack, Kalesh Decoder, Squad report). Payment zone = trust palette
 * (PRD 03 §1.3): mint trust surface, guardian mascot (pose 6), DS "pay" button, then the trust lines. Uses the shared
 * checkout API: POST /api/checkout {product, targetId}; the price is ALWAYS computed server-side (pricing.ts via
 * lib/products.ts). The figure shown here is only a label: list price from pricing.ts, or the server quote.
 */
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button, Card, Icon, Mascot, StickyBar, toast, type IconName, type MascotHandle } from "@/components/ds";
import { track } from "@/lib/analytics";
import { REFUND_POLICY_ENABLED, rupees, TIERS, type TierId } from "@/lib/pricing";
import { useStickyCta } from "./useStickyCta";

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

export type ExtrasProduct = "roast_pack" | "kalesh_decode" | "squad_small";

type Props = {
  product: ExtrasProduct;
  /** Display tier: the label price comes from TIERS[tier] (the server charges PRODUCTS[product], same source). */
  tier: TierId;
  targetId: string;
  title: ReactNode;
  /** Loss-framed line: what they've half-learned and will lose. */
  lede?: ReactNode;
  perks: { icon: IconName; text: ReactNode }[];
  /** Spoken verb phrase for the pay button, e.g. "Unlock my roast" (visible label: "Unlock for <price> with UPI"). */
  payLabel: string;
  /** Razorpay description line. */
  description: string;
};

export function ExtrasPaywall({ product, tier, targetId, title, lede, perks, payLabel, description }: Props) {
  const router = useRouter();
  const list = TIERS[tier].paise;
  const [quote, setQuote] = useState<{ payPaise: number; reason: string | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [mockOrder, setMockOrder] = useState<string | null>(null);
  const zoneRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const mascot = useRef<MascotHandle>(null);
  const sticky = useStickyCta(zoneRef, btnRef);

  const pay = quote?.payPaise ?? list;
  const price = rupees(pay);

  useEffect(() => {
    track("paywall_view", { product, tier }, targetId);
    loadRazorpay();
    fetch(`/api/price?product=${product}&targetId=${targetId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((q) => { if (q && q.discountPaise > 0) setQuote({ payPaise: q.payPaise, reason: q.reason }); })
      .catch(() => {});
  }, [product, tier, targetId]);

  function unlocked() {
    track("payment_success", { product, tier, amount: pay }, targetId);
    mascot.current?.celebrate();
    toast("Payment received. Unlocking now.", { tone: "trust" });
    window.setTimeout(() => router.refresh(), 900);
  }

  async function start() {
    setErr(null); setBusy(true);
    const r = await fetch("/api/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ product, targetId }) });
    const o = await r.json().catch(() => ({}));
    if (o.alreadyPaid) { router.refresh(); return; }
    if (!r.ok) { setErr(o.error ?? "Couldn't start payment. You weren't charged."); setBusy(false); return; }
    track("checkout_open", { product, tier, amount: o.amount }, targetId);
    if (o.mock) { setMockOrder(o.orderId); setBusy(false); return; }
    if (!(await loadRazorpay()) || !window.Razorpay) { setErr("The payment window didn't load. Check your connection and try again."); setBusy(false); return; }
    const color = getComputedStyle(document.documentElement).getPropertyValue("--trust-500").trim();
    const rzp = new window.Razorpay({
      key: o.keyId, order_id: o.orderId, amount: o.amount, currency: "INR", name: "AstroApocalypse", description,
      theme: { color }, ...(o.prefill ? { prefill: o.prefill } : {}),
      config: { display: { preferences: { show_default_blocks: true }, sequence: ["block.upi"], blocks: { upi: { name: "Pay with UPI", instruments: [{ method: "upi" }] } } } },
      handler: async (resp: object) => {
        const v = await fetch("/api/checkout/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(resp) });
        if (v.ok) unlocked();
        else { setBusy(false); setErr("Payment received but verification is slow. Refresh in a minute: it unlocks automatically."); }
      },
      modal: { ondismiss: () => setBusy(false) },
    });
    rzp.on("payment.failed", () => {
      track("payment_fail", { product, tier, reason_code: "razorpay_failed" }, targetId);
      setErr("Payment didn't go through. No money was taken. Try again or use another UPI app.");
      setBusy(false);
    });
    rzp.open();
  }

  async function simulate() {
    setBusy(true);
    const r = await fetch("/api/checkout/mock", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ orderId: mockOrder }) });
    if (r.ok) unlocked(); else { setBusy(false); setErr("Mock payment failed."); }
  }

  return (
    <div ref={zoneRef} id="unlock">
      <Card tone="trust" elevation={3} className="scroll-mt-24">
        <div className="flex items-start gap-4">
          <Mascot ref={mascot} pose="guardian" size={64} animated={false} className="shrink-0" />
          <div className="min-w-0">
            <p className="t-kicker" style={{ color: "var(--trust-300)" }}>One-time unlock</p>
            <h2 className="t-h3 mt-1">{title}</h2>
          </div>
        </div>
        {lede && <p className="t-body mt-3 text-secondary">{lede}</p>}

        <ul className="mt-5 space-y-3">
          {perks.slice(0, 4).map((p, i) => (
            <li key={i} className="flex items-start gap-3">
              <Icon name={p.icon} size={20} className="mt-0.5 shrink-0 text-trust-300" />
              <span className="t-body">{p.text}</span>
            </li>
          ))}
        </ul>

        <div className="mt-6 flex items-end justify-between gap-3 border-t pt-5" style={{ borderColor: "color-mix(in srgb, var(--trust-500) 30%, transparent)" }}>
          <div>
            <p className="t-micro text-secondary">{TIERS[tier].name} · {TIERS[tier].people}</p>
            {quote && <p className="t-micro mt-1" style={{ color: "var(--trust-300)" }}>{quote.reason ?? "Discount applied"}</p>}
          </div>
          <p className="flex items-baseline gap-2">
            {quote && <s className="t-data text-muted">{rupees(list)}</s>}
            <span className="t-price-l">{price}</span>
          </p>
        </div>

        <Button ref={btnRef} variant="pay" size="L" block className="mt-5" loading={busy} loadingLabel="Opening UPI" onClick={start}
          aria-label={`${payLabel} for ${price} one-time with UPI`}>
          <span className="whitespace-nowrap">Unlock for {price}<span className="max-[419px]:hidden"> with UPI</span></span>
        </Button>

        {mockOrder && (
          <button type="button" onClick={simulate} disabled={busy}
            className="t-micro mt-3 min-h-12 w-full rounded-pill border border-dashed px-4 font-semibold"
            style={{ borderColor: "var(--trust-500)", color: "var(--trust-300)" }}>
            Dev mode: simulate a successful UPI payment
          </button>
        )}
        <div aria-live="polite">
          {err && <p role="alert" className="t-micro mt-3 flex items-start gap-2 text-error-400"><Icon name="alert" size={16} className="mt-0.5 shrink-0" />{err}</p>}
        </div>

        <TrustLines className="mt-5" />
      </Card>
      <StickyBar visible={sticky && !mockOrder} variant="pay" label={`Unlock for ${price}`} loading={busy} onClick={() => btnRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })} />
    </div>
  );
}

/** The three trust lines under Pay (PRD 01 §3.5.5). Refund line only while the policy is adopted. */
export function TrustLines({ className = "" }: { className?: string }) {
  return (
    <ul className={`space-y-2.5 ${className}`}>
      <li className="t-micro flex items-center gap-2" style={{ color: "var(--trust-300)" }}>
        <Icon name="lock" size={16} className="shrink-0" /> One-time · No auto-renew
      </li>
      <li className="t-micro flex flex-wrap items-center gap-2 text-secondary">
        <PayMark>Razorpay</PayMark><PayMark>UPI</PayMark>
        <span>We never see your UPI PIN</span>
      </li>
      {REFUND_POLICY_ENABLED && (
        <li className="t-micro flex items-center gap-2" style={{ color: "var(--trust-300)" }}>
          <Icon name="shield" size={16} className="shrink-0" /> Not happy? Full refund within 24 hours.
        </li>
      )}
    </ul>
  );
}

function PayMark({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex h-6 items-center rounded-xs border px-2 text-[11px] font-bold tracking-wide text-primary"
      style={{ borderColor: "color-mix(in srgb, var(--trust-500) 45%, transparent)" }}>{children}</span>
  );
}
