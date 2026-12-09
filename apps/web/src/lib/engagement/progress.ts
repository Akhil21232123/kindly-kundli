import "server-only";
import { q } from "../db";
import { earnCoinsDetailed, getCoinBalance } from "./coins";
import { addDays, todayIST, weekStartIST } from "./time";

/** Graha Streak, XP, levels and badges (PRD 6). */

export const LEVELS = [
  { name: "Rookie Rashi", xp: 0 },
  { name: "Lagna Learner", xp: 150 },
  { name: "Kundli Kid", xp: 400 },
  { name: "Graha Guru", xp: 900 },
  { name: "Cosmic Chaos Legend", xp: 2000 },
] as const;

export const BADGES: Record<string, { name: string; emoji: string; how: string }> = {
  first_kalesh: { name: "First Kalesh", emoji: "💥", how: "Ran your first compatibility check" },
  ex_slayer: { name: "Ex Slayer", emoji: "🥀", how: "Checked compatibility with an ex" },
  squad_starter: { name: "Squad Starter", emoji: "👯", how: "Made a squad report" },
  roast_master: { name: "Roast Master", emoji: "🔥", how: "Roasted 3 people" },
  streak_3: { name: "3-Day Streak", emoji: "🌙", how: "Graha Streak of 3 days" },
  streak_7: { name: "7-Day Streak", emoji: "🪐", how: "Graha Streak of 7 days" },
  streak_30: { name: "30-Day Streak", emoji: "🌌", how: "Graha Streak of 30 days" },
  first_quest: { name: "Quest Rookie", emoji: "🎮", how: "Finished a Kalesh Quest" },
  peace_pandit: { name: "Peace Pandit", emoji: "🧘", how: "Scored 850+ in Kalesh Quest" },
  main_character: { name: "Main Character", emoji: "📸", how: "Shared 5 cards" },
};

const MILESTONES = [
  { days: 3, badge: "streak_3", coins: 10, xp: 20 },
  { days: 7, badge: "streak_7", coins: 25, xp: 50 },
  { days: 30, badge: "streak_30", coins: 50, xp: 200 },
];

export function levelFor(xp: number) {
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1].xp) i++;
  const next = LEVELS[i + 1] ?? null;
  const floor = LEVELS[i].xp;
  return { index: i, name: LEVELS[i].name, xp, next: next?.name ?? null, nextAt: next?.xp ?? null,
    progress: next ? (xp - floor) / (next.xp - floor) : 1 };
}

async function addXp(anon: string, xp: number, reason: string, key: string) {
  const r = await q(`insert into xp_ledger(anon_id, xp, reason, idempotency_key) values ($1,$2,$3,$4) on conflict (idempotency_key) do nothing returning 1`, [anon, xp, reason, key]);
  return r.length ? xp : 0;
}

async function award(anon: string, badge: string) {
  const r = await q(`insert into engagement_badges(anon_id, badge) values ($1,$2) on conflict do nothing returning 1`, [anon, badge]);
  return r.length > 0;
}

export async function getXp(anon: string) {
  const r = await q<{ s: string | null }>(`select sum(xp) s from xp_ledger where anon_id=$1`, [anon]);
  return Number(r[0]?.s ?? 0);
}

/**
 * Streak is computed from active days. If today has no activity yet, counting starts from
 * yesterday (today isn't a miss until it's over). A single missed day is bridged by the weekly
 * free streak freeze: at most one per Monday-starting IST week (of the missed day).
 */
export async function getStreak(anon: string, today = todayIST()) {
  const rows = await q<{ day: string }>(`select to_char(day,'YYYY-MM-DD') as day from engagement_days where anon_id=$1 and day <= $2 order by day desc limit 400`, [anon, today]);
  const S = new Set(rows.map((r) => r.day));
  const activeToday = S.has(today);
  let cur = activeToday ? today : addDays(today, -1);
  let count = 0, start = cur;
  const frozenWeeks = new Set<string>();
  const frozenDays: string[] = [];
  for (;;) {
    if (S.has(cur)) { count++; start = cur; cur = addDays(cur, -1); continue; }
    const wk = weekStartIST(cur);
    if (count > 0 && !frozenWeeks.has(wk) && S.has(addDays(cur, -1))) { frozenWeeks.add(wk); frozenDays.push(cur); cur = addDays(cur, -1); continue; }
    break;
  }
  const thisWeek = weekStartIST(today);
  return { current: count, activeToday, startDay: count ? start : null, frozenDays,
    freezeAvailable: !frozenDays.some((d) => weekStartIST(d) === thisWeek) };
}

