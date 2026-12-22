"use client";
/**
 * /check/[id] (docs/design-v4.md §4.6–4.8), film style:
 *   scene: both people's real birth skies on one sphere (A bone, B brass), names in Bodoni on the ground
 *   → Kundli Milan Rasid (receipt, score SEALED) → plain paywall (match for both / bundle / split / pay link)
 *   → paid: eclipse reveal over the sky (score /36) → Guna Marksheet → pack offer.
 * `?pay=1` = the pay link: anyone can pay, the page opens on the paywall. `?order=` = a payment in flight (UPI return).
 * Renders instantly from the client cache when arriving from the form. The free view never has score data.
 */
import { CosmicLoader, loaderDone } from "@/components/loader/CosmicLoader";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { BtnLink, Caption, EntertainmentNote, Title } from "@/components/film";
import { toast, useIsDesktop } from "@/components/ds";
import { track } from "@/lib/analytics";
import { PACKS_SOLD, PRICE_TEXT, type TierId } from "@/lib/pricing";
import { LockedSealButton, SealDivider } from "@/components/pay/LockedSeal";
import { cacheResult, cachedResult, markLocalUnlocked, saveLocalCheck, type FreeResult, type ReportReady } from "@/components/check/lib";
import { EclipseReveal, Guna, gunaText } from "@/components/pay/EclipseReveal";
import { PackOffer, Paywall } from "@/components/pay/Paywall";
import { usePay, type Pay } from "@/components/pay/usePay";
import { SavePrompt, SignupGate } from "@/components/cosmic/SignupGate";
import { useAccount, useSignupGate, useUnlockReturn } from "@/lib/use-signup-gate";
import { prefetchCard, shareImage, withRef } from "@/lib/share";
import { ReferNudge } from "@/components/share/ReferPanel";
import { PairNext } from "./PairNext";
import { Marksheet } from "./Marksheet";
import { PairSky } from "./PairSky";
import { Receipt } from "./Receipt";
import "./pair.css";

const REL_KICKER: Record<FreeResult["relationship"], string> = {
  partner: "Partner check", crush: "Crush check", ex: "Ex check", bestie: "Bestie check", cofounder: "Cofounder check", roommate: "Roommate check",
};

export function PairSkeleton() {
  return <div className="f-scene pr-scene"><CosmicLoader kind="page" overlay={false} label="Opening your receipt" /></div>;
}

export function PairResult() {
  const { id } = useParams<{ id: string }>();
  const [r, setR] = useState<FreeResult | null>(() => cachedResult(id));
  const [status, setStatus] = useState<"loading" | "ok" | "notfound" | "error">(r ? "ok" : "loading");
  const [n, setN] = useState(0);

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

  if (status === "loading" || (status === "ok" && !r)) return <PairSkeleton />;
  if (status !== "ok") {
    return (
      <div className="f-scene f-grain pr-scene">
        <div className="f-scene__ui pr-miss">
          <Caption>{status === "notfound" ? "Not found" : "Timed out"}</Caption>
          <Title size="m">{status === "notfound" ? "We can't find this check." : "The stars timed out. Your result is safe."}</Title>
          <p className="pr-dim">{status === "notfound" ? "It may have been deleted, or the birth details auto-deleted after 30 days." : "Try again in a moment."}</p>
          {status === "notfound" ? <BtnLink href="/check" glyph="→">Start a new match</BtnLink> : <button className="f-btn f-btn--solid" onClick={() => setN((x) => x + 1)}><span>Retry</span></button>}
        </div>
      </div>
    );
  }
  return <PairView key={r!.id} r={r!} />;
}

