-- v4 growth (15 Dec): "Give a match, get a match" referrals, Gift a 2027.
--
-- Referrals: every signed-in account has one invite code (/r/<code> or ?ref=<code> on any page sets a cookie).
-- The friend is attributed when they sign up (or open a checkout) on a device that never paid. When the friend's
-- FIRST paid order lands (markPaid: client verify or webhook, both idempotent), the referrer and the friend each
-- get 1 match credit, usable after a 24-hour hold (the refund window). Cap: 10 referral credits per referrer per
-- IST month. A refund of the friend's order zeroes unspent credits it granted (webhook: credits = used).
-- The old ₹10 wallet reward / ₹10 friend discount (0003) are retired: grant_referral_reward is replaced below.

-- match_credits now holds pack credits and referral credits. One grant per (order, kind).
alter table match_credits add column if not exists kind text not null default 'pack';
do $$ begin
  alter table match_credits add constraint match_credits_kind_chk check (kind in ('pack','referral','referral_friend'));
exception when duplicate_object then null; end $$;
alter table match_credits add column if not exists available_at timestamptz not null default now();
alter table match_credits drop constraint if exists match_credits_order_id_key;
create unique index if not exists match_credits_order_kind_uq on match_credits(order_id, kind);

create table if not exists referral_codes (
  code        text primary key,
  user_id     uuid not null unique,
  created_at  timestamptz not null default now()
);

-- Devices (aa_dev cookie, kept across sign-out) each account signed in on: a friend on one of the referrer's own
-- devices is never attributed (second Google account on the same phone).
create table if not exists user_devices (
  user_id     uuid not null,
  device_id   text not null,
  created_at  timestamptz not null default now(),
  primary key (user_id, device_id)
);
create index if not exists user_devices_device_idx on user_devices(device_id);

alter table referrals add column if not exists referrer_user_id uuid;
alter table referrals add column if not exists referred_user_id uuid;
alter table referrals add column if not exists code text;
alter table referrals add column if not exists device_id text;
create index if not exists referrals_referrer_user_idx on referrals(referrer_user_id) where referrer_user_id is not null;
-- one referral per account, ever
create unique index if not exists referrals_referred_user_uq on referrals(referred_user_id) where referred_user_id is not null;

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
  -- a real purchase (not a ₹1 order squeezed by credits)
  if o.amount_paise < 2000 then return 'too_small'; end if;
  -- only the friend's FIRST paid order counts
  if exists (select 1 from orders where anon_id = o.anon_id and id <> o.id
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

-- Gift a 2027: bought like any row product (orders.target_id = gifts.id, markPaid sets paid). The friend opens
-- /gift/<id>, and the next 2027 they make on their device opens in full. One redemption per gift.
create table if not exists gifts (
  id             text primary key,
  paid           boolean not null default false,
  anon_id        text not null,            -- buyer device (merged into the account's anon on sign-in)
  user_id        uuid,
  from_nick      text,
  year_id        text,                     -- the 2027 it opened
  redeemed_anon  text,
  redeemed_at    timestamptz,
  created_at     timestamptz not null default now()
);
create index if not exists gifts_anon_idx on gifts(anon_id);

alter table referral_codes enable row level security;
alter table user_devices enable row level security;
alter table gifts enable row level security;
