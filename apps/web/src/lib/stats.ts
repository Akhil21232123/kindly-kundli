/**
 * Owner analytics (31 Dec): read-only numbers from our own tables (events + orders). No names, no birth data.
 * Visitors = distinct anon cookie (or browser session when the cookie is not set yet). Days are India time.
 * Revenue counts real Razorpay orders only; owner comps (`comp_` ids) are counted separately.
 */
import "server-only";
import { q } from "@/lib/db";

const TODAY = `(date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata')`;
const WHO = `coalesce(anon_id, props->>'session_id')`;
export const MADE = ["id_created", "check_created", "pair_created", "year_created", "numerology_created", "ask_created", "decide_created"];
const REAL = `razorpay_order_id not like 'comp\\_%'`;

type Win = { today: number; d7: number; d30: number };
export type Summary = { visitors: Win; views: Win; made: Win; checkouts: Win; paid: Win; revenue: Win; comps: number };
export type Day = { day: string; visitors: number; views: number; made: number; checkouts: number; paid: number; revenue: number };

const n = (x: unknown) => Number(x ?? 0);
const win = (r: Record<string, unknown>, k: string): Win => ({ today: n(r[`${k}_t`]), d7: n(r[`${k}_7`]), d30: n(r[`${k}_30`]) });

export async function summary(): Promise<Summary> {
  const f = (cond: string, agg: string, k: string) =>
    [`${TODAY}`, `now() - interval '7 days'`, `now() - interval '30 days'`]
      .map((since, i) => `${agg} filter (where ${cond} and created_at >= ${since}) as ${k}_${["t", "7", "30"][i]}`).join(",\n");
  const [e] = await q<Record<string, unknown>>(
    `select ${f("name='page_view'", `count(distinct ${WHO})`, "v")},
            ${f("name='page_view'", "count(*)", "pv")},
            ${f("name = any($1)", "count(*)", "m")},
            ${f("name='checkout_opened'", "count(*)", "c")}
       from events where created_at > now() - interval '30 days'`, [MADE]);
  const g = (since: string, k: string) =>
    `count(*) filter (where paid_at >= ${since}) as p_${k}, coalesce(sum(amount_paise) filter (where paid_at >= ${since}),0) as r_${k}`;
  const [o] = await q<Record<string, unknown>>(
    `select ${g(TODAY, "t")}, ${g("now() - interval '7 days'", "7")}, ${g("now() - interval '30 days'", "30")}
       from orders where status='paid' and ${REAL} and paid_at > now() - interval '30 days'`);
  const [c] = await q<{ n: string }>(`select count(*) as n from orders where status='paid' and not (${REAL}) and paid_at > now() - interval '30 days'`);
  return {
    visitors: win(e, "v"), views: win(e, "pv"), made: win(e, "m"), checkouts: win(e, "c"),
    paid: win(o, "p"), revenue: { today: n(o.r_t) / 100, d7: n(o.r_7) / 100, d30: n(o.r_30) / 100 }, comps: n(c?.n),
  };
}

export async function days(count = 14): Promise<Day[]> {
  const rows = await q<Record<string, unknown>>(
    `with d as (select ((now() at time zone 'Asia/Kolkata')::date - i) as day from generate_series(0, $1::int - 1) i),
          e as (select (created_at at time zone 'Asia/Kolkata')::date as day,
                       count(distinct ${WHO}) filter (where name='page_view') as visitors,
                       count(*) filter (where name='page_view') as views,
                       count(*) filter (where name = any($2)) as made,
                       count(*) filter (where name='checkout_opened') as checkouts
                  from events where created_at > now() - make_interval(days => $1::int + 1) group by 1),
          o as (select (paid_at at time zone 'Asia/Kolkata')::date as day, count(*) as paid, sum(amount_paise) as rev
                  from orders where status='paid' and ${REAL} and paid_at > now() - make_interval(days => $1::int + 1) group by 1)
     select to_char(d.day, 'Dy DD Mon') as day, e.visitors, e.views, e.made, e.checkouts, o.paid, o.rev
       from d left join e using (day) left join o using (day) order by d.day desc`, [count, MADE]);
  return rows.map((r) => ({ day: String(r.day), visitors: n(r.visitors), views: n(r.views), made: n(r.made), checkouts: n(r.checkouts), paid: n(r.paid), revenue: n(r.rev) / 100 }));
}

