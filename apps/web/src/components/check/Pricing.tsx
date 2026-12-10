"use client";
/**
 * Paywall / State E (PRD 01 §3.5.5, PRD 02 §5.1–5.2, PRD 03 §1.3): tier radio cards, Pay button whose label tracks
 * the tier, the trust zone (--trust-* palette) within 24px under Pay, the 64px guarantee seal, inline checkout
 * statuses, the desktop sticky order summary and the MOCK_PAYMENTS dev sheet.
 */
import { BottomSheet, Button, Icon, Mascot, Odometer } from "@/components/ds";
import { MOST_PICKED_VERIFIED, REFUND_POLICY_ENABLED, TIER_ORDER, TIERS, tierPrice, type TierId } from "@/lib/pricing";
import { article, type FreeResult } from "./lib";
import { PENDING_COPY, PENDING_LONG_COPY, type Checkout } from "./useCheckout";

export const payLabel = (t: TierId) =>
  t === "single" ? `Unlock my roast for ${tierPrice("single")}` : t === "squad" ? `Unlock Squad for ${tierPrice("squad")} →` : `Unlock for ${tierPrice("match")} with UPI →`;
/** Visible Pay label: " with UPI" drops below 420px so the label never truncates (aria-label keeps it). */
export function PayLabel({ t }: { t: TierId }) {
  if (t !== "match") return <>{payLabel(t).replace(/\s*→\s*$/, "")}</>;
  return <>Unlock for {tierPrice("match")}<span className="max-[419px]:hidden"> with UPI</span></>;
}
export const shortPayLabel = (t: TierId) => `Unlock for ${tierPrice(t)} →`;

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
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-bold">{x.name}</span>
                  {t === "match" && MOST_PICKED_VERIFIED && <span className="ck-pill ck-pill--trust">Most picked</span>}
                  <span className="hidden text-muted desk:inline t-micro">· press {i + 1}</span>
                </span>
                <span id={`${idPrefix}-tier-${t}-d`} className="t-micro mt-0.5 block text-secondary">{x.blurb}</span>
                {t === "squad" && x.perPerson && <span className="t-micro mt-0.5 block font-semibold text-trust-300">{x.perPerson}</span>}
              </span>
              <span className="ck-price">{tierPrice(t)}</span>
            </label>
          );
        })}
      </div>
      {co.tier === "single" && (
        <p className="t-micro mt-3 flex gap-2 text-secondary" role="note">
          <Icon name="info" size={16} className="mt-0.5 flex-none text-trust-300" />
          Single Scan roasts {firstName}&apos;s own chart. The match score and koota details stay locked.
        </p>
      )}
    </div>
  );
}

export function Seal({ pulse }: { pulse?: boolean }) {
  return (
    <span className={`ck-seal${pulse ? " is-pulse" : ""}`} role="img" aria-label="24-hour refund, no forms">
      <svg className="ck-seal__ring" viewBox="0 0 64 64" aria-hidden="true">
        <defs><path id="ck-seal-path" d="M32 32 m-24 0 a24 24 0 1 1 48 0 a24 24 0 1 1 -48 0" /></defs>
        <text fill="currentColor" style={{ font: "700 6.4px/1 var(--font-body)", letterSpacing: "0.06em" }}>
          <textPath href="#ck-seal-path" textLength="148" lengthAdjust="spacing">24-HOUR REFUND · NO FORMS ·</textPath>
        </text>
      </svg>
      <Icon name="shield" size={18} />
    </span>
  );
}

