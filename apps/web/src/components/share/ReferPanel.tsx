"use client";
/**
 * /me "Give a match, get a match": the person's invite link with share / WhatsApp / copy, and real numbers from the DB
 * (friends who signed up through it, friends who bought, credits earned). Rules in lib/referral.ts.
 */
import Link from "next/link";
import { useState } from "react";
import { Btn, Caption, Title } from "@/components/film";
import { toast } from "@/components/ds";
import { track } from "@/lib/analytics";
import { waLink } from "@/lib/share";
import { useAccount } from "@/lib/use-signup-gate";
import type { ReferralStats } from "@/lib/referral";
import "./share.css";

export const INVITE_TEXT = "Found an Indian astrology site that's actually correct: your real birth-night sky, kundli milan, your 2027. Use my link and your first report comes with a free extra match:";

export function ReferPanel({ link, stats, credits }: { link: string | null; stats: ReferralStats; credits: number }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    if (!link) return;
    track("refer_share", { channel: "native" });
    try {
      if (navigator.share) { await navigator.share({ title: "AstroApocalypse", text: INVITE_TEXT, url: link }); return; }
    } catch (e) { if ((e as Error)?.name === "AbortError") return; }
    await copy();
  }
  async function copy() {
    if (!link) return;
    track("refer_share", { channel: "copy" });
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { toast(link); }
  }
  return (
    <section className="rf" id="refer" aria-labelledby="rf-t">
      <div>
        <Caption tone="bright">Invite friends</Caption>
        <Title size="s" as="h2"><span id="rf-t">Give a match, get a match</span></Title>
      </div>
      <p className="rf-lede">When a friend opens your link and buys anything for the first time, you both get one free match. It opens a full kundli milan for both people.</p>
      {link ? (
        <>
          <p className="rf-link"><b>{link.replace(/^https?:\/\//, "")}</b></p>
          <div className="sk-row">
            <Btn block glyph="↗" onClick={share} className="sk-story">Share my link</Btn>
            <a className="f-btn f-btn--line" href={waLink(INVITE_TEXT, link)} target="_blank" rel="noopener noreferrer" onClick={() => track("refer_share", { channel: "whatsapp" })}><span>WhatsApp</span></a>
            <button type="button" className="f-btn f-btn--text sk-copy" onClick={copy}><span>{copied ? "Copied" : "Copy link"}</span></button>
          </div>
          <dl className="rf-stats">
            <div><dt>Friends joined</dt><dd>{stats.joined}</dd></div>
            <div><dt>Friends bought</dt><dd>{stats.bought}</dd></div>
            <div><dt>Matches earned</dt><dd>{stats.earned}</dd></div>
          </dl>
          <p className="rf-fine">
            {credits > 0 ? <><b>{credits} match credit{credits === 1 ? "" : "s"} ready.</b> Use {credits === 1 ? "it" : "them"} on any match: &ldquo;Use a match credit&rdquo; shows up where you&apos;d pay. </> : null}
            {stats.pending > 0 ? <><b>{stats.pending} unlocking</b> within 24 hours (the refund window). </> : null}
            Up to {stats.cap} free matches a month{stats.thisMonth ? ` (${stats.thisMonth} so far)` : ""}. Only a friend&apos;s first purchase counts, never your own, and a refunded purchase doesn&apos;t earn one.
          </p>
        </>
      ) : (
        <p className="rf-fine">Sign in with Google below to get your own invite link.</p>
      )}
    </section>
  );
}

/** After a paid result: one quiet line about invites (signed-in people only; they always are after paying). */
export function ReferNudge({ surface }: { surface: string }) {
  const a = useAccount();
  if (!a?.user || !a.ref) return null;
  const link = `${location.origin}/r/${a.ref}`;
  return (
    <aside className="rf-nudge" aria-label="Invite friends">
      <Caption tone="bright">Give a match, get a match</Caption>
      <p>Send a friend your invite link. When they buy their first report, you both get a free match.</p>
      <div className="sk-row">
        <a className="f-btn f-btn--line" href={waLink(INVITE_TEXT, link)} target="_blank" rel="noopener noreferrer" onClick={() => track("refer_share", { channel: "whatsapp", surface })}><span>Invite on WhatsApp</span></a>
        <Link className="f-btn f-btn--text sk-copy" href="/me#refer"><span>My invites</span></Link>
      </div>
    </aside>
  );
}