/** Badges derivable from facts in other agents' tables (scans/roasts/squads). Safe if tables don't exist. */
export async function syncDerivedBadges(anon: string): Promise<string[]> {
  const out: string[] = [];
  try {
    const r = await q<{ n: string; ex: boolean }>(`select count(*) n, bool_or(mode='ex') ex from scans where anon_id=$1`, [anon]);
    if (Number(r[0].n) > 0 && (await award(anon, "first_kalesh"))) out.push("first_kalesh");
    if (r[0].ex && (await award(anon, "ex_slayer"))) out.push("ex_slayer");
  } catch {}
  for (const [table, badge, min] of [["roasts", "roast_master", 3], ["squads", "squad_starter", 1]] as const) {
    try {
      const has = await q(`select 1 from information_schema.columns where table_name=$1 and column_name='anon_id'`, [table]);
      if (!has.length) continue;
      const r = await q<{ n: string }>(`select count(*) n from ${table} where anon_id=$1`, [anon]);
      if (Number(r[0].n) >= min && (await award(anon, badge))) out.push(badge);
    } catch {}
  }
  return out;
}

export type ActionResult = { coins: number; xp: number; newBadges: string[]; streak: number; already: boolean };

/**
 * Record an engagement event. Idempotent per action/day (or per meta.id). Other pages may call:
 *   daily_checkin | quest_complete {runId, score} | quest_practice | share_card {kind}
 *   scan_created {id, mode} | roast_created {id} | squad_created {id} | payment_success {id} | referral_buy {id}
 */
export async function recordAction(anon: string, action: string, meta: Record<string, unknown> = {}): Promise<ActionResult> {
  const day = todayIST();
  const id = typeof meta.id === "string" || typeof meta.id === "number" ? String(meta.id).slice(0, 64) : null;
  let coins = 0, xp = 0, already = false;
  const badges: string[] = [];
  const markDay = () => q(`insert into engagement_days(anon_id, day) values ($1,$2) on conflict do nothing`, [anon, day]);

  switch (action) {
    case "daily_checkin": {
      await markDay();
      coins += await earnCoinsDetailed(anon, 5, "checkin", `checkin:${anon}:${day}`);
      const x = await addXp(anon, 10, action, `xp:checkin:${anon}:${day}`);
      already = x === 0;
      xp += x;
      break;
    }
    case "quest_complete": {
      await markDay();
      const score = Math.max(0, Math.min(1000, Number(meta.score) || 0));
      coins += await earnCoinsDetailed(anon, 10, "quest", `quest:${anon}:${day}`);
      xp += await addXp(anon, 20 + Math.floor(score / 50), action, `xp:quest:${anon}:${day}`);
      if (await award(anon, "first_quest")) badges.push("first_quest");
      if (score >= 850 && (await award(anon, "peace_pandit"))) badges.push("peace_pandit");
      break;
    }
    case "quest_practice":
      xp += await addXp(anon, 2, action, `xp:practice:${anon}:${day}`);
      break;
    case "share_card": {
      const n = Number((await q<{ n: string }>(`select count(*) n from xp_ledger where anon_id=$1 and idempotency_key like $2`, [anon, `xp:share:${anon}:${day}:%`]))[0].n);
      if (n < 2) {
        xp += await addXp(anon, 5, action, `xp:share:${anon}:${day}:${n}`);
        coins += await earnCoinsDetailed(anon, 3, "share", `share:${anon}:${day}:${n}`);
      }
      const total = Number((await q<{ n: string }>(`select count(*) n from xp_ledger where anon_id=$1 and reason='share_card'`, [anon]))[0].n);
      if (total >= 5 && (await award(anon, "main_character"))) badges.push("main_character");
      break;
    }
    case "scan_created": xp += id ? await addXp(anon, 15, action, `xp:scan:${id}`) : 0; break;
    case "roast_created": xp += id ? await addXp(anon, 10, action, `xp:roast:${id}`) : 0; break;
    case "squad_created": xp += id ? await addXp(anon, 15, action, `xp:squad:${id}`) : 0; break;
    case "payment_success": xp += id ? await addXp(anon, 30, action, `xp:pay:${id}`) : 0; break;
    case "referral_buy": xp += id ? await addXp(anon, 25, action, `xp:ref:${id}`) : 0; break;
    default: break;
  }

  const streak = await getStreak(anon, day);
  if (action === "daily_checkin" || action === "quest_complete") {
    for (const m of MILESTONES) {
      if (streak.current < m.days) continue;
      if (await award(anon, m.badge)) badges.push(m.badge);
      // bonus once per streak run (keyed by the run's first day)
      coins += await earnCoinsDetailed(anon, m.coins, "streak_bonus", `streak:${m.days}:${anon}:${streak.startDay}`);
      xp += await addXp(anon, m.xp, "streak_bonus", `xp:streak:${m.days}:${anon}:${streak.startDay}`);
    }
  }
  badges.push(...(await syncDerivedBadges(anon)));
  return { coins, xp, newBadges: badges, streak: streak.current, already };
}

export async function getProgress(anon: string) {
  const [xp, coins, streak, badges] = await Promise.all([
    getXp(anon), getCoinBalance(anon), getStreak(anon),
    q<{ badge: string }>(`select badge from engagement_badges where anon_id=$1 order by earned_at`, [anon]),
  ]);
  return { level: levelFor(xp), coins, streak, badges: badges.map((b) => b.badge) };
}