export function TrustZone({ desktop, sealPulse }: { desktop: boolean; sealPulse?: boolean }) {
  return (
    <div className="mt-4 flex items-start gap-4">
      <div className="grid flex-1 gap-2">
        <p className="ck-trustline"><Icon name="lock" size={16} />One-time · No auto-renew</p>
        <p className="ck-trustline flex-wrap">
          <span className="ck-mark">Razorpay</span><span className="ck-mark ck-mark--upi">UPI</span>
          {desktop && <><span className="ck-mark">VISA</span><span className="ck-mark">Mastercard</span><span className="ck-mark">RuPay</span></>}
          <span>{desktop ? "We never see your UPI PIN, card or bank details" : "We never see your UPI PIN"}</span>
        </p>
        {REFUND_POLICY_ENABLED && <p className="ck-trustline"><Icon name="shield" size={16} />Not happy? Full refund within 24 hours.</p>}
      </div>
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
      <div className="grid justify-items-center gap-3 rounded-[var(--radius-md)] bg-[color-mix(in_srgb,var(--trust-500)_10%,transparent)] p-4 text-center" role="status" aria-live="polite">
        <Mascot pose="pending" size={96} animated={false} decorative />
        <p className="t-body-strong">{s === "PENDING_LONG" ? PENDING_LONG_COPY : PENDING_COPY}</p>
        {s === "PENDING_LONG" && <p className="t-micro text-secondary">It&apos;s saved in My checks too.</p>}
        {co.offline && <p className="t-micro flex items-center gap-2 text-warning-500"><Icon name="info" size={16} />You&apos;re offline. We&apos;ll keep checking once you&apos;re back.</p>}
        {co.isMock && <Button variant="secondary" onClick={() => void co.devConfirm()}>DEV: bank confirms now</Button>}
        <Button variant="tertiary" onClick={co.backToPaywall}>Didn&apos;t pay? Back to options</Button>
      </div>
    );
  } else if (s === "FAILED") {
    status = (
      <div className="grid gap-3 rounded-[var(--radius-md)] border border-[var(--error-400)] p-4" role="alert">
        <p className="t-body-strong flex items-start gap-2"><Icon name="alert" size={20} className="mt-0.5 flex-none text-error-400" />Payment didn&apos;t go through. You weren&apos;t charged.</p>
        <div className="grid gap-2">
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
      {s === "VERIFYING" && <p className="t-micro mt-2 text-center text-trust-300" role="status">Confirming…</p>}
      {s === "ORDER_ERROR" && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2" role="alert">
          <p className="t-micro flex items-start gap-2 text-error-400"><Icon name="alert" size={16} className="mt-0.5 flex-none" />{co.error}</p>
          {!co.blocked && <Button variant="tertiary" iconLeft="refresh" onClick={() => void co.pay()}>Retry</Button>}
        </div>
      )}
      <TrustZone desktop={desktop} sealPulse={sealPulse} />
    </div>
  );
}

/** Mobile pricing block (State E), inside the result. */
export function PricingBlock({ r, co, desktop, sealPulse }: { r: FreeResult; co: Checkout; desktop: boolean; sealPulse?: boolean }) {
  const d = r.score.firstDigit;
  return (
    <section id="pricing-block" aria-labelledby="pricing-h" className="ck-panel ck-trust space-y-5">
      <div className="flex items-start gap-3">
        <Mascot pose="confident" size={64} animated={false} decorative />
        <h2 id="pricing-h" className="t-h3" style={{ fontSize: 22, fontWeight: 800 }}>
          Your score starts with {article(d)} <span className="t-mono text-gold-400">{d}</span>. Unlock the other digit{r.score.digits > 2 ? "s" : ""} and everything behind it.
        </h2>
      </div>
      <TierCards co={co} idPrefix="m" firstName={r.people[0].label} />
      <PayArea co={co} desktop={desktop} sealPulse={sealPulse} />
    </section>
  );
}

/** Desktop sticky order summary (PRD 02 §5.2). */
export function OrderSummary({ r, co, sealPulse }: { r: FreeResult; co: Checkout; sealPulse?: boolean }) {
  const t = TIERS[co.tier];
  const names = co.tier === "single" ? r.people[0].label : `${r.people[0].label} × ${r.people[1].label}`;
  return (
    <section aria-labelledby="sum-h" className="ck-panel ck-trust space-y-5" id="order-summary">
      <div className="flex items-center gap-3">
        <Mascot pose="guardian" size={72} animated={false} decorative />
        <h2 id="sum-h" className="t-h4" style={{ fontSize: 20 }}>Your unlock</h2>
      </div>
      <div className="space-y-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-bold">{t.name}</p>
          <button type="button" className="t-micro font-semibold text-gold-400 underline-offset-4 hover:underline"
            onClick={() => document.querySelector<HTMLInputElement>(`#d-tiers input[value="${co.tier}"]`)?.focus()}>Change</button>
        </div>
        <p className="t-micro text-secondary">{t.blurb}</p>
        <p className="t-micro text-secondary"><span className="text-muted">People:</span> {names}</p>
      </div>
      <dl className="grid gap-2 border-y border-[var(--border-subtle)] py-4">
        <div className="flex justify-between"><dt className="t-micro text-secondary">{t.name}</dt><dd className="t-data">{tierPrice(co.tier)}</dd></div>
        <div className="flex justify-between"><dt className="t-micro text-secondary">GST</dt><dd className="t-micro text-secondary">included</dd></div>
        <div className="flex items-end justify-between pt-1">
          <dt className="font-bold">Total</dt>
          <dd aria-live="polite"><Odometer value={tierPrice(co.tier)} className="t-mono" style={{ fontSize: 32, fontWeight: 700, lineHeight: 1 }} /></dd>
        </div>
      </dl>
      <PayArea co={co} desktop sealPulse={sealPulse} />
      <p className="t-micro flex items-center gap-2 text-secondary"><Icon name="clock" size={16} className="text-trust-300" />Birth details auto-delete in 30 days</p>
    </section>
  );
}

export function DevPaySheet({ co }: { co: Checkout }) {
  return (
    <BottomSheet open={co.devOpen} onClose={co.devDismiss} title="DEV: simulate payment">
      <div className="grid gap-3 pb-2">
        <p className="t-micro rounded-[var(--radius-sm)] border border-[var(--warning-500)] p-3 text-warning-500">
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
