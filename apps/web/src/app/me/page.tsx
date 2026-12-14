import type { Metadata } from "next";
import { Suspense } from "react";
import { MyChecks } from "@/components/check/MyChecks";
import "@/components/check/check.css";
import ProgressPanel from "@/components/engagement/ProgressPanel";
import { FRIEND_DISCOUNT_PAISE, REFERRER_REWARD_PAISE } from "@/lib/referral";
import { anonId } from "@/lib/server";

export const metadata: Metadata = { title: "My checks | AstroApocalypse", robots: { index: false } };

async function Progress() {
  const anon = await anonId(false);
  return anon ? <ProgressPanel anon={anon} /> : null;
}

export default function Page() {
  return (
    <main className="ck-page" style={{ maxWidth: 960 }}>
      <div className="ck-cover">
        <div className="ck-headstrip"><span>Index · My checks</span><span>Saved on this device</span></div>
        <h1 className="ck-names">My checks</h1>
      </div>
      <MyChecks friendPaise={FRIEND_DISCOUNT_PAISE} rewardPaise={REFERRER_REWARD_PAISE} />
      <div className="ck-sec"><Suspense fallback={null}><Progress /></Suspense></div>
      <p className="ck-legal" style={{ textAlign: "center", marginTop: 32 }}>Credits only, no cash value. For entertainment only.</p>
    </main>
  );
}
