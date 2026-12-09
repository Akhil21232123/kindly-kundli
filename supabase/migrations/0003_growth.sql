-- Growth: referrals (PRD 5.11), wallet credits, challenge links (PRD 5.8), discount quotes.
-- All money in paise. Credits only, never cash.

-- Which side of a scan belongs to its creator. Challenge scans put the sharer on side A,
-- so the friend (the creator) is side B; re-sharing that scan must challenge the friend, not the sharer.
alter table scans add column if not exists owner_side char(1) not null default 'a';
do $$ begin
  alter table scans add constraint scans_owner_side_chk check (owner_side in ('a','b'));
exception when duplicate_object then null; end $$;

-- One row per referred anon => one reward per referred device, ever.
create table if not exists referrals (
  referred_anon    text primary key,
  referrer_anon    text not null,
  ref_scan_id      text,
  status           text not null default 'joined'
                   check (status in ('joined','rewarded','capped','reversed','ineligible')),
  reward_order_id  bigint,          -- referred user's first paid order (the one that earned the reward)
  friend_order_id  bigint,          -- order that used the friend's ₹10 off
  created_at       timestamptz not null default now(),
  constraint referrals_no_self check (referred_anon <> referrer_anon)
);
create index if not exists referrals_referrer_idx on referrals(referrer_anon);

-- Append-only wallet ledger. Balance = sum(amount) of rows not reversed and already available.
create table if not exists wallet_ledger (
  id            bigserial primary key,
  anon_id       text not null,
  amount_paise  integer not null check (amount_paise <> 0),
  kind          text not null check (kind in ('referral_reward','milestone','spend','spend_refund')),
  order_id      bigint,                       -- reward: referred user's order; spend: the order paid with credit
  idem_key      text not null unique,
  available_at  timestamptz not null default now(),  -- rewards: now() + 24h hold
  reversed_at   timestamptz,
  created_at    timestamptz not null default now()
);
create index if not exists wallet_anon_idx on wallet_ledger(anon_id);
create index if not exists wallet_order_idx on wallet_ledger(order_id);

-- What checkout priced, so onOrderPaid spends exactly what was discounted.
create table if not exists discount_quotes (
  id            bigserial primary key,
  anon_id       text not null,
  product       text not null,
  target_id     text not null,
  friend_paise  integer not null default 0,
  wallet_paise  integer not null default 0,
  coin_paise    integer not null default 0,
  created_at    timestamptz not null default now()
);
create index if not exists discount_quotes_lookup_idx on discount_quotes(anon_id, product, target_id, created_at desc);

-- Called once a referred user's order is paid. Atomic: caps are checked under a per-referrer lock.
create or replace function grant_referral_reward(p_order_id bigint) returns text language plpgsql as $$
declare
  o orders%rowtype;
  r referrals%rowtype;
  day_sum integer;
  month_sum integer;
  n_rewards integer;
  ist_now timestamp := now() at time zone 'Asia/Kolkata';
begin
  select * into o from orders where id = p_order_id and status = 'paid';
  if not found or o.anon_id is null then return 'no_order'; end if;

  select * into r from referrals where referred_anon = o.anon_id for update;
  if not found then return 'not_referred'; end if;
  if r.status <> 'joined' then return 'already_' || r.status; end if;

  -- only the referred user's FIRST paid order counts
  if exists (select 1 from orders where anon_id = o.anon_id and id <> o.id
             and status in ('paid','refunded') and paid_at <= o.paid_at) then
    update referrals set status = 'ineligible' where referred_anon = r.referred_anon;
    return 'not_first';
  end if;

  perform pg_advisory_xact_lock(hashtext('referrer:' || r.referrer_anon));
  select coalesce(sum(amount_paise), 0) into day_sum from wallet_ledger
   where anon_id = r.referrer_anon and kind = 'referral_reward' and reversed_at is null
     and date_trunc('day', created_at at time zone 'Asia/Kolkata') = date_trunc('day', ist_now);
  select coalesce(sum(amount_paise), 0) into month_sum from wallet_ledger
   where anon_id = r.referrer_anon and kind = 'referral_reward' and reversed_at is null
     and date_trunc('month', created_at at time zone 'Asia/Kolkata') = date_trunc('month', ist_now);
  if day_sum + 1000 > 20000 or month_sum + 1000 > 200000 then
    update referrals set status = 'capped', reward_order_id = o.id where referred_anon = r.referred_anon;
    return 'capped';
  end if;

  insert into wallet_ledger(anon_id, amount_paise, kind, order_id, idem_key, available_at)
  values (r.referrer_anon, 1000, 'referral_reward', o.id, 'ref:' || r.referred_anon, now() + interval '24 hours')
  on conflict (idem_key) do nothing;
  update referrals set status = 'rewarded', reward_order_id = o.id where referred_anon = r.referred_anon;

  -- Milestone (PRD 5.11): 5 referred buyers => a free scan, as ₹48 credit (₹49 minus the ₹1 payment floor)
  select count(*) into n_rewards from wallet_ledger
   where anon_id = r.referrer_anon and kind = 'referral_reward' and reversed_at is null;
  if n_rewards >= 5 then
    insert into wallet_ledger(anon_id, amount_paise, kind, order_id, idem_key, available_at)
    values (r.referrer_anon, 4800, 'milestone', o.id, 'milestone5:' || r.referrer_anon, now() + interval '24 hours')
    on conflict (idem_key) do update set reversed_at = null where wallet_ledger.reversed_at is not null;
  end if;
  return 'rewarded';
end $$;

-- Called on refund. Reverses the referrer's reward for this order, the milestone if it drops below 5,
-- and gives back wallet credit the refunded order spent. Idempotent.
create or replace function reverse_order_growth(p_order_id bigint) returns jsonb language plpgsql as $$
declare
  referrer text;
  n_rewards integer;
  spent integer;
  reversed integer := 0;
begin
  with u as (
    update wallet_ledger set reversed_at = now()
     where order_id = p_order_id and kind = 'referral_reward' and reversed_at is null
     returning anon_id)
  select min(anon_id), count(*) into referrer, reversed from u;
  update referrals set status = 'reversed' where reward_order_id = p_order_id and status = 'rewarded';

  if referrer is not null then
    select count(*) into n_rewards from wallet_ledger
     where anon_id = referrer and kind = 'referral_reward' and reversed_at is null;
    if n_rewards < 5 then
      update wallet_ledger set reversed_at = now()
       where anon_id = referrer and kind = 'milestone' and reversed_at is null;
    end if;
  end if;

  select -amount_paise into spent from wallet_ledger where idem_key = 'spend:' || p_order_id;
  if spent is not null then
    insert into wallet_ledger(anon_id, amount_paise, kind, order_id, idem_key)
    select anon_id, spent, 'spend_refund', p_order_id, 'spend_refund:' || p_order_id
      from wallet_ledger where idem_key = 'spend:' || p_order_id
    on conflict (idem_key) do nothing;
  end if;
  return jsonb_build_object('reversed_rewards', reversed, 'credit_returned', coalesce(spent, 0));
end $$;

alter table referrals enable row level security;
alter table wallet_ledger enable row level security;
alter table discount_quotes enable row level security;
