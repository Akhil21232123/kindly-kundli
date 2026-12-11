"use client";
/**
 * /check/[id]: free result → paywall → checkout → celebration → report, in place.
 * Mobile: single column (PRD 01 §3.5.4–3.5.5) + sticky bar states (§4.3). Desktop ≥ 1024: two columns, left steps
 * ①②③ and a sticky order summary at top 96px (PRD 02 §5.1–5.2), keys 1/2/3 pick a tier, header CTA (§4.2) and exit
 * intent (§4.5). Renders instantly from the client cache when arriving from the check form.
 */
import { useParams } from "next/navigation";
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import {
  Button, Icon, Mascot, Skeleton, SkeletonText, StickyBar, toast, useHeaderCta, useIsDesktop, useOverlayOpen, useReducedMotion,
  BottomSheet, type MascotHandle,
} from "@/components/ds";
import { track } from "@/lib/analytics";
import { tierPrice, type TierId } from "@/lib/pricing";
import { ExitIntent } from "./ExitIntent";
import { article, cacheResult, cachedResult, RELS, saveLocalCheck, type FreeResult, type ReportReady } from "./lib";
import { DevPaySheet, OrderSummary, PayArea, PricingBlock, shortPayLabel, TierCards } from "./Pricing";
import { ReportView } from "./Report";
import { CrossSell, Disclaimer, LockedPreview, LockedTeasers, ResultCard, Roasts, StepTitle } from "./ResultParts";
import { SaveInline, SaveSheet, SharePanel } from "./Share";
import { useCheckout, type Checkout } from "./useCheckout";
import { preloadRazorpay } from "./razorpay";
import "./check.css";

const StoryMode = lazy(() => import("./StoryMode"));

export function ResultSkeleton() {
  return (
    <div className="ck-page space-y-6" aria-busy="true" aria-label="Loading your result">
      <div className="space-y-2"><Skeleton width={120} height={12} /><Skeleton width="60%" height={32} /></div>
      <div className="grid justify-items-center gap-4">
        <Skeleton width={300} height={400} radius={24} />
      </div>
      <div className="grid gap-3 desk:grid-cols-2">
        <div className="ck-panel space-y-3"><Skeleton width="40%" height={18} /><SkeletonText lines={3} /></div>
        <div className="ck-panel space-y-3"><Skeleton width="40%" height={18} /><SkeletonText lines={3} /></div>
      </div>
    </div>
  );
}

export function CheckResult() {
  const { id } = useParams<{ id: string }>();
  const [r, setR] = useState<FreeResult | null>(() => cachedResult(id));
  const [status, setStatus] = useState<"loading" | "ok" | "notfound" | "error">(r ? "ok" : "loading");
  const [n, setN] = useState(0);

  useEffect(() => {
    try { if (new URLSearchParams(location.search).get("auth") === "failed") toast("Sign-in didn't go through — try again", { tone: "error" }); } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    const c = cachedResult(id);
    if (c) { setR(c); setStatus("ok"); return; }
    let alive = true;
    setStatus("loading");
    fetch(`/api/check/${encodeURIComponent(id)}`, { cache: "no-store" })
      .then(async (res) => {
        if (!alive) return;
        if (res.status === 404) { setStatus("notfound"); return; }
        if (!res.ok) { setStatus("error"); return; }
        const j = (await res.json()) as FreeResult;
        cacheResult(j); saveLocalCheck(j);
        setR(j); setStatus("ok");
      })
      .catch(() => alive && setStatus("error"));
    return () => { alive = false; };
  }, [id, n]);

  if (status === "loading" || (status === "ok" && !r)) return <ResultSkeleton />;
  if (status === "notfound") {
    return (
      <div className="ck-page grid justify-items-center gap-4 py-12 text-center">
        <Mascot pose="lost" size={200} animated={false} decorative />
        <h1 className="t-h2">We can&apos;t find this check</h1>
        <p className="t-body text-secondary">It may have been deleted, or the birth details auto-deleted after 30 days.</p>
        <Button href="/#check" variant="primary">Start a new check →</Button>
      </div>
    );
  }
  if (status === "error") {
    return (
      <div className="ck-page grid justify-items-center gap-4 py-12 text-center" role="alert">
        <Mascot pose="error" size={120} animated={false} decorative />
        <h1 className="t-h3">The stars timed out. Your result is safe.</h1>
        <Button variant="primary" iconRight="refresh" onClick={() => setN((x) => x + 1)}>Retry</Button>
      </div>
    );
  }
  return <ResultView key={r!.id} r={r!} />;
}

