-- AI writer request budget per provider day. Gemini's free-tier daily quota resets at midnight Pacific,
-- so `day` is the America/Los_Angeles calendar date. One row per (day, provider), incremented atomically.
create table if not exists ai_daily_usage (
  day        date not null,
  provider   text not null,
  requests   integer not null default 0,
  free_requests integer not null default 0,
  paid_requests integer not null default 0,
  rate_limited  integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (day, provider)
);
alter table ai_daily_usage enable row level security;
alter table llm_usage add column if not exists provider text;
