-- Daily Kalesh v2 (16 Dec): paid "Full day report" (one day, one person) and the 30-day pass (same person, one-time,
-- no auto-debit). Bought like any row product: the client creates a daily_passes row, /api/checkout prices it from
-- lib/products.ts (orders.target_id = daily_passes.id), markPaid sets paid. Entitlement is read through the PAID ORDER
-- (orders.status = 'paid'), so a refund (webhook: status = 'refunded') revokes it, and the range comes from the order's
-- product (daily_day = start_day only, daily_pass30 = start_day .. start_day + 29), never from the client.
create table if not exists daily_passes (
  id          text primary key,
  paid        boolean not null default false,
  kind        text not null check (kind in ('day', 'pass30')),
  anon_id     text not null,              -- buyer device (merged into the account's anon on sign-in)
  user_id     uuid,
  -- whose day: 'c:<cosmic id>' (one of their skies) or 'r:<moon 0-11>:<nakshatra 0-26 | x>' (a chosen Chandra rashi)
  subject     text not null check (subject ~ '^(c:[A-Za-z0-9_-]{4,32}|r:\d{1,2}:(\d{1,2}|x))$'),
  start_day   date not null,              -- IST calendar day the report / pass starts
  created_at  timestamptz not null default now()
);
create index if not exists daily_passes_anon_idx on daily_passes(anon_id, subject);
create index if not exists daily_passes_user_idx on daily_passes(user_id, subject) where user_id is not null;

-- AI-written full report, one per (day, Chandra rashi, janma nakshatra or none, city): every reader with the same
-- inputs that day shares one AI call. No birth data, no person: only the computed key.
create table if not exists daily_reports (
  key         text primary key,           -- 'YYYY-MM-DD:<rashi>:<nak|x>:<place id|delhi>'
  day         date not null,
  copy        jsonb not null,
  created_at  timestamptz not null default now()
);
create index if not exists daily_reports_day_idx on daily_reports(day);

alter table daily_passes enable row level security;
alter table daily_reports enable row level security;

-- Referral rewards: a ₹10 day report is below the ₹20 "real purchase" floor, so it must not count as the friend's
-- first order either (otherwise a ₹10 report would make their later ₹49 match "not_first"). Same function as 0015
-- with one change: the first-order check ignores orders under ₹20.
create or replace function grant_referral_reward(p_order_id bigint) returns text language plpgsql as $$
declare
  o orders%rowtype;
  r referrals%rowtype;
  n_month integer;
begin
  select * into o from orders where id = p_order_id and status = 'paid';
  if not found or o.anon_id is null then return 'no_order'; end if;

  select * into r from referrals where referred_anon = o.anon_id for update;
  if not found then return 'not_referred'; end if;
  if r.status <> 'joined' then return 'already_' || r.status; end if;
  if r.referrer_user_id is null then return 'legacy'; end if;        -- 0003-era rows: no account behind them
  -- same person: same account or same device identity
  if r.referrer_anon = o.anon_id or (o.user_id is not null and o.user_id = r.referrer_user_id) then
    update referrals set status = 'ineligible' where referred_anon = r.referred_anon;
    return 'self';
  end if;
  -- a real purchase (not a ₹1 order squeezed by credits, not a ₹10 day report)
  if o.amount_paise < 2000 then return 'too_small'; end if;
  -- only the friend's FIRST real paid order counts (orders under ₹20 are ignored here)
  if exists (select 1 from orders where anon_id = o.anon_id and id <> o.id and amount_paise >= 2000
             and status in ('paid','refunded') and paid_at <= o.paid_at) then
    update referrals set status = 'ineligible' where referred_anon = r.referred_anon;
    return 'not_first';
  end if;

  perform pg_advisory_xact_lock(hashtext('referrer:' || r.referrer_user_id::text));
  select count(*) into n_month from match_credits mc
   where mc.kind = 'referral' and mc.user_id = r.referrer_user_id
     and date_trunc('month', mc.created_at at time zone 'Asia/Kolkata') = date_trunc('month', now() at time zone 'Asia/Kolkata');
  if n_month >= 10 then
    update referrals set status = 'capped', reward_order_id = o.id where referred_anon = r.referred_anon;
    return 'capped';
  end if;

  insert into match_credits(anon_id, user_id, order_id, credits, kind, available_at)
  values (r.referrer_anon, r.referrer_user_id, o.id, 1, 'referral', now() + interval '24 hours'),
         (o.anon_id, o.user_id, o.id, 1, 'referral_friend', now() + interval '24 hours')
  on conflict (order_id, kind) do nothing;
  update referrals set status = 'rewarded', reward_order_id = o.id where referred_anon = r.referred_anon;
  return 'rewarded';
end $$;
