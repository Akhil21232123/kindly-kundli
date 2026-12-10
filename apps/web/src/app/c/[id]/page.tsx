import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Button, Icon, Mascot, Skeleton } from "@/components/ds";
import type { Chart } from "@/lib/astro";
import { q } from "@/lib/db";
import { ChallengeCheck } from "./ChallengeCheck";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = {
  title: "You've been challenged | AstroApocalypse",
  description: "Kindly check your kundli before you text back.",
  robots: { index: false },
};

async function Challenge({ params }: Props) {
  const { id } = await params;
  if (!/^[A-Za-z0-9]{6,16}$/.test(id)) notFound();
  // Only derived chart labels are read here; the sharer's raw birth date/time/place never reach the browser.
  const rows = await q<{ nick: string; hide_names: boolean; chart: Chart; expired: boolean }>(
    `select case owner_side when 'b' then b_nick else a_nick end as nick, hide_names,
            case owner_side when 'b' then result->'b' else result->'a' end as chart,
            (case owner_side when 'b' then b_input else a_input end) = '{}'::jsonb as expired
       from scans where id=$1`,
    [id],
  );
  const s = rows[0];
  if (!s) notFound();
  const nick = s.hide_names ? "Your friend" : s.nick;

  if (s.expired) {
    return (
      <div className="ck-card grid justify-items-center gap-3 text-center">
        <Mascot pose="lost" size={120} animated={false} decorative />
        <h1 className="t-h3">This challenge expired</h1>
        <p className="t-micro text-secondary">Birth details auto-delete after 30 days, so this link can&apos;t be used anymore.</p>
        <Button href="/#check" variant="primary">Start your own check →</Button>
      </div>
    );
  }
  return (
    <>
      <div className="flex items-center gap-4">
        <Mascot pose="reveal" size={96} decorative />
        <div className="min-w-0 space-y-2">
          <p className="t-kicker">You&apos;ve been challenged</p>
          <h1 className="t-h2">{nick} wants to check your kundli</h1>
        </div>
      </div>
      <p className="t-body text-secondary">Enter only your own details; theirs are already in. You&apos;ll both see how the stars match.</p>
      <ul className="flex flex-wrap gap-2" aria-label={`${nick}'s chart`}>
        <li className="ck-chip"><Icon name="sun" size={14} />{s.chart.sun_sign_western}</li>
        <li className="ck-chip"><Icon name="moon" size={14} />{s.chart.moon.rashi} moon</li>
      </ul>
      <ChallengeCheck scanId={id} sharerNick={nick} />
    </>
  );
}

export default function Page(props: Props) {
  return (
    <main className="mx-auto w-full max-w-[560px] space-y-5 px-5 pb-24 pt-6 desk:pt-12">
      <Suspense fallback={<div className="space-y-4" aria-busy="true"><Skeleton height={96} radius={16} /><Skeleton height={520} radius={16} /></div>}>
        <Challenge {...props} />
      </Suspense>
      <p className="t-legal pt-4 text-center text-muted">For entertainment only. Not advice on health, money, relationships or marriage.</p>
    </main>
  );
}