function PairView({ r }: { r: FreeResult }) {
  const desk = useIsDesktop();
  const [unlocked, setUnlocked] = useState<TierId | null>(r.unlocked);
  const [report, setReport] = useState<ReportReady | null>(null);
  const [fresh, setFresh] = useState(false);
  const [viaLink] = useState(() => { try { return new URLSearchParams(location.search).get("pay") === "1"; } catch { return false; } });
  const revealRef = useRef<HTMLDivElement>(null);
  const names: [string, string] = [r.people[0].label, r.people[1].label];

  const onUnlocked = useCallback((t: TierId, isFresh: boolean) => {
    loaderDone();
    setUnlocked(t);
    setFresh(isFresh);
    markLocalUnlocked(r.id, t);
    requestAnimationFrame(() => revealRef.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }));
  }, [r.id]);
  const onCredits = useCallback((c: number) => { toast(`3-match pack added: ${c} credit${c === 1 ? "" : "s"} on this device.`, { tone: "success" }); }, []);
  const rawPay = usePay({ checkId: r.id, desktop: desk, onUnlocked, onCredits });
  // Sign up before paying (owner, 15 Dec): every pay button (full match, bundle, split halves, 3-match pack) goes
  // through the gate; credits, pay links and the rest of the paywall are untouched.
  const gate = useSignupGate();
  const pay: Pay = { ...rawPay, pay: async (k) => { await gate.run(() => rawPay.pay(k)); } };
  useUnlockReturn("#paywall", !unlocked);

  /* the other person (or a refresh) may have paid meanwhile: payment state is server truth */
  useEffect(() => { if (!unlocked && pay.state?.unlocked) setUnlocked(pay.state.unlocked); }, [pay.state, unlocked]);

  useEffect(() => {
    const k = `aa_frv_${r.id}`;
    try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, "1"); } catch { /* ignore */ }
    track("free_result_view", { relationship: r.relationship, sky: !!r.sky, via_link: viaLink }, r.id);
  }, [r.id, r.relationship, r.sky, viaLink]);

  /* pay link: open on the paywall */
  useEffect(() => {
    if (!viaLink || unlocked) return;
    const t = window.setTimeout(() => document.getElementById("paywall")?.scrollIntoView({ block: "start" }), 300);
    return () => clearTimeout(t);
  }, [viaLink, unlocked]);

  /* report: poll while the writer runs */
  useEffect(() => {
    if (!unlocked) return;
    let alive = true, tries = 0, timer = 0;
    const load = async () => {
      try {
        const res = await fetch(`/api/check/${r.id}/report`, { cache: "no-store" });
        if (!alive) return;
        if (res.status === 402) { if (tries++ < 15) timer = window.setTimeout(load, 1000); return; }
        const j = await res.json();
        if (j.status === "ready") { setReport(j as ReportReady); return; }
        timer = window.setTimeout(load, j.retryAfterMs ?? 1000);
      } catch { timer = window.setTimeout(load, 2000); }
    };
    void load();
    return () => { alive = false; clearTimeout(timer); };
  }, [unlocked, r.id]);

  const total = report?.sheet?.total ?? null;
  return (
    <div className="pr">
      <div className="f-scene pr-scene" ref={revealRef}>
        <PairSky r={r} dim={unlocked ? 0.55 : 0} />
        <div className="pr-shade" aria-hidden="true" />
        <div className="f-scene__ui pr-ui">
          <div className="pr-top">
            <Caption tone="bright">Kundli Milan · {REL_KICKER[r.relationship]}</Caption>
            <Caption>{r.sky ? "Two birth skies, one sphere" : "Tonight's sky"}</Caption>
          </div>
          {unlocked && total != null && (
            <div className="pr-reveal"><EclipseReveal id={r.id} total={total} names={names} /></div>
          )}
          {unlocked && total == null && <p className="pr-wait f-cap">Opening the seal…</p>}
          <div className="pr-title">
            <Title size="l" as="h1">{names[0]} <em>×</em> {names[1]}</Title>
            {!unlocked && r.sky && <Caption>{names[0]}&apos;s Chandra in bone · {names[1]}&apos;s in brass</Caption>}
            {unlocked && <Caption>{unlocked === "bundle" ? "Full match + both years ahead · opened for both" : "Full match · opened for both"}</Caption>}
          </div>
        </div>
      </div>

      <div className="pr-ground">
        <Receipt r={r} opened={unlocked && total != null ? <OpenedStamp total={total} /> : undefined} />

        {!unlocked && (
          <div className="pr-roasts" aria-label="Remarks on file">
            {r.roasts.map((x) => (
              <div key={x.key} className="pr-roast">
                <Caption>Free insight · {r.people.find((p) => p.key === x.key)?.label}&apos;s chart</Caption>
                <p>{x.text}</p>
                {r.ai && x.chips.length > 0 && <p className="pr-roast__chips">{x.chips.join(" · ")}</p>}
              </div>
            ))}
          </div>
        )}

        {!unlocked && !!r.hooks?.length && (
          <section className="pr-hooks" aria-labelledby="pr-hooks-h">
            <Caption tone="bright" as="h2"><span id="pr-hooks-h">Read in your two kundlis</span></Caption>
            {r.hooks.map((h) => (
              <div key={h.text} className="pr-hook">
                <p>{h.text}</p>
                <LockedSealButton module="match" sku="match_detail" section={`hook_${h.chapter.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 30)}`} price={PRICE_TEXT.match} target="paywall"
                  className="pr-hook__lock" label={`Unlock the ${h.chapter} chapter for ${PRICE_TEXT.match}`}><LockIcon /><span>What this means for you two is in the {h.chapter} chapter · <b>{PRICE_TEXT.match}</b></span></LockedSealButton>
              </div>
            ))}
          </section>
        )}

        {!unlocked && <SealDivider>The score and the full report are sealed</SealDivider>}
        {!unlocked ? (
          <Paywall checkId={r.id} names={names} pay={pay} viaLink={viaLink} bundleOk={r.bundleOk} teasers={r.ai ? r.teasers : []} />
        ) : report?.sheet ? (
          <>
            <Marksheet r={r} report={report} sheet={report.sheet} />
            {unlocked === "bundle" && <p className="pr-dim pr-bundle">Both people&apos;s full Your year ahead is included. <a href="/forecast">Open Your year ahead</a></p>}
            <ShareRow r={r} total={report.sheet.total} />
            {PACKS_SOLD && <PackOffer checkId={r.id} pay={pay} />}
            <ReferNudge surface="match" />
          </>
        ) : (
          fresh ? <CosmicLoader kind="report" overlay={false} note="Paid. The full marksheet is being written from both kundlis." />
            : <CosmicLoader kind="page" overlay={false} label="Opening the marksheet" />
        )}
        <SavePrompt what="this match" />
        <PairNext checkId={r.id} />
      </div>
      <SignupGate gate={gate} />
      <EntertainmentNote />
    </div>
  );
}

