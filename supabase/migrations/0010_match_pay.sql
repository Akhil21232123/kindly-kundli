-- v4 match & pay (owner, 14 Dec): ₹69 bundle tier, split pay (two orders on one check), 3-match pack credits.
-- Independent of 0009 (years): the bundle's 2027 unlock is a hook in lib/checks.ts.

-- Tiers: 'bundle' joins the legacy 'single' / 'squad' (old rows keep them).
alter table scans drop constraint if exists scans_unlocked_tier_chk;
alter table scans add constraint scans_unlocked_tier_chk check (unlocked_tier in ('single','match','squad','bundle'));
alter table orders drop constraint if exists orders_tier_chk;
alter table orders add constraint orders_tier_chk check (tier in ('single','match','squad','bundle'));

-- Split pay: part 1 / part 2 of a match (null = one full payment). The check unlocks when the paid parts
-- (amount + discount) reach the tier price; one open order per (check, tier, part), reused on re-tap.
alter table orders add column if not exists split_part smallint;
do $$ begin
  alter table orders add constraint orders_split_part_chk check (split_part in (1,2));
exception when duplicate_object then null; end $$;
create index if not exists orders_check_split_idx on orders(check_id, tier, split_part, status) where check_id is not null;

-- 3-match pack: one grant per paid pack order (idempotent), spent one check at a time.
create table if not exists match_credits (
  id          bigserial primary key,
  anon_id     text not null,
  user_id     uuid,
  order_id    bigint not null unique references orders(id) on delete cascade,
  credits     smallint not null check (credits >= 0),
  used        smallint not null default 0 check (used >= 0 and used <= credits),
  created_at  timestamptz not null default now()
);
create index if not exists match_credits_anon_idx on match_credits(anon_id);

-- A check is unlocked by a credit at most once.
create table if not exists credit_redemptions (
  check_id    text primary key references scans(id) on delete cascade,
  credit_id   bigint not null references match_credits(id) on delete cascade,
  anon_id     text not null,
  created_at  timestamptz not null default now()
);

alter table match_credits enable row level security;
alter table credit_redemptions enable row level security;
