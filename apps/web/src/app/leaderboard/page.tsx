import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { Button, Card, Mascot, Skeleton } from "@/components/ds";
import NicknameForm from "@/components/engagement/NicknameForm";
import { Disclaimer, Hero, Page } from "@/components/extras/ui";
import { myWeek, weeklyBoard } from "@/lib/engagement/questServer";
import { getProfile } from "@/lib/engagement/server";
import { addDays, prettyDay, weekStartIST } from "@/lib/engagement/time";
import { anonId } from "@/lib/server";

export const metadata: Metadata = { title: "Weekly Kalesh Quest leaderboard | AstroApocalypse" };

const MEDAL = ["var(--gold-400)", "var(--text-secondary)", "var(--saffron-500)"];
const fmt = (n: number) => n.toLocaleString("en-IN");

function Rank({ r }: { r: number }) {
  return r <= 3
    ? <span className="grid h-9 w-9 place-items-center rounded-pill border-2 t-data font-bold" style={{ borderColor: MEDAL[r - 1], color: MEDAL[r - 1] }}>{r}</span>
    : <span className="t-data grid h-9 w-9 place-items-center text-muted">{r}</span>;
}

async function Board() {
  await io();
  const anon = await anonId(false);
  const week = weekStartIST();
  const [rows, me, profile] = await Promise.all([weeklyBoard(50, week), anon ? myWeek(anon, week) : null, anon ? getProfile(anon, false) : null]);
  return (
    <div className="space-y-5">
      <p className="t-micro text-muted">Week of {prettyDay(week)} · resets {prettyDay(addDays(week, 7))}, <span className="t-mono-inline">12</span> am IST</p>
      {anon && !profile?.nickname && <NicknameForm />}
      {me && me.runs > 0 && (
        <Card className="flex items-center justify-between gap-4">
          <div>
            <p className="t-kicker">You{profile?.nickname ? ` · ${profile.nickname}` : ""}</p>
            <p className="t-h3 mt-1"><span className="t-mono-inline">{fmt(me.points)}</span> pts <span className="t-micro font-normal text-muted">· {me.runs} run{me.runs === 1 ? "" : "s"}</span></p>
          </div>
          {profile?.nickname ? (me.rank ? <Rank r={me.rank} /> : <span className="t-data text-muted">-</span>) : <span className="t-micro text-muted">Unranked</span>}
        </Card>
      )}
      <Card padding="none" className="overflow-hidden">
        {rows.length === 0 ? (
          <div className="flex flex-col items-center gap-3 p-8 text-center">
            <Mascot pose="sleep" size={96} />
            <p className="t-body text-secondary">Nobody on the board yet this week. Be the first legend.</p>
          </div>
        ) : (
          <ol className="divide-y divide-[var(--border-subtle)]">
            {rows.map((r) => (
              <li key={r.anon_id} className={`flex min-h-16 items-center justify-between gap-3 px-4 py-3 desk:px-6 ${r.anon_id === anon ? "bg-surface-3" : ""}`}>
                <span className="flex min-w-0 items-center gap-3"><Rank r={r.rank} /><span className="t-body-strong truncate">{r.nickname}</span></span>
                <span className="text-right">
                  <span className="t-data block font-bold">{fmt(r.points)}</span>
                  <span className="t-micro text-muted">{r.runs} run{r.runs === 1 ? "" : "s"}</span>
                </span>
              </li>
            ))}
          </ol>
        )}
      </Card>
    </div>
  );
}

export default function LeaderboardPage() {
  return (
    <Page narrow>
      <div className="flex items-end justify-between gap-4">
        <Hero kicker="Weekly Kalesh Quest" title="Leaderboard" />
        <span className="hidden shrink-0 desk:block"><Mascot pose="confident" size={120} /></span>
      </div>
      <div className="mt-6"><Suspense fallback={<Skeleton height={480} radius={24} />}><Board /></Suspense></div>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Button href="/quest" variant="primary" size="L" block>Play today&apos;s quest</Button>
        <Button href="/daily" variant="secondary" block iconLeft="moon">Daily forecast</Button>
      </div>
      <p className="t-legal mt-8 text-center text-muted">Sum of your daily ranked quest scores. Nicknames only. Points, never spend.</p>
      <Disclaimer className="mt-1" />
    </Page>
  );
}