/** Last 7 days, distinct people at each step. */
export async function funnel() {
  const [r] = await q<Record<string, unknown>>(
    `select count(distinct ${WHO}) filter (where name='page_view') as visited,
            count(distinct anon_id) filter (where name = any($1)) as made,
            count(distinct anon_id) filter (where name='checkout_opened') as checkout
       from events where created_at > now() - interval '7 days'`, [MADE]);
  const [p] = await q<{ n: string }>(`select count(distinct coalesce(anon_id, user_id::text, id::text)) as n from orders where status='paid' and ${REAL} and paid_at > now() - interval '7 days'`);
  return { visited: n(r.visited), made: n(r.made), checkout: n(r.checkout), paid: n(p?.n) };
}

export async function madeByKind() {
  return (await q<{ name: string; n: string }>(
    `select name, count(*) as n from events where name = any($1) and created_at > now() - interval '7 days' group by 1 order by 2 desc`, [MADE],
  )).map((r) => ({ name: r.name, n: n(r.n) }));
}

export async function topPages(limit = 15) {
  return (await q<{ route: string; views: string; visitors: string }>(
    `select regexp_replace(coalesce(props->>'route', props->>'page', '?'), '^/(id|forecast|check|ask|decide|gift|r|s|c|v|k|roast|decode|squad|group|numerology)/(?!new$|exam$)[A-Za-z0-9_-]{4,}', '/\\1/[id]') as route, count(*) as views, count(distinct ${WHO}) as visitors
       from events where name='page_view' and created_at > now() - interval '7 days' group by 1 order by 2 desc limit $1`, [limit],
  )).map((r) => ({ route: r.route, views: n(r.views), visitors: n(r.visitors) }));
}

/** Where visits came from: the first page view of each visit (UTM source when the link had one). */
export async function sources() {
  return (await q<{ src: string; visits: string }>(
    `select coalesce(nullif(props->>'utm_source',''), props->>'referrer_type', 'direct') as src, count(distinct props->>'session_id') as visits
       from events where name='page_view' and created_at > now() - interval '7 days' and coalesce(props->>'referrer_type','direct') <> 'internal'
      group by 1 order by 2 desc limit 12`,
  )).map((r) => ({ src: r.src, visits: n(r.visits) }));
}

export async function devices() {
  return (await q<{ d: string; visits: string }>(
    `select coalesce(props->>'device_class','?') as d, count(distinct props->>'session_id') as visits
       from events where name='page_view' and created_at > now() - interval '7 days' group by 1 order by 2 desc`,
  )).map((r) => ({ d: r.d, visits: n(r.visits) }));
}

export async function revenueByProduct() {
  return (await q<{ product: string; n: string; rev: string }>(
    `select product, count(*) as n, coalesce(sum(amount_paise),0) as rev from orders
      where status='paid' and ${REAL} and paid_at > now() - interval '30 days' group by 1 order by 3 desc`,
  )).map((r) => ({ product: r.product, n: n(r.n), revenue: n(r.rev) / 100 }));
}

/** Latest orders of any status (a `created` order is a checkout that was opened and not paid). Real orders only. */
export async function recentOrders(limit = 20) {
  return (await q<{ at: string; product: string; amount: number; status: string }>(
    `select to_char(created_at at time zone 'Asia/Kolkata', 'DD Mon HH24:MI') as at, product, amount_paise as amount, status
       from orders where ${REAL} order by created_at desc limit $1`, [limit],
  )).map((r) => ({ ...r, amount: n(r.amount) / 100 }));
}
