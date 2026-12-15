"use client";
/**
 * The pair paywall (docs/design-v4.md §4.7, docs/research/04-conversion.md §3–5). Plain and compliant: price shown
 * up front, one-time, no subscription, no auto-debit, no fake urgency or counters, and a plain decline path with no
 * roast voice. Match opens for BOTH people; the bundle adds both people's 2027; split pay and "send them the pay
 * link" are first-class. Every amount comes from lib/pricing.ts; the server charges its own price anyway.
 */
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { useEffect, useId, useState } from "react";
import { Btn, Caption, Title } from "@/components/film";
import { toast } from "@/components/ds";
import { track } from "@/lib/analytics";
import { PRICE_TEXT, REFUND_POLICY_ENABLED, rupees, TIERS } from "@/lib/pricing";
import { COPY, type Pay } from "./usePay";
import "./pay.css";

const INCLUDED = [
  "The exact score, out of 36",
  "Guna Marksheet: all 8 kootas as subjects, with remarks",
  "Mangal Dosh, Nadi and Bhakoot, explained plainly",
  "Fights, red flags and survival tips",
  "The next 12 months for you two",
];

export function payLink(checkId: string) {
  return `${typeof location !== "undefined" ? location.origin : ""}/check/${checkId}?pay=1`;
}

async function sharePayLink(checkId: string, text: string) {
  const url = payLink(checkId);
  track("paylink_share", {}, checkId);
  const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
  if (nav.share) {
    try { await nav.share({ title: "AstroApocalypse", text, url }); return; } catch (e) { if ((e as Error)?.name === "AbortError") return; }
  }
  try { await navigator.clipboard.writeText(`${text} ${url}`); toast("Pay link copied. Anyone who opens it can pay.", { tone: "success" }); }
  catch { toast(url); }
}

export function Paywall({ checkId, names, pay, viaLink, bundleOk = false }: { checkId: string; names: [string, string]; pay: Pay; viaLink: boolean; bundleOk?: boolean }) {
  const [tier, setTier] = useState<"match" | "bundle">("match");
  const [later, setLater] = useState(false);
  const [useCredit, setUseCredit] = useState(true);
  const [recheck, setRecheck] = useState<null | "busy" | "still" | "wait">(null);
  const gid = useId();
  const st = pay.state;
  const half = pay.phase === "half" || (st?.split.next != null && !st.unlocked);
  const credits = st?.credits ?? 0;
  const busy = ["creating", "open", "verifying"].includes(pay.phase);
  const waiting = pay.phase === "pending" || pay.phase === "pending_long";

  useEffect(() => { if (viaLink) track("paylink_open", {}, checkId); }, [viaLink, checkId]);

  /* paywall_view: ≥ 50% visible for ≥ 500 ms, once */
  useEffect(() => {
    const el = document.getElementById("paywall");
    if (!el) return;
    let t = 0, sent = false;
    const io = new IntersectionObserver(([e]) => {
      clearTimeout(t);
      if (e.intersectionRatio >= 0.5 && !sent) t = window.setTimeout(() => { sent = true; track("paywall_view", { default_tier: "match", via_link: viaLink }, checkId); io.disconnect(); }, 500);
    }, { threshold: [0, 0.5] });
    io.observe(el);
    return () => { clearTimeout(t); io.disconnect(); };
  }, [checkId, viaLink]);

  const doRecheck = async () => {
    setRecheck("busy");
    const r = await pay.reconcile();
    setRecheck(r === "unlocked" || r === "settled" ? null : r === "wait" ? "wait" : "still");
  };

  if (later && !busy && !waiting) {
    return (
      <section id="paywall" className="pw pw--later" aria-label="Full match">
        <p className="pw-fine">Full match for both of you · {PRICE_TEXT.match} · one-time</p>
        <Btn variant="line" onClick={() => setLater(false)} glyph="→">Show the options</Btn>
      </section>
    );
  }

  const otherHalf = st?.split.nextPaise ?? null;
  return (
    <section id="paywall" className="pw" aria-labelledby={`${gid}-h`} data-paywall>
      <Caption>The full match · opens for both of you</Caption>
      <Title as="h2" size="m" className="pw-title"><span id={`${gid}-h`}>{half ? <>Half is paid. <em>One half to go.</em></> : <>Open the seal.</>}</span></Title>

      {viaLink && !half && <p className="pw-note">{names[0]} sent you this link. Anyone can pay, and it opens for both of you.</p>}
      {half && otherHalf != null && (
        <p className="pw-note">One half of the split is in. {rupees(otherHalf)} opens the full match for both {names[0]} and {names[1]}. Pay it here, or send the link.</p>
      )}

      {!half && (
        <ul className="pw-list">
          {INCLUDED.map((x) => <li key={x}>{x}</li>)}
        </ul>
      )}

      {half && otherHalf != null ? (
        <div className="pw-actions">
          <Btn block glyph="→" busy={busy} onClick={() => void pay.pay({ tier: "match", split: true })}>Pay the other half · {rupees(otherHalf)}</Btn>
          <p className="pw-fine">One-time. No subscription. No auto-debit.</p>
          <Btn variant="line" block onClick={() => void sharePayLink(checkId, `I paid my half of our kundli match. Your ${rupees(otherHalf)} opens it for both of us:`)}>Send them the pay link</Btn>
        </div>
      ) : credits > 0 && useCredit ? (
        <div className="pw-actions">
          <Btn block glyph="→" busy={busy} onClick={() => { track("credit_use_tap", {}, checkId); void pay.redeem(); }}>Use a match credit · {credits} left</Btn>
          <p className="pw-fine">From your 3-match pack on this device. Opens for both of you.</p>
          <Btn variant="text" onClick={() => setUseCredit(false)}>Pay instead</Btn>
        </div>
      ) : (
        <div className="pw-actions">
          <fieldset className="pw-opts">
            <legend className="sr-only">Choose what to open</legend>
            {(bundleOk ? (["match", "bundle"] as const) : (["match"] as const)).map((t) => (
              <label key={t} className={`pw-opt${tier === t ? " is-on" : ""}`}>
                <input type="radio" name={`${gid}-tier`} value={t} checked={tier === t}
                  onChange={() => { setTier(t); track("tier_select", { tier: t }, checkId); }} />
                <span className="pw-opt__name">{t === "match" ? "Full match" : "Full match + both 2027s"}</span>
                <span className="pw-opt__price">{rupees(TIERS[t].paise)}</span>
                <span className="pw-opt__sub">{t === "match" ? "Opens for both of you" : `Each person's full Your 2027 too · separately ${PRICE_TEXT.bundleSeparate}`}</span>
              </label>
            ))}
          </fieldset>
          <Btn id="pay-btn" block glyph="→" busy={busy} onClick={() => void pay.pay({ tier })}>Open it · {rupees(TIERS[tier].paise)}</Btn>
          <p className="pw-fine">One-time. No subscription. No auto-debit.</p>
          {tier === "match" && (
            <div className="pw-alt">
              <Btn variant="line" onClick={() => { track("split_select", {}, checkId); void pay.pay({ tier: "match", split: true }); }}>
                Split it {PRICE_TEXT.split[0]} / {PRICE_TEXT.split[1]}
              </Btn>
              <Btn variant="line" onClick={() => void sharePayLink(checkId, `Open our kundli match on AstroApocalypse (${PRICE_TEXT.match}, opens for both of us):`)}>
                Send them the pay link
              </Btn>
            </div>
          )}
        </div>
      )}

      <div className="pw-status" aria-live="polite">
        {waiting && (
          <div className="pw-wait">
            <p>{pay.phase === "pending" ? COPY.pending : COPY.pendingLong}</p>
            <Btn variant="line" busy={recheck === "busy"} onClick={() => void doRecheck()}>I paid, still locked</Btn>
            {recheck === "still" && <p className="pw-fine">Not confirmed yet. UPI can take a minute. We keep checking here, and you won&apos;t be charged twice.</p>}
            {recheck === "wait" && <p className="pw-fine">Checked just now. Give it a minute.</p>}
          </div>
        )}
        {pay.phase === "verifying" && <CosmicLoader kind="unlock" note="Your score opens for both of you." />}
        {(pay.phase === "failed" || pay.phase === "error") && pay.error && (
          <div className="pw-err" role="alert">
            <p>{pay.error}</p>
            <Btn variant="text" onClick={pay.reset}>Try again</Btn>
          </div>
        )}
        {pay.phase === "half" && pay.error && <p className="pw-fine">{pay.error}</p>}
      </div>

      {!half && !busy && !waiting && <Btn variant="text" className="pw-later" onClick={() => { setLater(true); track("paywall_decline", {}, checkId); }}>Not now</Btn>}
      {REFUND_POLICY_ENABLED && <p className="pw-fine pw-refund">Something wrong with your report? <a href="/refunds">Refunds within 24 hours</a>.</p>}
      <DevPay pay={pay} />
    </section>
  );
}

