"use client";
/**
 * Paywall / State E (PRD 01 §3.5.5, PRD 02 §5.1–5.2) in the v3 system: the tiers as a ruled radio table, the Pay
 * button whose label tracks the tier, and the trust zone panel in --verify (mono header "SECURE CHECKOUT · RAZORPAY",
 * trust lines as a ruled list within 24px under Pay, a rubber-stamp refund seal in line art), inline checkout
 * statuses, the desktop sticky order summary (SplitFlap total) and the MOCK_PAYMENTS dev sheet.
 */
import { BottomSheet, Button, Icon } from "@/components/ds";
import { SplitFlap } from "@/components/instrument";
import { MOST_PICKED_VERIFIED, REFUND_POLICY_ENABLED, TIER_ORDER, TIERS, tierPrice, type TierId } from "@/lib/pricing";
import { SEALED_COPY, type FreeResult } from "./lib";
import { PENDING_COPY, PENDING_LONG_COPY, type Checkout } from "./useCheckout";

export const payLabel = (t: TierId) =>
  t === "single" ? `Unlock my roast for ${tierPrice("single")}` : t === "squad" ? `Unlock Squad for ${tierPrice("squad")} →` : `Unlock for ${tierPrice("match")} with UPI →`;
/** Visible Pay label: " with UPI" drops below 420px so the label never truncates (aria-label keeps it). */
export function PayLabel({ t }: { t: TierId }) {
  if (t !== "match") return <>{payLabel(t).replace(/\s*→\s*$/, "")}</>;
  return <>Unlock for {tierPrice("match")}<span className="max-[419px]:hidden"> with UPI</span></>;
}
export const shortPayLabel = (t: TierId) => `Unlock for ${tierPrice(t)} →`;

const PEOPLE: Record<TierId, string> = { single: "1 person", match: "2 people", squad: "≤ 3 people" };

export function TierCards({ co, idPrefix, firstName }: { co: Checkout; idPrefix: string; firstName: string }) {
  return (
    <div>
      <div role="radiogroup" aria-label="Choose your unlock" className="ck-tiers" id={`${idPrefix}-tiers`}>
        {TIER_ORDER.map((t, i) => {
          const x = TIERS[t];
          const on = co.tier === t;
          return (
            <label key={t} className={`ck-tier${on ? " is-on" : ""}`} data-tier={t}>
              <input type="radio" name={`${idPrefix}-tier`} value={t} checked={on} className="sr-only" onChange={() => co.setTier(t)}
                aria-describedby={`${idPrefix}-tier-${t}-d`} />
              <span className="ck-radio" aria-hidden="true" />
              <span className="min-w-0">
                <span className="ck-tier__name">{x.name}</span>
                {t === "match" && MOST_PICKED_VERIFIED && <span className="ck-tier__tag">Most picked</span>}
                <span className="ck-tier__key hidden desk:inline" aria-hidden="true">[{i + 1}]</span>
                <span id={`${idPrefix}-tier-${t}-d`} className="ck-tier__meta">
                  <span className="ppl">{PEOPLE[t]} · </span>{x.blurb}
                  {t === "squad" && x.perPerson ? <> · <b style={{ fontWeight: 500, color: "var(--ink)" }}>{x.perPerson}</b></> : null}
                </span>
              </span>
              <span className="ck-price">{tierPrice(t)}</span>
            </label>
          );
        })}
      </div>
      {co.tier === "single" && (
        <p className="ck-note" role="note">
          <span aria-hidden="true">ⓘ</span>
          <span>Single Scan roasts {firstName}&apos;s own chart. The match score and koota details stay sealed.</span>
        </p>
      )}
    </div>
  );
}

/** Rubber-stamp refund seal, line art in --verify (no fill). */
export function Seal({ pulse }: { pulse?: boolean }) {
  return (
    <svg className={`ck-stamp${pulse ? " is-pulse" : ""}`} viewBox="0 0 80 80" role="img" aria-label="24-hour refund, no forms">
      <defs><path id="ck-stamp-arc" d="M40 40 m-27 0 a27 27 0 1 1 54 0 a27 27 0 1 1 -54 0" /></defs>
      <g fill="none" stroke="currentColor">
        <circle cx="40" cy="40" r="37" strokeWidth="1.6" />
        <circle cx="40" cy="40" r="33.5" strokeWidth="0.8" />
        <circle cx="40" cy="40" r="20" strokeWidth="0.8" />
        <path d="M22 40h36" strokeWidth="0.8" />
      </g>
      <text fill="currentColor" style={{ font: "500 6.2px/1 var(--font-mono)", letterSpacing: "0.08em" }}>
        <textPath href="#ck-stamp-arc" textLength="166" lengthAdjust="spacing">24-HOUR REFUND · NO FORMS · ★ ·</textPath>
      </text>
      <text x="40" y="37" textAnchor="middle" fill="currentColor" style={{ font: "700 9px/1 var(--font-mono)", letterSpacing: "0.04em" }}>24H</text>
      <text x="40" y="49" textAnchor="middle" fill="currentColor" style={{ font: "500 6px/1 var(--font-mono)", letterSpacing: "0.1em" }}>REFUND</text>
    </svg>
  );
}

