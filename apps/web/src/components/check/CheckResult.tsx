"use client";
/**
 * /check/[id]: free result (a v3 "report cover") → paywall → checkout → unseal → report, in place.
 * Mobile: single column (PRD 01 §3.5.4–3.5.5) + sticky bar states (§4.3). Desktop ≥ 1024: 12-column grid, the cover
 * and § sections in cols 1–7 and a sticky order summary in cols 9–12 at top 80px (PRD 02 §5.1–5.2), keys 1/2/3 pick
 * a tier, header CTA (§4.2) and exit intent (§4.5). Renders instantly from the client cache when arriving from the
 * check form. Before payment no part of the score exists in the page: the score is a redaction block. On payment
 * the blind opens and the split-flap lands on the real score (design v3 §7.5), then the report sections draw in.
 */
import { useParams } from "next/navigation";
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { BottomSheet, Button, StickyBar, toast, useHeaderCta, useIsDesktop, useOverlayOpen, useReducedMotion } from "@/components/ds";
import { track } from "@/lib/analytics";
import { tierPrice, TIERS, type TierId } from "@/lib/pricing";
import { ExitIntent } from "./ExitIntent";
import { cacheResult, cachedResult, saveLocalCheck, type FreeResult, type ReportReady } from "./lib";
import { DevPaySheet, OrderSummary, PayArea, PricingBlock, shortPayLabel, TierCards } from "./Pricing";
import { ReportView } from "./Report";
import { Charts, CrossSell, Disclaimer, FactsTable, Findings, HeadStrip, Names, ScorePanel, Sec, SealedRows } from "./ResultParts";
import { SaveInline, SaveSheet, SharePanel } from "./Share";
import { useCheckout, type Checkout } from "./useCheckout";
import { preloadRazorpay } from "./razorpay";
import "./check.css";

const StoryMode = lazy(() => import("./StoryMode"));

export function ResultSkeleton() {
  return (
    <div className="ck-page" aria-busy="true" aria-label="Loading your result">
      <div className="ck-cover">
        <div className="ck-headstrip"><span>Check № ········ · loading</span><span>Sealed</span></div>
        <span className="ck-skel" style={{ height: 52, width: "62%", marginTop: 20 }} />
        <span className="ck-skel" style={{ height: 52, width: "48%", marginTop: 8 }} />
        <div className="ck-sec"><div className="ck-sech"><span>§ 01 — Chart facts</span><span>Tab. 01</span></div>
          {[0, 1, 2, 3, 4].map((i) => <span key={i} className="ck-skel" style={{ height: 14, marginTop: 14, width: `${90 - i * 7}%` }} />)}
        </div>
      </div>
    </div>
  );
}