/** After the first purchase: the 3-match pack, plain and opt-in. */
export function PackOffer({ checkId, pay }: { checkId: string; pay: Pay }) {
  const credits = pay.state?.credits ?? 0;
  const busy = ["creating", "open", "verifying"].includes(pay.phase);
  return (
    <section className="pw pw--pack" aria-label="3-match pack">
      <Caption>Checking someone else next?</Caption>
      <p className="pw-pack__line"><span className="f-title f-title--s">3 matches · {PRICE_TEXT.pack3}</span> <span className="pw-fine">({PRICE_TEXT.pack3Each} each)</span></p>
      <p className="pw-fine">Use them any time on this device. Each one opens a full match for both people. One-time, no subscription.</p>
      {credits > 0
        ? <p className="pw-note">You have {credits} match credit{credits === 1 ? "" : "s"} on this device.</p>
        : <Btn variant="line" busy={busy} onClick={() => { track("pack_tap", {}, checkId); void pay.pay({ pack: true }); }} glyph="→">Get the 3-match pack</Btn>}
      {(pay.phase === "failed" || pay.phase === "error") && pay.error && <p className="pw-fine" role="alert">{pay.error}</p>}
      <DevPay pay={pay} />
    </section>
  );
}

/** MOCK_PAYMENTS dev sheet (local only: the server refuses mock orders in production). */
function DevPay({ pay }: { pay: Pay }) {
  if (!pay.dev) return null;
  return (
    <div className="pw-dev" role="dialog" aria-label="Test payment">
      <Caption tone="sindoor">Test mode · no real money</Caption>
      <p className="pw-dev__amt">{rupees(pay.dev.amount)}{pay.dev.split ? ` · part ${pay.dev.split} of 2` : ""}</p>
      <div className="pw-dev__row">
        <Btn onClick={() => void pay.devAct("success")}>Pay (success)</Btn>
        <Btn variant="line" onClick={() => void pay.devAct("pending")}>UPI pending</Btn>
        <Btn variant="line" onClick={() => void pay.devAct("fail")}>Fail</Btn>
        <Btn variant="text" onClick={() => void pay.devAct("cancel")}>Cancel</Btn>
      </div>
    </div>
  );
}
