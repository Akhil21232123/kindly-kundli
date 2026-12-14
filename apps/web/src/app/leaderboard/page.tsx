import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { Button, Skeleton } from "@/components/ds";
import NicknameForm from "@/components/engagement/NicknameForm";
import { Disclaimer, Hero, Page, Strip } from "@/components/extras/ui";
import { myWeek, weeklyBoard } from "@/lib/engagement/questServer";
import { getProfile } from "@/lib/engagement/server";
import { addDays, prettyDay, weekStartIST } from "@/lib/engagement/time";
import { anonId } from "@/lib/server";

export const metadata: Metadata = { title: "Weekly Kalesh Quest leaderboard | AstroApocalypse" };

const fmt = (n: number) => n.toLocaleString("en-IN");

async function Board() {
  await io();
  const anon = await anonId(false);
  const week = weekStartIST();
  const [rows, me, profile] = await Promise.all([weeklyBoard(50, week), anon ? myWeek(anon, week) : null, anon ? getProfile(anon, false) : null]);
  const meOnBoard = rows.some((r) => r.anon_id === anon);
  return (
    <div className="space-y-8">
      <Strip n="LB" name={`Week of ${prettyDay(week)}`} right={`Resets ${prettyDay(addDays(week, 7))} · 00:00 IST`} />
      {anon && !profile?.nickname && <NicknameForm />}
      <table className="x-table">
        <caption>TAB. 01 — Weekly points · {rows.length} ranked</caption>
        <thead><tr><th style={{ width: 56 }}>Rank</th><th>Nickname</th><th className="num">Runs</th><th className="num">Points</th></tr></thead>
        <tbody>
          {rows.length === 0 ? (
            <tr><td colSpan={4} className="txt x-muted">Nobody on the board yet this week. First ranked run takes the top row.</td></tr>
          ) : rows.map((r) => (
            <tr key={r.anon_id} className={r.anon_id === anon ? "is-me" : ""}>
              <td className={r.rank <= 3 ? "" : "x-muted"}>{r.rank <= 3 ? <b>{String(r.rank).padStart(2, "0")}</b> : String(r.rank).padStart(2, "0")}</td>
              <td className="truncate">{r.nickname}{r.anon_id === anon ? <span className="x-muted"> (you)</span> : null}</td>
              <td className="num">{r.runs}</td>
              <td className="num"><b>{fmt(r.points)}</b></td>
            </tr>
          ))}
          {me && me.runs > 0 && !meOnBoard && (
            <tr className="is-me">
              <td className="x-muted">{me.rank && profile?.nickname ? String(me.rank).padStart(2, "0") : "—"}</td>
              <td>{profile?.nickname ?? "You"} <span className="x-muted">({profile?.nickname ? "you" : "unranked: set a nickname"})</span></td>
              <td className="num">{me.runs}</td>
              <td className="num"><b>{fmt(me.points)}</b></td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default function LeaderboardPage() {
  return (
    <Page narrow>
      <Hero kicker="Weekly Kalesh Quest" title="Leaderboard" size="m" />
      <div className="mt-10"><Suspense fallback={<Skeleton height={480} radius={0} />}><Board /></Suspense></div>
      <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Button href="/quest" variant="primary" size="L" block>Play today&apos;s quest</Button>
        <Button href="/daily" variant="secondary" block>Daily forecast</Button>
      </div>
      <Disclaimer extra="Sum of daily ranked scores · points, never spend" />
    </Page>
  );
}