/* ---------- helpers ---------- */
type Pos = "in" | "above" | "below" | "none";
function usePosition(selector: string, threshold = 0.5, dep: unknown = 0): Pos {
  const [pos, setPos] = useState<Pos>("none");
  useEffect(() => {
    const el = document.querySelector(selector);
    if (!el) { setPos("none"); return; }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && e.intersectionRatio >= threshold - 0.001) setPos("in");
      else setPos(e.boundingClientRect.top < 0 ? "above" : "below");
    }, { threshold: [0, threshold, 1] });
    io.observe(el);
    return () => io.disconnect();
  }, [selector, threshold, dep]);
  return pos;
}

const scrollToEl = (sel: string, block: ScrollLogicalPosition = "center") => {
  const el = document.querySelector<HTMLElement>(sel);
  el?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block });
  return el;
};

function ResultView({ r }: { r: FreeResult }) {
  const desk = useIsDesktop();
  const rm = useReducedMotion();
  const overlay = useOverlayOpen();
  const [unlocked, setUnlocked] = useState<TierId | null>(r.unlocked);
  const [report, setReport] = useState<ReportReady | null>(null);
  const [celebrating, setCelebrating] = useState(false);
  const [glow, setGlow] = useState(false);
  const [story, setStory] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const mascotRef = useRef<MascotHandle>(null);
  const reportRef = useRef<HTMLElement | null>(null);
  const headRef = useRef<HTMLHeadingElement>(null);
  const celebrateTimer = useRef(0);
  const names = `${r.people[0].label} × ${r.people[1].label}`;
  const d = r.score.firstDigit;

  const endCelebration = useCallback(() => {
    if (!celebrateTimer.current) return;
    clearTimeout(celebrateTimer.current);
    celebrateTimer.current = 0;
    setCelebrating(false);
    setGlow(false);
    coRef.current?.toReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onPaid = useCallback((t: TierId, already: boolean) => {
    setUnlocked(t);
    setReport(null);
    if (already) {
      toast("Already unlocked — view report", { tone: "trust", icon: "unlock" });
      coRef.current?.toReport();
      requestAnimationFrame(() => scrollToEl("#report", "start"));
      return;
    }
    setCelebrating(true);
    setGlow(true);
    requestAnimationFrame(() => {
      const el = document.getElementById("report");
      el?.scrollIntoView({ behavior: rm ? "auto" : "smooth", block: "start" });
      requestAnimationFrame(() => mascotRef.current?.celebrate());
      document.getElementById("report-h")?.focus({ preventScroll: true });
    });
    celebrateTimer.current = window.setTimeout(() => endCelebration(), rm ? 150 : 1600);
  }, [endCelebration, rm]);

  const co = useCheckout({ checkId: r.id, unlocked: r.unlocked, desktop: desk, names, onPaid });
  const coRef = useRef<Checkout | null>(null);
  useEffect(() => { coRef.current = co; });

  /* free_result_view once per check per session; focus the result heading (PRD 01 §6.6) */
  useEffect(() => {
    headRef.current?.focus({ preventScroll: true });
    const k = `aa_frv_${r.id}`;
    try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, "1"); } catch { /* ignore */ }
    track("free_result_view", { score_first_digit: Number(d) }, r.id);
  }, [r.id, d]);

  /* report polling (status "generating" → poll ~1s) */
  useEffect(() => {
    if (!unlocked) return;
    let alive = true, tries = 0, timer = 0;
    const load = async () => {
      try {
        const res = await fetch(`/api/check/${r.id}/report`, { cache: "no-store" });
        if (!alive) return;
        if (res.status === 402) { if (tries++ < 15) timer = window.setTimeout(load, 1000); return; }
        const j = await res.json();
        if (j.status === "ready") { if (alive) setReport(j as ReportReady); return; }
        timer = window.setTimeout(load, j.retryAfterMs ?? 1000);
      } catch { timer = window.setTimeout(load, 2000); }
    };
    void load();
    return () => { alive = false; clearTimeout(timer); };
  }, [unlocked, r.id]);

  /* paywall_view: pricing ≥ 50% visible for ≥ 500ms, once */
  useEffect(() => {
    if (unlocked) return;
    const el = document.querySelector("[data-paywall]");
    if (!el) return;
    let t = 0, sent = false;
    const io = new IntersectionObserver(([e]) => {
      clearTimeout(t);
      if (e.intersectionRatio >= 0.5 && !sent) t = window.setTimeout(() => { sent = true; track("paywall_view", { default_tier: "match" }, r.id); io.disconnect(); }, 500);
    }, { threshold: [0, 0.5] });
    io.observe(el);
    const pre = new IntersectionObserver(([e]) => { if (e.isIntersecting) { preloadRazorpay(); pre.disconnect(); } }, { rootMargin: "400px" });
    pre.observe(el);
    return () => { clearTimeout(t); io.disconnect(); pre.disconnect(); };
  }, [unlocked, desk, r.id]);

  /* desktop keys 1/2/3 select tiers when no input is focused (PRD 02 §5.5) */
  useEffect(() => {
    if (!desk || unlocked) return;
    const k = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || overlay) return;
      const a = document.activeElement as HTMLElement | null;
      if (a && (a.tagName === "INPUT" && (a as HTMLInputElement).type !== "radio" || a.tagName === "TEXTAREA" || a.isContentEditable)) return;
      const t = ({ "1": "single", "2": "match", "3": "squad" } as Record<string, TierId>)[e.key];
      if (t && (co.state === "PAYWALL" || co.state === "ORDER_ERROR" || co.state === "FAILED")) co.setTier(t);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [desk, unlocked, overlay, co]);

  /* desktop header CTA (PRD 02 §4.2): payment surface visible while unpaid → hidden; paid → "View my report" */
  useHeaderCta(desk && unlocked && !celebrating ? { label: "View my report", variant: "secondary", onClick: () => { track("header_cta_tap", {}); scrollToEl("#report", "start"); } } : null);

  const exact = report?.score ? Math.round(report.score.value) : null;
  const payBusy = ["ORDER_CREATING", "RZP_OPEN", "UPI_PENDING", "PENDING_LONG", "VERIFYING", "PAID"].includes(co.state);
  const freeLine = "The other digit is locked. The drama isn't.";
  const returnTo = `/check/${r.id}`;
  const heading = (
    <div className="mb-6 space-y-1">
      <p className="t-kicker flex items-center gap-2"><Icon name={RELS[r.relationship].icon} size={14} />{RELS[r.relationship].kicker}</p>
      <h1 ref={headRef} tabIndex={-1} className="t-h2 outline-none">{names}</h1>
    </div>
  );

  const reportBlock = unlocked && (
    <ReportView r={r} report={report} mascotRef={mascotRef} desktop={desk} glow={glow} onStory={() => setStory(true)}
      onSkip={() => { if (celebrating) endCelebration(); }}>
      {unlocked === "single" && <Upsell co={co} desktop={desk} />}
      {report?.squad && <SquadCard squad={report.squad} />}
    </ReportView>
  );

  const storyEl = story && report && (
    <Suspense fallback={null}><StoryMode r={r} report={report} onClose={() => setStory(false)} /></Suspense>
  );

  const common = (
    <>
      <DevPaySheet co={co} />
      {storyEl}
      <ExitIntent enabled={!unlocked && !payBusy} checkId={r.id}
        title={<>Your score starts with {article(d)} <span className="t-mono text-lime-400">{d}</span>. It&apos;ll be here in My checks.</>}
        primary={`Unlock for ${tierPrice(co.tier)}`} onPrimary={() => void co.pay()}
        secondary="Save it for later" onSecondary={() => toast("Saved to My checks on this device.", { tone: "success" })} />
    </>
  );

  if (desk) {
    return (
      <div className="ck-page">
        {heading}
        <div className="ck-grid">
          <div className="min-w-0 space-y-8">
            <section aria-labelledby="st1" className="ck-panel">
              <StepTitle n={1} id="st1">Your free result</StepTitle>
              <div className="grid grid-cols-[300px_minmax(0,1fr)] items-start gap-8">
                <ResultCard r={r} desktop line={report?.verdict || freeLine} scoreText={exact != null ? String(exact) : undefined} />
                <div className="space-y-3"><RoastsStack r={r} /></div>
              </div>
            </section>
            {!unlocked ? (
              <>
                <section aria-labelledby="st2" className="ck-panel">
                  <StepTitle n={2} id="st2">Locked preview of the full report</StepTitle>
                  <LockedPreview r={r} />
                </section>
                <section aria-labelledby="st3" className="ck-panel ck-trust" data-paywall>
                  <StepTitle n={3} id="st3">Choose your unlock</StepTitle>
                  <p className="t-h3 mb-5" style={{ fontSize: 24 }}>
                    Your score starts with {article(d)} <span className="t-mono text-lime-400">{d}</span>. Unlock the other digit and everything behind it.
                  </p>
                  <TierCards co={co} idPrefix="d" firstName={r.people[0].label} />
                </section>
              </>
            ) : reportBlock}
          </div>
          <aside className="ck-aside space-y-6">
            {!unlocked ? <OrderSummary r={r} co={co} /> : (
              <section className="ck-panel space-y-6" aria-labelledby="ss-h">
                <h2 id="ss-h" className="t-h4" style={{ fontSize: 20 }}>Share &amp; save</h2>
                <SharePanel r={r} exact={exact} surface="report" />
                <SaveInline returnTo={returnTo} />
                <CrossSell post title="Next up" />
              </section>
            )}
          </aside>
        </div>
        {!unlocked && <div className="mt-16"><CrossSell /></div>}
        <div className="mt-10"><Disclaimer /></div>
        {common}
      </div>
    );
  }

  return (
    <div className="ck-page space-y-6">
      {heading}
      <ResultCard r={r} desktop={false} line={report?.verdict || freeLine} scoreText={exact != null ? String(exact) : undefined} />
      <Roasts r={r} />
      {!unlocked ? (
        <>
          <LockedTeasers r={r} />
          <div data-paywall><PricingBlock r={r} co={co} desktop={false} /></div>
          <CrossSell />
        </>
      ) : (
        <>
          {reportBlock}
          <section aria-label="Share" className="space-y-3">
            <h2 className="t-h4">Share it before you text back</h2>
            <SharePanel r={r} exact={exact} surface="report" primary />
          </section>
          <CrossSell post title="Next up" />
          <SaveSheet enabled={!!report && !celebrating} returnTo={returnTo} reportRef={reportRef} />
        </>
      )}
      {!unlocked && <Disclaimer />}
      <ResultStickyBar co={co} unlocked={unlocked} celebrating={celebrating} onShare={() => setShareOpen(true)} />
      <BottomSheet open={shareOpen} onClose={() => setShareOpen(false)} title="Share your result">
        <div className="pb-2"><SharePanel r={r} exact={exact} surface="sticky" /></div>
      </BottomSheet>
      {common}
      <ReportRefSetter target={reportRef} />
    </div>
  );
}

