import type { Metadata } from "next";
import { Suspense } from "react";
import { MyChecks } from "@/components/check/MyChecks";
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
    <main className="mx-auto w-full max-w-[720px] space-y-6 px-5 pb-24 pt-6 desk:pt-12">
      <div className="space-y-1">
        <p className="t-kicker">Saved on this device</p>
        <h1 className="t-h2">My checks</h1>
      </div>
      <MyChecks friendPaise={FRIEND_DISCOUNT_PAISE} rewardPaise={REFERRER_REWARD_PAISE} />
      <Suspense fallback={null}><Progress /></Suspense>
      <p className="t-legal pt-4 text-center text-muted">Credits only, no cash value. For entertainment only.</p>
    </main>
  );
}
