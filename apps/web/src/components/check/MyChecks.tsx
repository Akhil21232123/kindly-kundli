"use client";
/**
 * "My checks" (PRD 01 §3.1, §5.6 / AC-32, AC-50): this device's checks (anon cookie) + the signed-in account's,
 * with status chips, links, delete (DPDP), wallet + referral info and sign-in / sign-out.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, Modal, toast } from "@/components/ds";
import { authAvailable, getUser, signOut } from "./auth";
import { rupees, TIERS, type TierId } from "@/lib/pricing";
import { localChecks, removeLocalCheck, RELS, stripDate, type Relationship } from "./lib";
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

  const Strip = ({ l, r }: { l: string; r: string }) => <div className="ck-strip" style={{ padding: "10px 0" }}><span>{l}</span><span>{r}</span></div>;
  return (
    <div>
      <section aria-labelledby="list-h" className="ck-sec" style={{ marginTop: 24 }}>
        <div className="ck-sech"><h2 id="list-h">Tab. 01 — My checks</h2><span>{rows ? `${rows.length} ${rows.length === 1 ? "entry" : "entries"}` : "loading"}</span></div>
        {rows === null ? (
          <div aria-busy="true">{[0, 1, 2].map((i) => <span key={i} className="ck-skel" style={{ height: 18, marginTop: 14, width: `${92 - i * 10}%` }} />)}</div>
        ) : rows.length === 0 ? (
          <div style={{ display: "grid", gap: 14, justifyItems: "start" }}>
            <p className="ck-geo" style={{ margin: 0 }}>№ — · no checks on this device yet</p>
            <p className="t-body" style={{ margin: 0, color: "var(--ink-2)" }}>Your checks show up here as soon as you make one. No login needed.</p>
            <Button href="/#check" variant="primary" size="M">Check our match — free →</Button>
          </div>
        ) : (
          <table className="ck-table ck-checks">
            <thead>
              <tr>
                <th scope="col">№</th><th scope="col">Names</th><th scope="col" className="hide-sm">Relationship</th>
                <th scope="col">Status</th><th scope="col" className="hide-sm">Date</th><th scope="col" className="num"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => {
                const rel = RELS[c.relationship] ?? RELS.partner;
                return (
                  <tr key={c.id}>
                    <td className="no">{c.id.toUpperCase()}</td>
                    <td className="names"><Link href={c.href}>{c.names[0]} × {c.names[1]}</Link></td>
                    <td className="hide-sm">{rel.label}</td>
                    <td className={`st${c.unlocked ? " paid" : ""}`}>{c.unlocked ? `■ ${TIERS[c.unlocked].name}` : "□ Sealed"}</td>
                    <td className="hide-sm muted">{stripDate(c.createdAt)}</td>
                    <td className="num" style={{ whiteSpace: "nowrap" }}>
                      <button type="button" className="del" aria-label={`Delete ${c.names[0]} × ${c.names[1]}`} onClick={() => setDel(c)}>Delete</button>
                      <span aria-hidden="true" style={{ marginLeft: 12 }}>→</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>

      <section aria-labelledby="acct-h" className="ck-sec">
        <div className="ck-sech"><h2 id="acct-h">§ 02 — Your account</h2><span>{user ? "Signed in" : "This device"}</span></div>
        {user === undefined ? <span className="ck-skel" style={{ height: 40 }} /> : user ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="ck-geo" style={{ margin: 0 }}>Signed in{user.email ? <> as <b>{user.email}</b></> : null}. Your checks follow you to any phone.</p>
            <Button variant="secondary" onClick={async () => { await signOut(); setUser(null); toast("Signed out. Checks on this device stay here."); }}>Sign out</Button>
          </div>
        ) : authAvailable() ? (
          <div className="space-y-3" style={{ maxWidth: 420 }}>
            <p className="ck-geo" style={{ margin: 0 }}>Save these checks and find them on any phone. Optional, never needed to pay.</p>
            <SaveOptions returnTo="/me" />
          </div>
        ) : (
          <p className="ck-geo" style={{ margin: 0 }}>Checks are saved on this device. Sign-in to sync them is coming soon.</p>
        )}
      </section>

      <section aria-labelledby="wallet-h" className="ck-sec">
        <div className="ck-sech"><h2 id="wallet-h">§ 03 — Wallet and referrals</h2><span>Credits only</span></div>
        <div className="grid gap-3 desk:grid-cols-2">
          <div className="ck-stat">
            <Strip l="Wallet" r="Used at checkout" />
            <div className="ck-stat__body">
              <p className="ck-stat__n">{me ? rupees(me.wallet.availablePaise) : "—"}</p>
              <p className="ck-legal" style={{ margin: 0 }}>{me && me.wallet.pendingPaise > 0 ? `${rupees(me.wallet.pendingPaise)} pending (24h hold)` : "Applied automatically at checkout"}</p>
            </div>
          </div>
          <div className="ck-stat">
            <Strip l="Referrals" r="Friends who bought" />
            <div className="ck-stat__body">
              <p className="ck-stat__n">{me?.referral?.friendsBought ?? 0}</p>
              <p className="ck-legal" style={{ margin: 0 }}>{me?.referral ? `${me.referral.friendsJoined} joined · ${rupees(me.referral.earnedPaise)} earned` : "Nobody yet"}</p>
            </div>
          </div>
          <div className="ck-stat desk:col-span-2">
            <Strip l="Challenge link" r="Friend gets a discount" />
            <div className="ck-stat__body" style={{ gap: 12 }}>
              <p className="t-body" style={{ margin: 0, color: "var(--ink-2)" }}>They enter only their own details and get {rupees(friendPaise)} off their first unlock. You get {rupees(rewardPaise)} credit when they buy.</p>
              <div>{me?.challengePath ? <ChallengeLink path={me.challengePath} /> : <Button href="/#check" variant="secondary">Make a check first</Button>}</div>
            </div>
          </div>
        </div>
      </section>

      <Modal open={!!del} onClose={() => setDel(null)} title="Delete this check?" width={440}>
        <p className="t-body mb-6 text-secondary">{del ? `${del.names[0]} × ${del.names[1]}: ` : ""}both people&apos;s details and the report are deleted. This can&apos;t be undone.</p>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" loading={busy} onClick={confirmDelete} className="!border-[var(--error)] !text-[var(--error)]">Delete</Button>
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
