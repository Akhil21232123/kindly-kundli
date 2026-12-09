-- Engagement layer: Karma Coins, Graha Streak, XP/levels, badges, Kalesh Quest, leaderboard.
-- Privacy: we store only COMPUTED chart facts (sign / nakshatra indexes), never birth date/time/place.
-- Nicknames only on public boards.

-- One row per anonymous user who touched daily/quest.
create table if not exists engagement_profiles (
  anon_id          text primary key,
  moon_sign_index  smallint check (moon_sign_index between 0 and 11),
  nakshatra_index  smallint check (nakshatra_index between 0 and 26),
  sun_sign_index   smallint check (sun_sign_index between 0 and 11),   -- sidereal (Vedic) sun
  lagna_sign_index smallint check (lagna_sign_index between 0 and 11), -- null when birth time unknown
  source           text not null default 'pick' check (source in ('pick','birth','scan')),
  nickname         text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create unique index if not exists engagement_nick_uidx on engagement_profiles (lower(nickname)) where nickname is not null;

-- Karma Coins: append-only ledger. delta > 0 earn, < 0 spend. Balance = sum(delta).
create table if not exists karma_ledger (
  id              bigserial primary key,
  anon_id         text not null,
  delta           integer not null check (delta <> 0),
  reason          text not null,
  idempotency_key text not null unique,
  day_ist         date not null default (now() at time zone 'Asia/Kolkata')::date,
  created_at      timestamptz not null default now()
);
create index if not exists karma_anon_idx on karma_ledger (anon_id, day_ist);

-- XP: append-only, idempotent.
create table if not exists xp_ledger (
  id              bigserial primary key,
  anon_id         text not null,
  xp              integer not null check (xp > 0),
  reason          text not null,
  idempotency_key text not null unique,
  created_at      timestamptz not null default now()
);
create index if not exists xp_anon_idx on xp_ledger (anon_id);

-- Active days (check-in or a scored quest). Streak is computed from these on read.
create table if not exists engagement_days (
  anon_id text not null,
  day     date not null,
  primary key (anon_id, day)
);

create table if not exists engagement_badges (
  anon_id   text not null,
  badge     text not null,
  earned_at timestamptz not null default now(),
  primary key (anon_id, badge)
);

-- Transits per calendar date (deterministic; cached so the astro service is hit once a day).
create table if not exists daily_transits (
  day        date primary key,
  data       jsonb not null,
  created_at timestamptz not null default now()
);

-- Kalesh Quest runs. One scored run per (anon, day); practice runs unlimited (and not ranked).
create table if not exists quest_runs (
  id         text primary key,
  anon_id    text not null,
  day        date not null,
  practice   boolean not null default false,
  choices    jsonb not null,
  score      integer not null check (score between 0 and 1000),
  title      text not null,
  vs_run     text,
  created_at timestamptz not null default now()
);
create unique index if not exists quest_scored_uidx on quest_runs (anon_id, day) where not practice;
create index if not exists quest_day_idx on quest_runs (day) where not practice;

alter table engagement_profiles enable row level security;
alter table karma_ledger enable row level security;
alter table xp_ledger enable row level security;
alter table engagement_days enable row level security;
alter table engagement_badges enable row level security;
alter table daily_transits enable row level security;
alter table quest_runs enable row level security;
