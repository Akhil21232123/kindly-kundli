"use client";
/**
 * "My checks" (PRD 01 §3.1, §5.6 / AC-32, AC-50): this device's checks (anon cookie) + the signed-in account's,
 * with status chips, links, delete (DPDP), wallet + referral info and sign-in / sign-out.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, Icon, Mascot, Modal, Skeleton, toast } from "@/components/ds";
import { authAvailable, getUser, signOut } from "./auth";
import { rupees, TIERS, type TierId } from "@/lib/pricing";
import { localChecks, removeLocalCheck, RELS, type Relationship } from "./lib";
import { SaveOptions } from "./Share";
import "./check.css";

type Row = { id: string; relationship: Relationship; names: [string, string]; unlocked: TierId | null; href: string; createdAt: string };
type Me = { wallet: { availablePaise: number; pendingPaise: number }; referral: { friendsJoined: number; friendsBought: number; earnedPaise: number } | null; challengePath: string | null };

export function MyChecks({ friendPaise, rewardPaise }: { friendPaise: number; rewardPaise: number }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [user, setUser] = useState<{ email: string | null } | null | undefined>(undefined);
  const [del, setDel] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try { if (new URLSearchParams(location.search).get("auth") === "failed") toast("Sign-in didn't go through — try again", { tone: "error" }); } catch { /* ignore */ }
    fetch("/api/me/checks", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j: { checks: Row[] }) => setRows(j.checks))
      .catch(() => setRows(localChecks().map((c) => ({ id: c.id, relationship: c.relationship, names: c.names, unlocked: c.unlocked, href: `/check/${c.id}`, createdAt: new Date(c.createdAt).toISOString() }))));
    fetch("/api/me", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then(setMe).catch(() => setMe(null));
    if (authAvailable()) getUser().then((u) => setUser(u)).catch(() => setUser(null));
    else setUser(null);
  }, []);

  async function confirmDelete() {
    if (!del) return;
    setBusy(true);
    const r = await fetch(`/api/scan/${del.id}`, { method: "DELETE" }).catch(() => null);
    setBusy(false);
    if (r?.ok) {
      removeLocalCheck(del.id);
      setRows((x) => (x ?? []).filter((c) => c.id !== del.id));
      toast("Deleted. Both people's details are gone.", { tone: "success" });
    } else toast("Couldn't delete that one. Only the device that made it can.", { tone: "error" });
    setDel(null);
  }

  return (
    <div className="space-y-8">
      <section aria-labelledby="list-h" className="space-y-3">
        <h2 id="list-h" className="sr-only">Your checks</h2>
        {rows === null ? (
          <div className="grid gap-2" aria-busy="true">{[0, 1, 2].map((i) => <Skeleton key={i} height={76} radius={16} />)}</div>
        ) : rows.length === 0 ? (
          <div className="ck-panel grid justify-items-center gap-3 text-center">
            <Mascot pose="sleep" size={96} animated={false} decorative />
            <p className="t-h4">Nothing here yet</p>
            <p className="t-micro text-secondary">Your checks show up here as soon as you make one. No login needed.</p>
            <Button href="/#check" variant="primary" size="M">Check our match — free →</Button>
          </div>
        ) : (
          <ul className="grid gap-2">
            {rows.map((c) => {
              const rel = RELS[c.relationship] ?? RELS.partner;
              return (
                <li key={c.id} className="ck-panel ck-panel--low flex items-center gap-3" style={{ padding: "12px 12px 12px 16px" }}>
                  <Icon name={rel.icon} size={22} className="flex-none text-gold-400" />
                  <Link href={c.href} className="min-w-0 flex-1 py-1">
                    <span className="block truncate font-bold">{c.names[0]} × {c.names[1]}</span>
                    <span className="t-micro mt-1 flex flex-wrap items-center gap-2 text-secondary">
                      {rel.label}
                      {c.unlocked
                        ? <span className="ck-pill ck-pill--trust"><Icon name="unlock" size={12} />{TIERS[c.unlocked].name}</span>
                        : <span className="ck-pill ck-pill--gold">Free result</span>}
                      <span className="text-muted">{new Date(c.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
                    </span>
                  </Link>
                  <button type="button" className="t-micro min-h-12 flex-none rounded-full px-3 font-semibold text-muted hover:text-error-400" aria-label={`Delete ${c.names[0]} × ${c.names[1]}`} onClick={() => setDel(c)}>
                    Delete
                  </button>
                  <Icon name="chevron" size={18} className="flex-none -rotate-90 text-muted" />
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="acct-h" className="ck-panel space-y-4">
        <h2 id="acct-h" className="t-h4">Your account</h2>
        {user === undefined ? <Skeleton height={48} /> : user ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="t-micro text-secondary">Signed in{user.email ? <> as <b className="text-primary">{user.email}</b></> : null}. Your checks follow you to any phone.</p>
            <Button variant="secondary" onClick={async () => { await signOut(); setUser(null); toast("Signed out. Checks on this device stay here."); }}>Sign out</Button>
          </div>
        ) : authAvailable() ? (
          <>
            <p className="t-micro text-secondary">Save these checks and find them on any phone. Optional, never needed to pay.</p>
            <SaveOptions returnTo="/me" />
          </>
        ) : (
          <p className="t-micro text-secondary">Checks are saved on this device. Sign-in to sync them is coming soon.</p>
        )}
      </section>

      <section aria-labelledby="wallet-h" className="grid gap-3 desk:grid-cols-2">
        <h2 id="wallet-h" className="sr-only">Wallet and referrals</h2>
        <div className="ck-panel space-y-1">
          <p className="t-kicker">Wallet</p>
          <p className="t-price-l">{me ? rupees(me.wallet.availablePaise) : "—"}</p>
          <p className="t-micro text-secondary">{me && me.wallet.pendingPaise > 0 ? `${rupees(me.wallet.pendingPaise)} pending (24h hold)` : "Used automatically at checkout"}</p>
        </div>
        <div className="ck-panel space-y-1">
          <p className="t-kicker">Referrals</p>
          <p className="t-price-l">{me?.referral?.friendsBought ?? 0}</p>
          <p className="t-micro text-secondary">{me?.referral ? `${me.referral.friendsJoined} joined · ${rupees(me.referral.earnedPaise)} earned` : "Friends who bought"}</p>
        </div>
        <div className="ck-panel space-y-3 desk:col-span-2">
          <p className="t-h4">Challenge your friends</p>
          <p className="t-micro text-secondary">They enter only their own details and get {rupees(friendPaise)} off their first unlock. You get {rupees(rewardPaise)} credit when they buy.</p>
          {me?.challengePath ? <ChallengeLink path={me.challengePath} /> : <Button href="/#check" variant="secondary">Make a check first</Button>}
        </div>
      </section>

      <Modal open={!!del} onClose={() => setDel(null)} title="Delete this check?" width={440}>
        <p className="t-body mb-6 text-secondary">{del ? `${del.names[0]} × ${del.names[1]}: ` : ""}both people&apos;s details and the report are deleted. This can&apos;t be undone.</p>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" loading={busy} onClick={confirmDelete} className="!border-[var(--error-400)] !text-error-400">Delete</Button>
          <Button variant="tertiary" data-autofocus onClick={() => setDel(null)}>Keep it</Button>
        </div>
      </Modal>
    </div>
  );
}

function ChallengeLink({ path }: { path: string }) {
  async function share() {
    const url = location.origin + path;
    const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
    if (nav.share) { try { await nav.share({ title: "AstroApocalypse", text: "I challenge you: check your kundli with mine", url }); return; } catch { /* fall through */ } }
    try { await navigator.clipboard.writeText(url); toast("Challenge link copied.", { tone: "success", icon: "copy" }); } catch { toast(url); }
  }
  return <Button variant="secondary" iconLeft="share" onClick={share}>Share my challenge link</Button>;
}
