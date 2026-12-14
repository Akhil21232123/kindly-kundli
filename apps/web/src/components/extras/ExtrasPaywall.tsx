"use client";
/**
 * Paywall for the extra products (Rashi Roast pack, Kalesh Decoder, Squad report). Trust zone (design v3 §5):
 * 1px --verify border, mono "SECURE CHECKOUT · RAZORPAY" header, a ruled price table, the DS "pay" button,
 * then the trust lines as a ruled list and the refund seal (rubber-stamp line art). Uses the shared
 * checkout API: POST /api/checkout {product, targetId}; the price is ALWAYS computed server-side (pricing.ts via
 * lib/products.ts). The figure shown here is only a label: list price from pricing.ts, or the server quote.
 */
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button, StickyBar, toast, type IconName } from "@/components/ds";
import { SplitFlap } from "@/components/instrument";
import { track } from "@/lib/analytics";
import { REFUND_POLICY_ENABLED, rupees, TIERS, type TierId } from "@/lib/pricing";
import { useStickyCta } from "./useStickyCta";
import { Err } from "./ui";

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
    <div ref={zoneRef} id="unlock" className="scroll-mt-24">
      <section className="x-panel x-panel--verify" aria-labelledby="unlock-title">
        <div className="x-panel__head"><span>Secure checkout · Razorpay</span><span>One-time</span></div>
        <div className="x-panel__body">
          <h2 id="unlock-title" className="x-h3">{title}</h2>
          {lede && <p className="x-body x-2">{lede}</p>}

          <table className="x-table">
            <thead><tr><th>№</th><th>Included</th></tr></thead>
            <tbody>
              {perks.slice(0, 4).map((p, i) => (
                <tr key={i}><td className="x-muted" style={{ width: 40 }}>{String(i + 1).padStart(2, "0")}</td><td className="txt">{p.text}</td></tr>
              ))}
            </tbody>
          </table>

          <div className="flex items-end justify-between gap-3 border-t border-ink pt-4">
            <div className="min-w-0">
              <p className="x-label">{TIERS[tier].name} · {TIERS[tier].people}</p>
              {quote && <p className="x-micro mt-1" style={{ color: "var(--verify)" }}>{quote.reason ?? "Discount applied"}</p>}
            </div>
            <p className="flex items-baseline gap-2">
              {quote && <s className="x-mono x-muted">{rupees(list)}</s>}
              <span className="t-price-l"><SplitFlap value={price} className="sf-plain" label={price} /></span>
            </p>
          </div>

          <Button ref={btnRef} variant="pay" size="L" block loading={busy} loadingLabel="Opening UPI" onClick={start}
            aria-label={`${payLabel} for ${price} one-time with UPI`}>
            <span className="whitespace-nowrap">Unlock for {price}<span className="max-[419px]:hidden"> with UPI</span></span>
          </Button>

          {mockOrder && (
            <button type="button" onClick={simulate} disabled={busy}
              className="x-label min-h-12 w-full border border-dashed px-4" style={{ borderColor: "var(--verify)", color: "var(--verify)", borderRadius: 2 }}>
              Dev mode · simulate a successful UPI payment
            </button>
          )}
          <div aria-live="polite">{err && <Err>{err}</Err>}</div>

          <TrustLines />
        </div>
      </section>
      <StickyBar visible={sticky && !mockOrder} variant="pay" label={`Unlock for ${price}`} loading={busy} onClick={() => btnRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })} />
    </div>
  );
}

/** The trust lines under Pay (PRD 01 §3.5.5) as a ruled list; refund seal only while the policy is adopted. */
export function TrustLines({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-start justify-between gap-4 ${className}`}>
      <ul className="min-w-0 flex-1 border-t border-[var(--verify)]">
        {["One-time · no auto-renew", "Razorpay · UPI · we never see your UPI PIN", ...(REFUND_POLICY_ENABLED ? ["Not happy? Full refund within 24 hours"] : [])].map((t) => (
          <li key={t} className="x-micro border-b border-rule py-2" style={{ color: "var(--ink-2)" }}>
            <span style={{ color: "var(--verify)" }} aria-hidden="true">✓ </span>{t}
          </li>
        ))}
      </ul>
      {REFUND_POLICY_ENABLED && <RefundSeal />}
    </div>
  );
}

/** Circular rubber stamp, --verify line art, no fill. */
function RefundSeal() {
  return (
    <svg className="x-stamp" width="84" height="84" viewBox="0 0 100 100" role="img" aria-label="24-hour refund">
      <defs><path id="seal-arc" d="M50 50m-36 0a36 36 0 1 1 72 0a36 36 0 1 1 -72 0" /></defs>
      <circle cx="50" cy="50" r="47" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="50" cy="50" r="27" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <text fill="currentColor" style={{ font: "500 9.5px var(--font-mono)", letterSpacing: "0.1em" }}>
        <textPath href="#seal-arc" startOffset="0">FULL REFUND · WITHIN 24 HOURS · </textPath>
      </text>
      <text x="50" y="48" textAnchor="middle" fill="currentColor" style={{ font: "500 17px var(--font-mono)" }}>24H</text>
      <text x="50" y="61" textAnchor="middle" fill="currentColor" style={{ font: "500 7.5px var(--font-mono)", letterSpacing: "0.12em" }}>REFUND</text>
    </svg>
  );
}
