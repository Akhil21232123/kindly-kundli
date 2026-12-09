import "server-only";
import { q } from "../db";
import { weekStartIST } from "../engagement/time";
import { SIGNS } from "./content";
import { istDay } from "./seed";

export type Board = "daily" | "alltime" | "zodiac" | "friends";
export type Row = { rank: number; name: string; sign: number | null; score: number; runId: string; me: boolean };
export type BoardResult = {
  board: Board; title: string; resets: string; rows: Row[]; me: Row | null;
  neighbours: Row[]; gap: string | null; myBest: number | null; visible: boolean;
};

type Raw = { rk: string; anon_id: string; display_name: string; sign: number | null; score: number; id: string };

/**
 * Best run per player (ties: earlier run wins), then a window: top N plus me ±2.
 * Only named, non-hidden players appear; shadow-banned players only see themselves.
 */
async function bestPerPlayer(where: string, params: unknown[], me: string | null, topN = 20, extraJoin = "") {
  const meIdx = params.length + 1;
  const rows = await q<Raw>(
    `with best as (
       select distinct on (r.anon_id) r.anon_id, r.score, r.created_at, r.id
         from orbit_runs r ${extraJoin} where r.ranked and ${where}
        order by r.anon_id, r.score desc, r.created_at asc
     ), ranked as (
       select b.*, p.display_name, p.sign,
              row_number() over (order by b.score desc, b.created_at asc, b.anon_id) rk
         from best b join orbit_players p on p.anon_id = b.anon_id
        where p.display_name is not null and not p.hidden and (not p.banned or p.anon_id = $${meIdx})
     )
     select rk, anon_id, display_name, sign, score, id from ranked
      where rk <= ${topN} or abs(rk - coalesce((select rk from ranked where anon_id = $${meIdx}), -100)) <= 2
      order by rk`,
    [...params, me ?? ""],
  );
  return rows.map((r) => ({ rank: Number(r.rk), name: r.display_name, sign: r.sign, score: r.score, runId: r.id, me: r.anon_id === me }));
}

function window(all: Row[], topN = 20) {
  const me = all.find((r) => r.me) ?? null;
  const top = all.filter((r) => r.rank <= topN);
  const neighbours = me && me.rank > topN ? all.filter((r) => Math.abs(r.rank - me.rank) <= 2) : [];
  let gap: string | null = null;
  if (me) {
    const above = all.find((r) => r.rank === me.rank - 1);
    gap = above ? `${above.score - me.score + 1} point${above.score - me.score + 1 === 1 ? "" : "s"} to pass @${above.name}` : "You're #1. Everyone is chasing you now.";
  }
  return { rows: top, me, neighbours, gap };
}

async function myBest(where: string, params: unknown[], me: string | null) {
  if (!me) return null;
  const r = await q<{ s: number | null }>(`select max(r.score) s from orbit_runs r where r.ranked and ${where} and r.anon_id = $${params.length + 1}`, [...params, me]);
  return r[0]?.s ?? null;
}

async function visible(me: string | null) {
  if (!me) return false;
  const r = await q<{ v: boolean }>(`select (display_name is not null and not hidden) v from orbit_players where anon_id=$1`, [me]);
  return !!r[0]?.v;
}

export async function getBoard(board: Board, me: string | null): Promise<BoardResult | ZodiacResult> {
  if (board === "zodiac") return zodiacWars();
  let where: string, params: unknown[], title: string, resets: string, join = "";
  if (board === "daily") {
    where = `r.mode = 'daily' and r.day = $1`; params = [istDay()]; title = "Daily Doomsday"; resets = "Resets 00:00 IST";
  } else if (board === "alltime") {
    where = `r.mode = 'daily'`; params = []; title = "All-Time Hall of Fame"; resets = "Never resets";
  } else {
    // Friends: me + everyone linked by a duel, best in the last 7 days.
    where = `r.created_at > now() - interval '7 days' and (r.anon_id = $1 or r.anon_id in (select friend_id from orbit_friends where anon_id = $1))`;
    params = [me ?? ""]; title = "Friends (7 days)"; resets = "Rolling 7 days";
  }
  const all = await bestPerPlayer(where, params, me, 20, join);
  return { board, title, resets, ...window(all), myBest: await myBest(where, params, me), visible: await visible(me) };
}

export type ZodiacResult = {
  board: "zodiac"; title: string; resets: string;
  signs: { sign: number; name: string; emoji: string; avg: number; players: number; rank: number }[];
};

/** Zodiac Wars: weekly, average of each sign's top 5 player-bests, so small signs can win. */
export async function zodiacWars(): Promise<ZodiacResult> {
  const week = weekStartIST(istDay());
  const rows = await q<{ sign: number; avg: string; players: string }>(
    `with best as (
       select r.anon_id, r.sign, max(r.score) score from orbit_runs r
         join orbit_players p on p.anon_id = r.anon_id and not p.hidden and not p.banned
        where r.ranked and r.day >= $1::date and r.sign is not null
        group by r.anon_id, r.sign
     ), top as (
       select sign, score, row_number() over (partition by sign order by score desc) rn from best
     )
     select sign, avg(score) filter (where rn <= 5) avg, count(*) players from top group by sign`,
    [week],
  );
  const by = new Map(rows.map((r) => [Number(r.sign), r]));
  const signs = SIGNS.map(([name, emoji], i) => ({ sign: i, name, emoji, avg: Math.round(Number(by.get(i)?.avg ?? 0)), players: Number(by.get(i)?.players ?? 0), rank: 0 }))
    .sort((a, b) => b.avg - a.avg || b.players - a.players || a.sign - b.sign)
    .map((s, i) => ({ ...s, rank: i + 1 }));
  return { board: "zodiac", title: "Zodiac Wars", resets: "Weekly, Monday 00:00 IST · avg of each sign's top 5", signs };
}

/** Daily rank of a single run's player (for the death screen / share card). */
export async function dailyRankOf(anon: string, day: string) {
  const r = await q<{ rk: string; total: string; above_name: string | null; above_score: number | null; best: number }>(
    `with best as (
       select distinct on (r.anon_id) r.anon_id, r.score, r.created_at from orbit_runs r
        where r.ranked and r.mode='daily' and r.day=$1 order by r.anon_id, r.score desc, r.created_at asc
     ), ranked as (
       select b.*, p.display_name, row_number() over (order by b.score desc, b.created_at asc, b.anon_id) rk
         from best b join orbit_players p on p.anon_id=b.anon_id
        where (p.display_name is not null and not p.hidden and not p.banned) or p.anon_id = $2
     )
     select m.rk, (select count(*) from ranked) total, a.display_name above_name, a.score above_score, m.score best
       from ranked m left join ranked a on a.rk = m.rk - 1 where m.anon_id = $2`,
    [day, anon],
  );
  const x = r[0];
  if (!x) return null;
  return { rank: Number(x.rk), total: Number(x.total), aboveName: x.above_name, aboveScore: x.above_score, best: x.best };
}
