import Logo from "@/components/Logo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ChallengeForm from "@/components/growth/ChallengeForm";
import type { Chart } from "@/lib/astro";
import { q } from "@/lib/db";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "You've been challenged | AstroApocalypse", robots: { index: false } };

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
      <div className="card space-y-3 p-6 text-center">
        <div className="font-display text-2xl font-extrabold">This challenge expired</div>
        <p className="text-sm text-cream/70">Birth details auto-delete after 30 days, so this link can&apos;t be used anymore.</p>
        <a href="/" className="btn-primary">Start your own check</a>
      </div>
    );
  }
  return (
    <>
      <div className="card space-y-3 p-5">
        <div className="font-display text-2xl font-extrabold leading-tight">{nick} challenged you 👀</div>
        <p className="text-sm text-cream/75">See how your stars match. Enter only your own details; theirs are already in.</p>
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-full bg-white/10 px-3 py-1">☀️ {s.chart.sun_sign_western}</span>
          <span className="rounded-full bg-white/10 px-3 py-1">🌙 {s.chart.moon.rashi} moon</span>
        </div>
      </div>
      <ChallengeForm scanId={id} sharerNick={nick} />
    </>
  );
}

export default function Page(props: Props) {
  return (
    <main className="mx-auto w-full max-w-md space-y-5 px-5 pb-16 pt-6">
      <Logo />
      <Suspense fallback={<p className="p-8 text-center text-cream/70">Reading the stars…</p>}>
        <Challenge {...props} />
      </Suspense>
      <p className="pt-4 text-center text-xs text-cream/45">For entertainment only. Not advice on health, money, relationships or marriage.</p>
    </main>
  );
}
