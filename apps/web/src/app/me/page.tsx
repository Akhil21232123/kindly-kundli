import ProgressPanel from "@/components/engagement/ProgressPanel";
import type { Metadata } from "next";
import { Suspense } from "react";
import CopyLink from "@/components/growth/CopyLink";
import DeleteScanButton from "@/components/growth/DeleteScanButton";
import { MODE_LABEL, type Mode } from "@/lib/copy";
import { q } from "@/lib/db";
import { rupees } from "@/lib/products";
import { challengeScanId, referralStats } from "@/lib/referral";
import { anonId } from "@/lib/server";
import { getWallet } from "@/lib/wallet";

export const metadata: Metadata = { title: "My stuff | AstroApocalypse", robots: { index: false } };

async function MyStuff() {
  const anon = await anonId(false);
  if (!anon) {
    return (
      <div className="card space-y-3 p-6 text-center">
        <p>Nothing here yet. Your checks show up on this device once you make one.</p>
        <a href="/#check" className="btn-primary">Check a kundli</a>
      </div>
    );
  }
  const [scans, wallet, ref, cid] = await Promise.all([
    q<{ id: string; mode: Mode; a_nick: string; b_nick: string; paid: boolean }>(
      `select id, mode, a_nick, b_nick, paid from scans where anon_id=$1 order by created_at desc limit 50`, [anon]),
    getWallet(anon), referralStats(anon), challengeScanId(anon),
  ]);

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <div className="card p-4">
          <div className="text-xs uppercase tracking-widest text-haldi">Wallet</div>
          <div className="font-display text-3xl font-extrabold">{rupees(wallet.availablePaise)}</div>
          <div className="text-xs text-cream/60">{wallet.pendingPaise > 0 ? `${rupees(wallet.pendingPaise)} pending (24h hold)` : "Used automatically at checkout"}</div>
        </div>
        <div className="card p-4">
          <div className="text-xs uppercase tracking-widest text-haldi">Referrals</div>
          <div className="font-display text-3xl font-extrabold">{ref.friendsBought}</div>
          <div className="text-xs text-cream/60">{ref.friendsJoined} joined · {rupees(ref.earnedPaise)} earned</div>
        </div>
      </div>

      <div className="card space-y-3 p-5">
        <div className="font-display text-lg font-extrabold">Challenge your friends</div>
        <p className="text-sm text-cream/75">They enter only their details and get ₹10 off their first unlock. You get ₹10 credit when they buy (up to ₹200 a day). 5 friends who buy = a free scan.</p>
        {cid ? <CopyLink path={`/c/${cid}`} /> : <a href="/#check" className="btn-primary">Make a check first</a>}
      </div>

      {anon && <Suspense fallback={<div className="card h-40" />}><ProgressPanel anon={anon} /></Suspense>}

      <div className="card space-y-3 p-5">
        <div className="font-display text-lg font-extrabold">My checks</div>
        {scans.length === 0 && <p className="text-sm text-cream/60">No checks yet.</p>}
        <ul className="space-y-2">
          {scans.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-3 rounded-2xl bg-white/5 px-4 py-3">
              <a href={`/s/${s.id}`} className="min-w-0">
                <div className="truncate font-semibold">{s.a_nick} × {s.b_nick}</div>
                <div className="text-xs text-cream/60">{MODE_LABEL[s.mode]} · {s.paid ? "Unlocked" : "Free hook"}</div>
              </a>
              <DeleteScanButton id={s.id} />
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-md space-y-5 px-5 pb-16 pt-6">
      
      <h1 className="font-display text-3xl font-extrabold">My stuff</h1>
      <Suspense fallback={<p className="p-8 text-center text-cream/70">Loading…</p>}>
        <MyStuff />
      </Suspense>
      <p className="pt-4 text-center text-xs text-cream/45">Credits only, no cash value. For entertainment only.</p>
    </main>
  );
}