function LockIcon() {
  return <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.2" fill="none" stroke="currentColor" strokeWidth="1.3" /><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" strokeWidth="1.3" /></svg>;
}

function OpenedStamp({ total }: { total: number }) {
  return (
    <div className="rc-open">
      <p className="rc-open__n"><Guna n={total} /><small>/36</small></p>
      <p className="f-cap">Seal opened</p>
    </div>
  );
}

function ShareRow({ r, total }: { r: FreeResult; total: number }) {
  const url = typeof location !== "undefined" ? `${location.origin}/check/${r.id}` : `/check/${r.id}`;
  const t = gunaText(total);
  const text = `${r.receipt.pairType}: ${t}/36 on AstroApocalypse. The full match opens for both of us:`;
  const a = useAccount();
  const ref = a?.user ? a.ref ?? null : null;
  const [busy, setBusy] = useState(false);
  const card = `/api/card/${r.id}?fmt=story${ref ? `&ref=${ref}` : ""}`;
  useEffect(() => { prefetchCard(card); }, [card]);
  // Story card (paid only: this row renders after unlock, and only when the person taps). Score + names + rashis; the
  // QR opens a fresh match with the sharer's invite, never this report.
  async function story() {
    track("share_click", { surface: "report", channel: "story" }, r.id);
    setBusy(true);
    const res = await shareImage(card, withRef("/check", ref), `${r.receipt.pairType}: ${t}/36. Check yours:`, "astroapocalypse-match");
    setBusy(false);
    if (res === "saved") toast("Card saved and link copied. Post the card, add the link sticker.", { tone: "success" });
    else if (res === "failed") toast("Couldn't make the card. Try again.", { tone: "error" });
  }
  return (
    <div className="pr-share">
      <Caption>It opens for both of you</Caption>
      <div className="pr-share__row">
        <a className="f-btn f-btn--solid" href={`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`} target="_blank" rel="noopener noreferrer"
          onClick={() => track("share_click", { surface: "report", channel: "whatsapp" }, r.id)}><span>Send {r.people[1].label} their copy</span><span className="f-btn__glyph" aria-hidden="true">→</span></a>
        <button className="f-btn f-btn--line" onClick={async () => {
          track("share_click", { surface: "report", channel: "copy" }, r.id);
          try { await navigator.clipboard.writeText(url); toast("Link copied.", { tone: "success" }); } catch { toast(url); }
        }}><span>Copy link</span></button>
      </div>
      <button className="f-btn f-btn--line f-btn--block" onClick={story} disabled={busy} aria-busy={busy || undefined}>
        <span>{busy ? "Making your card…" : "Share our score to Story"}</span><span className="f-btn__glyph" aria-hidden="true">↗</span>
      </button>
    </div>
  );
}
