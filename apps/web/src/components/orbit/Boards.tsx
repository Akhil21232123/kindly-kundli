"use client";
import "@/components/extras/extras.css";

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
    <div className="space-y-6">
      <div className="grid grid-cols-4 border border-ink" role="tablist">
        {TABS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} type="button" onClick={() => setTab(id)}
            className={`x-label tap px-1 ${tab === id ? "bg-ink !text-paper" : "!text-ink hover:bg-paper-2"}`}>{label}</button>
        ))}
      </div>
      {loading || !data ? <p className="x-mono py-16 text-center text-[13px]">› COUNTING THE SURVIVORS <span className="cl-blink" aria-hidden>■</span></p> : data.board === "zodiac" ? (
        <Zodiac d={data as ZodiacRes} />
      ) : (
        <Table d={data as BoardRes} tab={tab} />
      )}
    </div>
  );
}

function Rows({ rows }: { rows: Row[] }) {
  return (
    <>
      {rows.map((r) => (
        <tr key={r.rank} className={r.me ? "is-me" : ""}>
          <td className={r.rank <= 3 ? "" : "x-muted"} style={{ width: 56 }}>{r.rank <= 3 ? <b>{String(r.rank).padStart(2, "0")}</b> : String(r.rank).padStart(2, "0")}</td>
          <td className="truncate"><a href={`/orbit/r/${r.runId}`} className="hover:underline">{r.name}{r.me ? " (you)" : ""}</a>{signName(r.sign) ? <span className="x-muted"> · {signName(r.sign)}</span> : null}</td>
          <td className="num"><b>{r.score}</b></td>
        </tr>
      ))}
    </>
  );
}

function Table({ d, tab }: { d: BoardRes; tab: string }) {
  return (
    <div className="space-y-4">
      <table className="x-table">
        <caption>TAB. — {d.title} · {d.resets} · ties: earlier run wins</caption>
        <thead><tr><th>Rank</th><th>Player</th><th className="num">Score</th></tr></thead>
        <tbody>
          {d.rows.length === 0 ? (
            <tr><td colSpan={3} className="txt x-muted">{tab === "friends" ? "No friends yet. Send a duel link from the death screen: anyone who plays it joins this board." : "Nobody on the board yet. The top row is free."}</td></tr>
          ) : <Rows rows={d.rows} />}
          {d.neighbours.length > 0 && <tr><td colSpan={3} className="x-muted text-center">· · ·</td></tr>}
          {d.neighbours.length > 0 && <Rows rows={d.neighbours} />}
        </tbody>
      </table>
      {d.me && d.gap && <p className="x-label !text-ink">{d.gap}</p>}
      {!d.visible && (
        <p className="x-notice">
          {d.myBest != null ? `Your best here is ${d.myBest}. ` : ""}Set a display name in the <a href="/orbit/codex">Codex</a> to appear on public boards.
        </p>
      )}
    </div>
  );
}

function Zodiac({ d }: { d: ZodiacRes }) {
  const max = Math.max(1, ...d.signs.map((s) => s.avg));
  return (
    <div className="space-y-4">
      <table className="x-table">
        <caption>TAB. — {d.title} · {d.resets}</caption>
        <thead><tr><th>Rank</th><th>Sign</th><th className="max-[430px]:hidden">Avg</th><th className="num">Score</th><th className="num">Players</th></tr></thead>
        <tbody>
          {d.signs.map((s) => (
            <tr key={s.sign}>
              <td className="x-muted" style={{ width: 56 }}>{String(s.rank).padStart(2, "0")}</td>
              <td>{s.name}</td>
              <td className="max-[430px]:hidden" style={{ width: "35%" }}><span className="x-bar"><i style={{ width: `${(s.avg / max) * 100}%` }} /></span></td>
              <td className="num"><b>{s.avg || "—"}</b></td>
              <td className="num x-muted">{s.players}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="x-notice">Small signs can win. Your sign is cosmetic: it never changes difficulty. <a href="/daily">See your sign&apos;s daily forecast →</a></p>
    </div>
  );
}