export function TrustZone({ desktop, sealPulse }: { desktop: boolean; sealPulse?: boolean }) {
  return (
    <div className="ck-trustzone">
      <ul className="ck-trustlist">
        <li className="ck-trustline"><Icon name="lock" size={14} />One-time · No auto-renew</li>
        <li className="ck-trustline" style={{ flexWrap: "wrap" }}>
          <span className="ck-mark">RAZORPAY</span><span className="ck-mark">UPI</span>
          {desktop && <><span className="ck-mark">VISA</span><span className="ck-mark">MASTERCARD</span><span className="ck-mark">RUPAY</span></>}
        </li>
        <li className="ck-trustline"><Icon name="shield" size={14} />{desktop ? "We never see your UPI PIN, card or bank details" : "We never see your UPI PIN"}</li>
        {REFUND_POLICY_ENABLED && <li className="ck-trustline"><Icon name="check" size={14} />Not happy? Full refund within 24 hours.</li>}
      </ul>
      {REFUND_POLICY_ENABLED && <Seal pulse={sealPulse} />}
    </div>
  );
}

/** Pay button + inline checkout states (PRD 01 §5.1 copy). */
export function PayArea({ co, desktop, sealPulse }: { co: Checkout; desktop: boolean; sealPulse?: boolean }) {
  const s = co.state;
  let status: React.ReactNode = null;
  if (s === "UPI_PENDING" || s === "PENDING_LONG") {
    status = (
      <div className="ck-paystatus" role="status" aria-live="polite">
        <p className="ck-lbl"><span className="ck-live" aria-hidden="true" style={{ background: "var(--verify)" }} />Status · {s === "PENDING_LONG" ? "confirming with bank" : "awaiting UPI app"}</p>
        <p className="t-body-strong">{s === "PENDING_LONG" ? PENDING_LONG_COPY : PENDING_COPY}</p>
        {s === "PENDING_LONG" && <p className="ck-legal">It&apos;s saved in My checks too.</p>}
        {co.offline && <p className="ck-legal" style={{ color: "var(--warn)" }}>OFFLINE · we&apos;ll keep checking once you&apos;re back.</p>}
        {co.isMock && <Button variant="secondary" onClick={() => void co.devConfirm()}>DEV: bank confirms now</Button>}
        <Button variant="tertiary" onClick={co.backToPaywall}>Didn&apos;t pay? Back to options</Button>
      </div>
    );
  } else if (s === "FAILED") {
    status = (
      <div className="ck-paystatus is-err" role="alert">
        <p className="ck-lbl">ERR · Payment</p>
        <p className="t-body-strong">Payment didn&apos;t go through. You weren&apos;t charged.</p>
        <div className="ck-actions">
          <Button variant="pay" size="L" block className="ck-paybtn" onClick={() => void co.pay()}>Try again</Button>
          <Button variant="secondary" block onClick={() => void co.pay()}>Try another UPI app</Button>
        </div>
      </div>
    );
  }
  const showPay = !(s === "UPI_PENDING" || s === "PENDING_LONG" || s === "FAILED");
  return (
    <div>
      <span className="sr-only" aria-live="polite">{`${TIERS[co.tier].name}, total ${tierPrice(co.tier)}. ${s === "VERIFYING" ? "Confirming payment." : ""}`}</span>
      {status}
      {showPay && (
        <Button id={desktop ? "pay-btn-desk" : "pay-btn"} variant="pay" size="L" block loading={s === "ORDER_CREATING" || s === "VERIFYING"}
          loadingLabel={s === "VERIFYING" ? "Confirming…" : "Starting payment"} onClick={() => void co.pay()}
          aria-label={s === "ORDER_CREATING" || s === "VERIFYING" ? undefined : payLabel(co.tier).replace(/\s*→\s*$/, "")}>
          <PayLabel t={co.tier} />
        </Button>
      )}
      {s === "VERIFYING" && <p className="ck-legal" style={{ marginTop: 8, textAlign: "center", color: "var(--verify)" }} role="status">Confirming<span className="ck-dots" /></p>}
      {s === "ORDER_ERROR" && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2" role="alert">
          <p className="ck-errline" style={{ margin: 0 }}>ERR {co.error}</p>
          {!co.blocked && <Button variant="tertiary" iconLeft="refresh" onClick={() => void co.pay()}>Retry</Button>}
        </div>
      )}
      <TrustZone desktop={desktop} sealPulse={sealPulse} />
    </div>
  );
}

