"use client";
/**
 * The pair paywall (docs/design-v4.md §4.7, docs/research/04-conversion.md §3–5). Plain and compliant: price shown
 * up front, one-time, no subscription, no auto-debit, no fake urgency or counters, and a plain decline path with no
 * roast voice. Match opens for BOTH people; the bundle adds both people's year ahead; split pay and "send them the pay
 * link" are first-class. Every amount comes from lib/pricing.ts; the server charges its own price anyway.
 */
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { useEffect, useId, useState } from "react";
import { Btn, Caption, Title } from "@/components/film";
import { toast } from "@/components/ds";
import { track } from "@/lib/analytics";
import { BUNDLE_SEPARATE_PAISE, PRICE_TEXT, rupees, SPLIT_SOLD, TIERS } from "@/lib/pricing";
import { SUBJECTS, SUBJECT_ORDER } from "@/lib/copy/pair-marks";
import { COPY, type Pay } from "./usePay";
import { PayTrust, SealedScore } from "./PayParts";
import { LockedSealButton } from "./LockedSeal";
import "./pay.css";

/* The question each koota answers (plain words). The marks stay sealed: nothing here depends on this pair. */
const ASKS: Record<string, string> = {
  varna: "Same attitude to work and duty?", vashya: "Who pulls, who follows?", tara: "Is your timing lucky together?",
  yoni: "Do your instincts click?", graha_maitri: "Do you think alike?", gana: "Do your tempers mix?",
  bhakoot: "Do your plans pull the same way?", nadi: "Are your energy types different enough?",
};
/* What the payment opens: the report's real chapters, in order (Marksheet.tsx). `t` = the AI teaser line for it. */
const CHAPTERS: { title: string; sub: string; t?: string }[] = [
  { title: "Guna Marksheet", sub: "Your score out of 36, and every one of the 8 marks explained in plain English" },
  { title: "Doshas, explained plainly", sub: "Mangal Dosh checked both ways, Nadi and Bhakoot, and any cancellations" },
  { title: "Chemistry", sub: "Who pulls whom, from both charts" },
  { title: "Communication", sub: "How you two text, talk and argue" },
  { title: "Fights", sub: "What starts them and how they play out", t: "fight_trigger" },
  { title: "Red flags + fixes", sub: "Ranked, each with a kind fix", t: "red_flag_ranking" },
  { title: "Survival tips", sub: "Habits that fit your two charts", t: "survival_tip" },
  { title: "Plans together", sub: "Spending styles and planning, from the charts" },
  { title: "The next 12 months", sub: "Both of your running dashas and when they change" },
  { title: "Verdict", sub: "The whole match in one honest paragraph" },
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

export function Paywall({ checkId, names, pay, viaLink, bundleOk = false, teasers = [] }: {
  checkId: string; names: [string, string]; pay: Pay; viaLink: boolean; bundleOk?: boolean; teasers?: { id: string; title: string }[];
}) {
  const [tier, setTier] = useState<"match" | "bundle">("match");
  const [later, setLater] = useState(false);
  const [useCredit, setUseCredit] = useState(true);
  const [recheck, setRecheck] = useState<null | "busy" | "still" | "wait">(null);
  const gid = useId();
  const st = pay.state;
  const half = pay.phase === "half" || (st?.split.next != null && !st.unlocked);
  const credits = st?.credits ?? 0;
  // the tap answers at once, even while the sign-up check before paying is still resolving
  const [tapped, setTapped] = useState(false);
  const busy = tapped || ["creating", "open", "verifying"].includes(pay.phase);
  const opening = tapped || pay.phase === "creating";
  const go = (k: Parameters<Pay["pay"]>[0]) => { setTapped(true); void Promise.resolve(pay.pay(k)).finally(() => setTapped(false)); };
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
  const save = BUNDLE_SEPARATE_PAISE - TIERS.bundle.paise;
  return (
    <section id="paywall" className="pw" aria-labelledby={`${gid}-h`} data-paywall>
      <div className="pw-hero">
        <LockedSealButton module="match" sku="match_detail" section="match_score" price={PRICE_TEXT.match} target="paywall" className="pw-sealbtn"
          label={`Unlock the Guna Milan score out of 36 for ${PRICE_TEXT.match}`}><SealedScore names={names} /></LockedSealButton>
        <div className="pw-hero__t">
          <Caption>The full match · opens for both of you</Caption>
          <Title as="h2" size="m" className="pw-title"><span id={`${gid}-h`}>{half ? <>Half is paid. <em>One half to go.</em></> : <>Open the <em>seal.</em></>}</span></Title>
          {!half && <p className="pw-lede">Your exact score out of 36 and the full Guna Marksheet, worked out from both kundlis.</p>}
        </div>
      </div>

      {viaLink && !half && <p className="pw-note">{names[0]} sent you this link. Anyone can pay, and it opens for both of you.</p>}
      {half && otherHalf != null && (
        <p className="pw-note">One half of the split is in. {rupees(otherHalf)} opens the full match for both {names[0]} and {names[1]}. Pay it here, or send the link.</p>
      )}

      {!half && (
        <div className="pw-inside">
          <p className="pw-inside__h"><span>Inside the marksheet</span><span>8 kootas · 36 gunas</span></p>
          <ul className="pw-kootas">
            {SUBJECT_ORDER.map((k, i) => (
              <li key={k} style={{ ["--i" as string]: i }}>
                <b>{SUBJECTS[k].subject}</b><span>{SUBJECTS[k].sanskrit}</span>
                <span className="pw-kootas__ask">{ASKS[k]}</span>
                <LockedSealButton module="match" sku="match_detail" section={`koota_${k}`} price={PRICE_TEXT.match} target="paywall" className="pw-kootas__mark"
                  label={`Unlock the ${SUBJECTS[k].subject} mark for ${PRICE_TEXT.match}`}><i aria-hidden="true" />Sealed</LockedSealButton>
              </li>
            ))}
          </ul>
          <p className="pw-inside__h"><span>Chapters in the full report</span><span>for both of you</span></p>
          <ol className="pw-chapters">
            {CHAPTERS.map((c) => {
              const t = c.t ? teasers.find((x) => x.id === c.t)?.title : undefined;
              return <li key={c.title}><b>{c.title}</b><span>{c.sub}</span>{t && t.toLowerCase() !== c.title.toLowerCase() && <em>“{t}”</em>}</li>;
            })}
          </ol>
        </div>
      )}

      {half && otherHalf != null ? (
        <div className="pw-actions">
          <Btn block className="pw-cta" glyph="→" busy={busy} onClick={() => go({ tier: "match", split: true })}>{opening ? "Opening UPI…" : <>Pay the other half · {rupees(otherHalf)}</>}</Btn>
          <PayTrust opened={null} />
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
            {(bundleOk && TIERS.bundle.sold ? (["match", "bundle"] as const) : (["match"] as const)).map((t) => (
              <label key={t} className={`pw-opt pw-opt--${t}${tier === t ? " is-on" : ""}`}>
                {t === "bundle" && save > 0 && <span className="pw-opt__badge">Best value · save {rupees(save)}</span>}
                <input type="radio" name={`${gid}-tier`} value={t} checked={tier === t}
                  onChange={() => { setTier(t); track("tier_select", { tier: t }, checkId); }} />
                <span className="pw-opt__name">{t === "match" ? "Full match" : "Full match + both years ahead"}</span>
                <span className="pw-opt__price">{t === "bundle" && <s className="pw-opt__was" aria-label={`${PRICE_TEXT.bundleSeparate} if bought separately`}>{PRICE_TEXT.bundleSeparate}</s>}{rupees(TIERS[t].paise)}</span>
                <span className="pw-opt__sub">{t === "match" ? "Score, marksheet and report · opens for both of you" : "Everything in the match, plus each person's full year ahead (all 12 months)"}</span>
              </label>
            ))}
          </fieldset>
          <Btn id="pay-btn" data-pay-cta className="pw-cta" block glyph="→" busy={busy} onClick={() => go({ tier })}>
            {opening ? "Opening UPI…" : <>Open the seal · {rupees(TIERS[tier].paise)}</>}
          </Btn>
          <PayTrust opened={st?.opened ?? null} />
          {tier === "match" && (
            <div className="pw-alt">
              {SPLIT_SOLD && (
                <Btn variant="line" disabled={busy} onClick={() => { track("split_select", {}, checkId); go({ tier: "match", split: true }); }}>
                  Split it {PRICE_TEXT.split[0]} / {PRICE_TEXT.split[1]}
                </Btn>
              )}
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
      <p className="pw-fine pw-refund">Opens instantly, so no refunds once unlocked. Charged and it didn&apos;t open? <a href="/refunds">We put it right</a>.</p>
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
      <p className="pw-pack__line"><span className="f-title f-title--s">3 matches · {PRICE_TEXT.pack3}</span> <span className="pw-fine">({PRICE_TEXT.pack3Each} each instead of {PRICE_TEXT.match})</span></p>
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
