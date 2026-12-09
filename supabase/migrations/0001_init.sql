-- Kindly Kundli MVP schema. Works on Supabase Postgres or any Postgres 14+.
-- Privacy-light: nicknames only, birth inputs auto-expire (see purge function).

create table if not exists scans (
  id            text primary key,              -- short public id used in URLs
  anon_id       text not null,                 -- cookie id of the creator (no login in MVP)
  mode          text not null check (mode in ('partner','crush','ex','friend','cofounder','roommate')),
  a_nick        text not null,
  b_nick        text not null,
  hide_names    boolean not null default false,
  a_input       jsonb not null,                -- birth date/time/place id. purged after 30 days
  b_input       jsonb not null,
  result        jsonb not null,                -- computed chart + guna milan (no raw DOB inside)
  report        jsonb,                         -- generated copy, cached
  paid          boolean not null default false,
  ref_scan_id   text,                          -- scan whose share link brought this user
  created_at    timestamptz not null default now(),
  inputs_purge_at timestamptz not null default now() + interval '30 days'
);
create index if not exists scans_anon_idx on scans(anon_id);
create index if not exists scans_ref_idx on scans(ref_scan_id);

create table if not exists orders (
  id                  bigserial primary key,
  scan_id             text not null references scans(id) on delete cascade,
  product             text not null default 'compat_scan',
  amount_paise        integer not null,
  currency            text not null default 'INR',
  razorpay_order_id   text unique not null,
  razorpay_payment_id text unique,
  status              text not null default 'created' check (status in ('created','paid','failed','refunded')),
  created_at          timestamptz not null default now(),
  paid_at             timestamptz
);
create index if not exists orders_scan_idx on orders(scan_id);

-- Every webhook delivery is recorded once (idempotency + audit)
create table if not exists webhook_events (
  id           text primary key,               -- x-razorpay-event-id
  event        text not null,
  payload      jsonb not null,
  received_at  timestamptz not null default now()
);

-- Funnel analytics without PII
create table if not exists events (
  id          bigserial primary key,
  name        text not null,
  anon_id     text,
  scan_id     text,
  props       jsonb not null default '{}',
  created_at  timestamptz not null default now()
);
create index if not exists events_name_time_idx on events(name, created_at);

-- Run daily (Supabase: pg_cron; elsewhere: any cron hitting /api/cron/purge)
create or replace function purge_birth_inputs() returns integer language sql as $$
  with u as (
    update scans set a_input = '{}'::jsonb, b_input = '{}'::jsonb
    where inputs_purge_at < now() and a_input <> '{}'::jsonb
    returning 1)
  select count(*)::int from u;
$$;

-- Supabase: lock tables down; only the server (service role) talks to them.
alter table scans enable row level security;
alter table orders enable row level security;
alter table webhook_events enable row level security;
alter table events enable row level security;
