"use client";

import { useEffect, useState } from "react";
import { signName } from "@/lib/orbit/content";

type Row = { rank: number; name: string; sign: number | null; score: number; runId: string; me: boolean };
type BoardRes = { board: string; title: string; resets: string; rows: Row[]; me: Row | null; neighbours: Row[]; gap: string | null; myBest: number | null; visible: boolean };
type ZodiacRes = { board: "zodiac"; title: string; resets: string; signs: { sign: number; name: string; emoji: string; avg: number; players: number; rank: number }[] };

const TABS = [["daily", "Daily"], ["alltime", "All-Time"], ["zodiac", "Zodiac"], ["friends", "Friends"]] as const;

export default function Boards() {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("daily");
  const [data, setData] = useState<BoardRes | ZodiacRes | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let live = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- show the loader while the new tab fetches
    setLoading(true);
    fetch(`/api/orbit/leaderboard?board=${tab}`, { cache: "no-store" }).then((r) => r.json()).then((d) => { if (live) { setData(d); setLoading(false); } }).catch(() => setLoading(false));
    return () => { live = false; };
  }, [tab]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-1 rounded-full border border-subtle bg-surface-1 p-1 text-[13px] font-bold" role="tablist">
        {TABS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} type="button" onClick={() => setTab(id)}
            className={`tap rounded-full border-[1.5px] px-1 ${tab === id ? "border-gold-400 bg-surface-3 text-primary" : "border-transparent text-secondary"}`}>{label}</button>
        ))}
      </div>
      {loading || !data ? <div className="py-16 text-center text-cream/50">Counting the survivors...</div> : data.board === "zodiac" ? (
        <Zodiac d={data as ZodiacRes} />
      ) : (
        <Table d={data as BoardRes} tab={tab} />
      )}
    </div>
  );
}

function RowView({ r }: { r: Row }) {
  return (
    <li className={`flex items-center gap-3 rounded-2xl px-3 py-2 ${r.me ? "bg-surface-3 ring-1 ring-gold-400/60" : ""}`}>
      <span className={`t-data w-8 text-right font-bold ${r.rank <= 3 ? "text-gold-400" : "text-muted"}`}>{r.rank}</span>
      <a href={`/orbit/r/${r.runId}`} className="min-h-12 flex-1 truncate py-3 font-semibold">{r.name}{r.me ? " (you)" : ""}{signName(r.sign) ? <span className="t-micro ml-2 font-normal text-muted">{signName(r.sign)}</span> : null}</a>
      <span className="t-data text-lg font-bold">{r.score}</span>
    </li>
  );
}

function Table({ d, tab }: { d: BoardRes; tab: string }) {
  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between">
        <h2 className="font-display text-xl font-extrabold">{d.title}</h2>
        <span className="text-[11px] text-cream/50">{d.resets} · ties: earlier run wins</span>
      </div>
      {d.rows.length === 0 ? (
        <div className="card p-6 text-center text-sm text-cream/70">
          {tab === "friends" ? "No friends yet. Send a duel link from the death screen: anyone who plays it joins this board." : "Nobody on the board yet. The throne is literally empty."}
        </div>
      ) : (
        <ol className="card space-y-0.5 p-2">{d.rows.map((r) => <RowView key={r.rank} r={r} />)}</ol>
      )}
      {d.neighbours.length > 0 && (
        <>
          <div className="text-center text-xs text-cream/40">· · ·</div>
          <ol className="card space-y-0.5 p-2">{d.neighbours.map((r) => <RowView key={r.rank} r={r} />)}</ol>
        </>
      )}
      {d.me && d.gap && <p className="text-center text-sm font-semibold text-haldi">{d.gap}</p>}
      {!d.visible && (
        <p className="card p-3 text-center text-sm text-cream/75">
          {d.myBest != null ? `Your best here is ${d.myBest}. ` : ""}Set a display name in the <a href="/orbit/codex" className="underline">Codex</a> to appear on public boards.
        </p>
      )}
    </div>
  );
}

function Zodiac({ d }: { d: ZodiacRes }) {
  const max = Math.max(1, ...d.signs.map((s) => s.avg));
  return (
    <div className="space-y-3">
      <div>
        <h2 className="font-display text-xl font-extrabold">{d.title}</h2>
        <p className="text-[11px] text-cream/50">{d.resets}. Small signs can win. Your sign is cosmetic: it never changes difficulty.</p>
      </div>
      <ol className="card space-y-1 p-3">
        {d.signs.map((s) => (
          <li key={s.sign} className="flex items-center gap-2 text-sm">
            <span className="w-6 text-right font-bold text-cream/60">{s.rank}</span>
            <span className="w-28 truncate">{s.name}</span>
            <span className="relative h-3 flex-1 overflow-hidden rounded-full bg-white/10">
              <span className="absolute inset-y-0 left-0 rounded-full bg-nebula-500" style={{ width: `${(s.avg / max) * 100}%` }} />
            </span>
            <span className="t-data w-12 text-right font-bold">{s.avg || "-"}</span>
            <span className="w-8 text-right text-[10px] text-cream/40">{s.players}p</span>
          </li>
        ))}
      </ol>
      <p className="text-center text-[11px] text-cream/50">For entertainment only. <a href="/daily" className="underline">See your sign&apos;s daily forecast →</a></p>
    </div>
  );
}
