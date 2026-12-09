import "server-only";
import { q } from "../db";
import { makePlan, type Plan } from "./quest";
import { getProfile, getTransits, questChart } from "./server";
import { todayIST, weekStartIST } from "./time";

export const NONCE_RE = /^[A-Za-z0-9]{6,16}$/;

/** Scored run: seed (anon, day). Practice run: seed (anon, day, nonce). */
export async function planFor(anon: string, day: string, nonce: string | null): Promise<Plan> {
  const [t, p] = await Promise.all([getTransits(day), getProfile(anon)]);
  const seed = nonce ? `${anon}:${day}:p:${nonce}` : `${anon}:${day}:scored`;
  return makePlan(seed, day, t, questChart(p));
}

export type RunRow = { id: string; anon_id: string; day: string; practice: boolean; score: number; title: string; nickname: string | null };

export async function getRun(id: string): Promise<RunRow | null> {
  if (!/^[A-Za-z0-9]{6,16}$/.test(id)) return null;
  const r = await q<RunRow>(
    `select r.id, r.anon_id, to_char(r.day,'YYYY-MM-DD') as day, r.practice, r.score, r.title, p.nickname
     from quest_runs r left join engagement_profiles p on p.anon_id=r.anon_id where r.id=$1`, [id]);
  return r[0] ?? null;
}

export async function todaysScoredRun(anon: string) {
  const r = await q<{ id: string; score: number; title: string }>(
    `select id, score, title from quest_runs where anon_id=$1 and day=$2 and not practice`, [anon, todayIST()]);
  return r[0] ?? null;
}

export async function weeklyBoard(limit = 50, week = weekStartIST()) {
  return q<{ anon_id: string; nickname: string; points: number; runs: number; rank: number }>(
    `select r.anon_id, p.nickname, sum(r.score)::int points, count(*)::int runs,
            rank() over (order by sum(r.score) desc)::int rank
     from quest_runs r join engagement_profiles p on p.anon_id=r.anon_id
     where not r.practice and r.day >= $1 and r.day < ($1::date + 7) and p.nickname is not null
     group by r.anon_id, p.nickname order by points desc, min(r.created_at) limit $2`, [week, limit]);
}

export async function myWeek(anon: string, week = weekStartIST()) {
  const r = await q<{ points: number; runs: number }>(
    `select coalesce(sum(score),0)::int points, count(*)::int runs from quest_runs where anon_id=$1 and not practice and day >= $2 and day < ($2::date + 7)`, [anon, week]);
  const mine = r[0];
  const ahead = await q<{ n: number }>(
    `select count(*)::int n from (select r.anon_id from quest_runs r join engagement_profiles p on p.anon_id=r.anon_id
       where not r.practice and r.day >= $1 and r.day < ($1::date + 7) and p.nickname is not null and r.anon_id <> $2
       group by r.anon_id having sum(r.score) > $3) x`, [week, anon, mine.points]);
  return { ...mine, rank: mine.runs ? ahead[0].n + 1 : null };
}