/** Keeps a ref to #report for the save-sheet scroll trigger. */
function ReportRefSetter({ target }: { target: React.RefObject<HTMLElement | null> }) {
  useEffect(() => {
    const set = () => { target.current = document.getElementById("report"); };
    set();
    const mo = new MutationObserver(set);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, [target]);
  return null;
}

function RoastsStack({ r }: { r: FreeResult }) {
  return <div className="[&>div]:grid-cols-1"><Roasts r={r} /></div>;
}

function Upsell({ co, desktop }: { co: Checkout; desktop: boolean }) {
  useEffect(() => { co.setTier("match", true); }, [co]);
  return (
    <section className="ck-panel ck-trust space-y-4" aria-labelledby="up-h">
      <h3 id="up-h" className="t-h3">Now see how you two match</h3>
      <p className="t-body text-secondary">Exact score, all 8 kootas, fights, red flags and survival tips, for {tierPrice("match")}.</p>
      <PayArea co={co} desktop={desktop} />
    </section>
  );
}

function SquadCard({ squad }: { squad: NonNullable<ReportReady["squad"]> }) {
  const url = squad.inviteUrl.startsWith("http") ? squad.inviteUrl : `${typeof location !== "undefined" ? location.origin : ""}${squad.inviteUrl}`;
  const members = squad.members ?? 0;
  const max = (squad as { max?: number }).max ?? 3;
  return (
    <section className="ck-panel space-y-4" aria-labelledby="sq-h">
      <div className="flex items-center justify-between gap-3">
        <h3 id="sq-h" className="t-h3 flex items-center gap-2"><Icon name="bestie" size={22} className="text-lime-400" />Your squad</h3>
        <span className="ck-pill ck-pill--lime t-mono">{members}/{max} joined</span>
      </div>
      <p className="t-body text-secondary">Send the invite. When everyone&apos;s in, we find the glue and the chaos agent.</p>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" block iconLeft="whatsapp" href={`https://wa.me/?text=${encodeURIComponent(`Join our squad check on AstroApocalypse: ${url}`)}`} target="_blank" rel="noopener noreferrer"
          onClick={() => track("share_click", { surface: "squad", channel: "whatsapp" })}>Invite on WhatsApp</Button>
        <Button variant="secondary" block iconLeft="copy" onClick={async () => {
          track("share_click", { surface: "squad", channel: "copy" });
          try { await navigator.clipboard.writeText(url); toast("Invite link copied.", { tone: "success" }); } catch { toast(url); }
        }}>Copy invite link</Button>
      </div>
    </section>
  );
}

/* ---------- mobile sticky bar on the result (PRD 01 §4.3) ---------- */
function ResultStickyBar({ co, unlocked, celebrating, onShare }: { co: Checkout; unlocked: TierId | null; celebrating: boolean; onShare: () => void }) {
  const pay = usePosition("#pay-btn", 0.5, `${co.state}-${!!unlocked}`);
  const block = usePosition("#pricing-block", 0.25, `${co.state}-${!!unlocked}`);
  const share = usePosition("#share-primary", 0.5, `${!!unlocked}`);
  let visible = true, label = "See my full score →", state = "unlock", loading = false, tone: "primary" | "pay" = "primary";
  let action = () => { scrollToEl("#pay-btn") ?? scrollToEl("#pricing-block"); };
  if (unlocked) {
    visible = !celebrating && share !== "in";
    label = "Share my result →";
    action = onShare;
  } else if (["UPI_PENDING", "PENDING_LONG", "VERIFYING", "FAILED", "ORDER_ERROR"].includes(co.state)) {
    visible = block !== "in";
    label = co.state === "FAILED" || co.state === "ORDER_ERROR" ? "Try again →" : "Waiting for your UPI app…";
    loading = co.state === "VERIFYING";
    tone = "pay";
    action = () => { scrollToEl("#pricing-block"); };
  } else if (pay === "in") {
    visible = false;
  } else if (pay === "above") {
    label = shortPayLabel(co.tier);
    loading = co.state === "ORDER_CREATING";
    tone = "pay";
    action = () => void co.pay();
  }
  return (
    <StickyBar visible={visible} label={label} loading={loading} variant={tone}
      onClick={() => { track("sticky_cta_tap", { bar_state: state }); action(); }} />
  );
}

export default CheckResult;