function TrustHead() {
  return <div className="ck-strip"><span>Secure checkout · Razorpay</span><span>One-time</span></div>;
}

/** Mobile pricing block (State E), inside the result. */
export function PricingBlock({ r, co, desktop, sealPulse }: { r: FreeResult; co: Checkout; desktop: boolean; sealPulse?: boolean }) {
  return (
    <section id="pricing-block" aria-labelledby="pricing-h" className="ck-sec">
      <div className="ck-sech"><h2 id="pricing-h">§ 03 — Unlock</h2><span>One-time</span></div>
      <p className="ck-title" style={{ fontSize: 30 }}>Unseal the score and everything behind it.</p>
      <TierCards co={co} idPrefix="m" firstName={r.people[0].label} />
      <div className="ck-trust" style={{ marginTop: 16 }}>
        <TrustHead />
        <div className="ck-trust__body">
          <div className="ck-total">
            <span className="ck-lbl"><b>Total</b> · {TIERS[co.tier].name} · GST incl.</span>
            <SplitFlap value={tierPrice(co.tier)} className="ck-mono" label={`Total ${tierPrice(co.tier)}`} />
          </div>
          <PayArea co={co} desktop={desktop} sealPulse={sealPulse} />
        </div>
      </div>
    </section>
  );
}

/** Desktop sticky order summary (PRD 02 §5.2). */
export function OrderSummary({ r, co, sealPulse }: { r: FreeResult; co: Checkout; sealPulse?: boolean }) {
  const t = TIERS[co.tier];
  const names = co.tier === "single" ? r.people[0].label : `${r.people[0].label} × ${r.people[1].label}`;
  return (
    <section aria-labelledby="sum-h" className="ck-trust" id="order-summary">
      <TrustHead />
      <div className="ck-trust__body">
        <div className="flex items-baseline justify-between gap-3" style={{ marginBottom: 12 }}>
          <h2 id="sum-h" className="ck-lbl"><b>Order summary</b> · Check № {r.id.toUpperCase()}</h2>
          <button type="button" className="ck-back"
            onClick={() => document.querySelector<HTMLInputElement>(`#d-tiers input[value="${co.tier}"]`)?.focus()}>Change</button>
        </div>
        <dl className="ck-orderdl">
          <div><dt>Item</dt><dd>{t.name}</dd></div>
          <div><dt>People</dt><dd>{names}</dd></div>
          <div><dt>GST</dt><dd>Included</dd></div>
        </dl>
        <div className="ck-total" aria-live="polite">
          <span className="ck-lbl"><b>Total</b></span>
          <SplitFlap value={tierPrice(co.tier)} label={`Total ${tierPrice(co.tier)}`} />
        </div>
        <PayArea co={co} desktop sealPulse={sealPulse} />
        <p className="ck-legal" style={{ marginTop: 12 }}>Birth details auto-delete in 30 days.</p>
      </div>
    </section>
  );
}

/** The sealed-score line for the paywall heading. */
export const PaywallLine = () => <>{SEALED_COPY}</>;

export function DevPaySheet({ co }: { co: Checkout }) {
  return (
    <BottomSheet open={co.devOpen} onClose={co.devDismiss} title="DEV: simulate payment">
      <div className="grid gap-3 pb-2">
        <p className="ck-legal" style={{ border: "1px solid var(--warn)", padding: 12, color: "var(--warn)" }}>
          Local dev only (MOCK_PAYMENTS). This replaces the Razorpay sheet so every checkout state can be tested.
        </p>
        <Button variant="secondary" block data-autofocus onClick={() => void co.dev.success()}>DEV: simulate UPI success</Button>
        <Button variant="secondary" block onClick={co.dev.failure}>DEV: simulate failure</Button>
        <Button variant="secondary" block onClick={co.dev.cancel}>DEV: simulate cancel</Button>
        <Button variant="secondary" block onClick={co.dev.pending}>DEV: simulate pending (UPI app)</Button>
        <Button variant="secondary" block onClick={co.dev.pendingLong}>DEV: simulate pending, skip to 2 min</Button>
      </div>
    </BottomSheet>
  );
}
