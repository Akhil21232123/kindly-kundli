import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import NicknameForm from "@/components/engagement/NicknameForm";
import { myWeek, weeklyBoard } from "@/lib/engagement/questServer";
import { getProfile } from "@/lib/engagement/server";
import { addDays, prettyDay, weekStartIST } from "@/lib/engagement/time";
import { anonId } from "@/lib/server";

export const metadata: Metadata = { title: "Weekly Kalesh Quest leaderboard | AstroApocalypse" };

async function Board() {
  await io();
  const anon = await anonId(false);
  const week = weekStartIST();
  const [rows, me, profile] = await Promise.all([weeklyBoard(50, week), anon ? myWeek(anon, week) : null, anon ? getProfile(anon, false) : null]);
  const medal = (r: number) => (r === 1 ? "🥇" : r === 2 ? "🥈" : r === 3 ? "🥉" : `#${r}`);
  return (
    <div className="space-y-4">
      <div className="text-center text-sm text-cream/60">Week of {prettyDay(week)} · resets {prettyDay(addDays(week, 7))}, 12 am IST</div>
      {anon && !profile?.nickname && <NicknameForm />}
      {me && me.runs > 0 && (
        <div className="card flex items-center justify-between p-4">
          <div><div className="text-xs uppercase tracking-widest text-cream/60">You{profile?.nickname ? ` · ${profile.nickname}` : ""}</div>
            <div className="font-display text-xl font-extrabold">{me.points} pts <span className="text-sm font-normal text-cream/60">· {me.runs} run{me.runs === 1 ? "" : "s"}</span></div></div>
          <div className="font-display text-2xl font-extrabold text-haldi">{profile?.nickname ? (me.rank ? medal(me.rank) : "-") : "unranked"}</div>
        </div>
      )}
      <div className="card divide-y divide-white/10 overflow-hidden">
        {rows.length === 0 && <div className="p-6 text-center text-sm text-cream/60">Nobody on the board yet this week. Be the first legend.</div>}
        {rows.map((r) => (
          <div key={r.anon_id} className={`flex items-center justify-between px-4 py-3 ${r.anon_id === anon ? "bg-haldi/10" : ""}`}>
            <div className="flex items-center gap-3"><span className="w-8 text-center font-bold">{medal(r.rank)}</span><span className="font-semibold">{r.nickname}</span></div>
            <div className="text-right"><div className="font-display font-extrabold">{r.points}</div><div className="text-[10px] text-cream/50">{r.runs} run{r.runs === 1 ? "" : "s"}</div></div>
          </div>
        ))}
      </div>
      <a href="/quest" className="btn-primary">Play today&apos;s quest</a>
    </div>
  );
}

export default function LeaderboardPage() {
  return (
    <main className="mx-auto w-full max-w-md space-y-5 px-5 pb-16 pt-6">
      <header className="flex items-center justify-end"><a href="/daily" className="rounded-full bg-white/10 px-3 py-2 text-xs font-semibold">🌙 Daily</a></header>
      <div className="text-center">
        <div className="text-xs uppercase tracking-widest text-haldi">Weekly Kalesh Quest</div>
        <h1 className="font-display text-4xl font-extrabold">Leaderboard</h1>
      </div>
      <Suspense fallback={<div className="card h-96 animate-pulse" />}><Board /></Suspense>
      <p className="text-center text-xs text-cream/50">Sum of your daily ranked quest scores. Nicknames only. Points, never spend. For entertainment only.</p>
    </main>
  );
}
