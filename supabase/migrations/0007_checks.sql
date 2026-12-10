-- Rebuild (Dec 10): checks API, tiered unlocks, AI writer cache, sign-in after payment.
-- A "check" is a row in `scans` (same id space, so referrals, /s/[id] and purge keep working).
-- New checks store the full engine /v2/match result in scans.result (a superset of the v1 shape).

alter table scans add column if not exists engine_version smallint not null default 1;
-- Highest tier paid for this check: single < match < squad. `paid` stays true for match/squad
-- so the legacy /s/[id] report keeps working; a single-tier purchase never sets `paid`.
alter table scans add column if not exists unlocked_tier text;
do $$ begin
  alter table scans add constraint scans_unlocked_tier_chk check (unlocked_tier in ('single','match','squad'));
exception when duplicate_object then null; end $$;
alter table scans add column if not exists free_copy jsonb;      -- AI free roasts + teaser titles (validated, cached)
alter table scans add column if not exists user_id uuid;         -- set by /api/me/claim after sign-in
alter table scans add column if not exists squad_id text;        -- squad created by a squad-tier purchase
create index if not exists scans_user_idx on scans(user_id) where user_id is not null;

-- Orders: one Razorpay order per (check, tier); reused on re-tap.
alter table orders add column if not exists check_id text;
alter table orders add column if not exists tier text;
alter table orders add column if not exists user_id uuid;
do $$ begin
  alter table orders add constraint orders_tier_chk check (tier in ('single','match','squad'));
exception when duplicate_object then null; end $$;
create index if not exists orders_check_tier_idx on orders(check_id, tier, created_at desc) where check_id is not null;
create index if not exists orders_anon_idx on orders(anon_id);
create index if not exists orders_user_idx on orders(user_id) where user_id is not null;

-- Squads bought through a check: invites stay open until the 3rd member joins.
alter table squads add column if not exists check_id text references scans(id) on delete set null;
alter table squads add column if not exists user_id uuid;

-- Paid report text, generated once per (check, content tier). content tier = 'single' | 'match'
-- (squad reuses the match report). Status lets the client poll while the writer runs.
create table if not exists check_reports (
  check_id    text not null references scans(id) on delete cascade,
  tier        text not null check (tier in ('single','match')),
  status      text not null default 'generating' check (status in ('generating','ready')),
  content     jsonb,
  ai          boolean not null default false,
  model       text,
  started_at  timestamptz not null default now(),
  ready_at    timestamptz,
  served_at   timestamptz,                     -- first time the unlocked report was served (report_unlocked)
  primary key (check_id, tier)
);

-- Writer cost log (tokens + estimated cost at list price). No prompt text, no names.
create table if not exists llm_usage (
  id          bigserial primary key,
  kind        text not null,                   -- free | report_single | report_match
  check_id    text,
  model       text not null,
  tokens_in   integer not null default 0,
  tokens_out  integer not null default 0,
  cost_inr    numeric(10,4) not null default 0,
  ok          boolean not null,
  ms          integer not null default 0,
  note        text,
  created_at  timestamptz not null default now()
);
create index if not exists llm_usage_time_idx on llm_usage(created_at);

create index if not exists events_name_scan_idx on events(name, created_at, scan_id);

alter table check_reports enable row level security;
alter table llm_usage enable row level security;