function StatusPage({ title, line, children }: { title: string; line: string; children: React.ReactNode }) {
  return (
    <div className="ck-page">
      <div className="ck-cover">
        <div className="ck-headstrip"><span>{line}</span><span>Status</span></div>
        <h1 className="ck-names" style={{ fontSize: "clamp(40px, 10vw, 72px)" }}>{title}</h1>
        {children}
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
      <StatusPage title="We can't find this check" line="ERR 404 · Check not found">
        <p className="ck-sub" style={{ margin: "8px 0 24px", maxWidth: "52ch" }}>It may have been deleted, or the birth details auto-deleted after 30 days.</p>
        <Button href="/#check" variant="primary">Start a new check →</Button>
      </StatusPage>
    );
  }
  if (status === "error") {
    return (
      <StatusPage title="The stars timed out" line="ERR · Network">
        <p className="ck-sub" role="alert" style={{ margin: "8px 0 24px" }}>Your result is safe. Try again.</p>
        <Button variant="primary" iconRight="refresh" onClick={() => setN((x) => x + 1)}>Retry</Button>
      </StatusPage>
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
  const [story, setStory] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const reportRef = useRef<HTMLElement | null>(null);
  const headRef = useRef<HTMLHeadingElement>(null);
  const celebrateTimer = useRef(0);
  const names = `${r.people[0].label} × ${r.people[1].label}`;

  const endCelebration = useCallback(() => {
    if (!celebrateTimer.current) return;
    clearTimeout(celebrateTimer.current);
    celebrateTimer.current = 0;
    setCelebrating(false);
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
    // the payoff: bring the sealed score into view; the blind opens as soon as the report (with the score) lands
    requestAnimationFrame(() => {
      if (t === "single") scrollToEl("#report", "start");
      else scrollToEl("#score-panel", "center");
      document.getElementById("report-h")?.focus({ preventScroll: true });
    });
    celebrateTimer.current = window.setTimeout(() => endCelebration(), rm ? 150 : 2400);
  }, [endCelebration, rm]);

  const co = useCheckout({ checkId: r.id, unlocked: r.unlocked, desktop: desk, names, onPaid });
  const coRef = useRef<Checkout | null>(null);
  useEffect(() => { coRef.current = co; });

  /* free_result_view once per check per session; focus the result heading (PRD 01 §6.6) */
  useEffect(() => {
    headRef.current?.focus({ preventScroll: true });
    const k = `aa_frv_${r.id}`;
    try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, "1"); } catch { /* ignore */ }
    track("free_result_view", { relationship: r.relationship, time_unknown: r.timeUnknown }, r.id);
  }, [r.id, r.relationship, r.timeUnknown]);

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
  const returnTo = `/check/${r.id}`;
  const tierName = unlocked ? TIERS[unlocked].name : null;

  const cover = (
    <>
      <div className="ck-sec ck-sec--first">
        <ScorePanel r={r} value={exact} guna={report?.score?.guna ?? null} single={unlocked === "single"} verdict={report?.verdict} />
      </div>
      <Sec label="§ 01 — Chart facts" right="Tab. 01 · Sidereal, Lahiri">
        <FactsTable r={r} />
      </Sec>
      <Sec label="Fig. 02 — Birth charts, North-Indian" right="Whole sign">
        <Charts r={r} />
      </Sec>
      <Sec label="§ 02 — Findings" right={`F-01–F-${String(r.roasts.length).padStart(2, "0")} · free`}>
        <Findings r={r} />
      </Sec>
    </>
  );

  const reportBlock = unlocked && (
    <ReportView r={r} report={report} desktop={desk} onStory={() => setStory(true)}
      onSkip={() => { if (celebrating) endCelebration(); }} startAt={r.roasts.length + 1}>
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
        title="Your score is computed and sealed. It'll be here in My checks."
        primary={`Unlock for ${tierPrice(co.tier)}`} onPrimary={() => void co.pay()}
        secondary="Save it for later" onSecondary={() => toast("Saved to My checks on this device.", { tone: "success" })} />
    </>
  );

  const head = (
    <div className="ck-cover">
      <HeadStrip r={r} tier={tierName} />
      <div className="ck-coverrow">
        <Names r={r} headRef={headRef} />
        <dl className="ck-coverspec" aria-label="How this was computed">
          <div><dt>Engine</dt><dd>Swiss Ephemeris</dd></div>
          <div><dt>Zodiac</dt><dd>Sidereal · Lahiri</dd></div>
          <div><dt>Matching</dt><dd>Ashtakoota · 36 pt</dd></div>
          <div><dt>Score</dt><dd>{exact != null ? "Unsealed" : unlocked === "single" ? "Sealed · own chart open" : "Sealed"}</dd></div>
        </dl>
      </div>
    </div>
  );

  if (desk) {
    return (
      <div className="ck-page">
        {head}
        <div className="ck-grid">
          <div className="ck-main">
            {cover}
            {!unlocked ? (
              <>
                <Sec label="Tab. 02 — Sealed in the full report" right={`${8 + r.teasers.length} rows`}>
                  <SealedRows r={r} />
                </Sec>
                <section className="ck-sec" aria-labelledby="st3" data-paywall>
                  <div className="ck-sech"><h2 id="st3">§ 03 — Choose your unlock</h2><span>Keys 1 · 2 · 3</span></div>
                  <p className="ck-title">Unseal the score and everything behind it.</p>
                  <TierCards co={co} idPrefix="d" firstName={r.people[0].label} />
                </section>
                <CrossSell />
              </>
            ) : reportBlock}
          </div>
          <aside className="ck-aside">
            <div className="ck-sec" style={{ marginTop: 56 }}>
              {!unlocked ? <OrderSummary r={r} co={co} /> : (
                <section className="ck-squad" aria-labelledby="ss-h">
                  <div className="ck-strip"><h2 id="ss-h" style={{ font: "inherit", letterSpacing: "inherit", margin: 0 }}>Share &amp; save</h2><span>Check № {r.id.toUpperCase()}</span></div>
                  <div className="ck-squad__body">
                    <SharePanel r={r} exact={exact} surface="report" />
                    <SaveInline returnTo={returnTo} />
                  </div>
                </section>
              )}
            </div>
          </aside>
        </div>
        {unlocked && <div className="ck-grid"><div className="ck-main"><CrossSell post title="Index — next up" /></div></div>}
        {!unlocked && <Disclaimer />}
        {common}
      </div>
    );
  }

  return (
    <div className="ck-page">
      {head}
      {cover}
      {!unlocked ? (
        <>
          <Sec label="Tab. 02 — Sealed in the full report" right={`${8 + r.teasers.length} rows`}>
            <SealedRows r={r} />
          </Sec>
          <div data-paywall><PricingBlock r={r} co={co} desktop={false} /></div>
          <CrossSell />
        </>
      ) : (
        <>
          {reportBlock}
          <Sec label="Share — before you text back" right="3 ways">
            <SharePanel r={r} exact={exact} surface="report" primary />
          </Sec>
          <CrossSell post title="Index — next up" />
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

function Upsell({ co, desktop }: { co: Checkout; desktop: boolean }) {
  useEffect(() => { co.setTier("match", true); }, [co]);
  return (
    <section className="ck-trust ck-sec" aria-labelledby="up-h">
      <div className="ck-strip"><span>Secure checkout · Razorpay</span><span>Upgrade</span></div>
      <div className="ck-trust__body" style={{ display: "grid", gap: 12 }}>
        <h3 id="up-h" className="ck-title" style={{ margin: 0 }}>Now see how you two match</h3>
        <p className="t-body" style={{ margin: 0, color: "var(--ink-2)" }}>Exact score, all 8 kootas, fights, red flags and survival tips, for {tierPrice("match")}.</p>
        <PayArea co={co} desktop={desktop} />
      </div>
    </section>
  );
}

function SquadCard({ squad }: { squad: NonNullable<ReportReady["squad"]> }) {
  const url = squad.inviteUrl.startsWith("http") ? squad.inviteUrl : `${typeof location !== "undefined" ? location.origin : ""}${squad.inviteUrl}`;
  const members = squad.members ?? 0;
  const max = (squad as { max?: number }).max ?? 3;
  return (
    <section className="ck-sec ck-squad" aria-labelledby="sq-h">
      <div className="ck-strip"><h3 id="sq-h" style={{ font: "inherit", letterSpacing: "inherit", margin: 0 }}>Your squad</h3><span>{members}/{max} joined</span></div>
      <div className="ck-squad__body">
        <table className="ck-table">
          <thead><tr><th scope="col">Seat</th><th scope="col">Member</th><th scope="col" className="num">State</th></tr></thead>
          <tbody>
            {Array.from({ length: max }, (_, i) => (
              <tr key={i}><td className="muted">{String(i + 1).padStart(2, "0")}</td><td>{i < members ? `Member ${i + 1}` : "—"}</td><td className="num">{i < members ? "Joined" : "Open"}</td></tr>
            ))}
          </tbody>
        </table>
        <p className="t-body" style={{ margin: 0, color: "var(--ink-2)" }}>Send the invite. When everyone&apos;s in, we find the glue and the chaos agent.</p>
        <p className="ck-geo" style={{ wordBreak: "break-all" }}>{url}</p>
        <div className="ck-actions two">
          <Button variant="secondary" block iconLeft="whatsapp" href={`https://wa.me/?text=${encodeURIComponent(`Join our squad check on AstroApocalypse: ${url}`)}`} target="_blank" rel="noopener noreferrer"
            onClick={() => track("share_click", { surface: "squad", channel: "whatsapp" })}>Invite on WhatsApp</Button>
          <Button variant="secondary" block iconLeft="copy" onClick={async () => {
            track("share_click", { surface: "squad", channel: "copy" });
            try { await navigator.clipboard.writeText(url); toast("Invite link copied.", { tone: "success" }); } catch { toast(url); }
          }}>Copy invite link</Button>
        </div>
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
