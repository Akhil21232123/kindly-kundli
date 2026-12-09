-- Last Orbit: one-tap arcade module. Server-authoritative runs (replayed from seed + flip ticks),
-- boards, streak/freeze, missions, codex, unlocks. Guests only (anon cookie); boards need a display name.

create table if not exists orbit_players (
  anon_id        text primary key,
  display_name   text,
  sign           smallint check (sign between 0 and 11),   -- western sun sign, cosmetic only
  hidden         boolean not null default false,            -- hide from public boards
  banned         boolean not null default false,            -- shadow-ban: rows only visible to themselves
  equipped       jsonb not null default '{}',               -- {hat, trail, skin, title}
  freeze_tokens  smallint not null default 1 check (freeze_tokens between 0 and 3),
  freeze_week    date,                                      -- Monday (IST) of the last free weekly grant
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create unique index if not exists orbit_players_name_uidx on orbit_players (lower(display_name)) where display_name is not null;

create table if not exists orbit_runs (
  id            text primary key,
  anon_id       text not null,
  seed          text not null,
  mode          text not null check (mode in ('daily','practice','duel')),
  day           date not null,                 -- IST day the run counts for
  duel_of       text references orbit_runs(id) on delete set null,
  flips         integer[] not null,
  ticks         integer not null check (ticks between 1 and 36000),
  score         integer not null check (score >= 0),
  claimed_score integer not null,
  ease          smallint not null default 0,
  stats         jsonb not null,
  killer        text,
  obit_id       smallint not null,
  sign          smallint,
  ranked        boolean not null default false,
  flags         text[] not null default '{}',
  created_at    timestamptz not null default now()
);
create index if not exists orbit_runs_daily_idx   on orbit_runs (day, score desc, created_at) where ranked and mode = 'daily';
create index if not exists orbit_runs_alltime_idx on orbit_runs (score desc, created_at) where ranked;
create index if not exists orbit_runs_anon_idx    on orbit_runs (anon_id, created_at desc);
create index if not exists orbit_runs_duel_idx    on orbit_runs (duel_of) where duel_of is not null;

-- Rejected submissions (tampered score/inputs, superhuman input) for the cheat-flag-rate metric.
create table if not exists orbit_rejects (
  id         bigserial primary key,
  anon_id    text,
  seed       text,
  reason     text not null,
  claimed    integer,
  computed   integer,
  created_at timestamptz not null default now()
);
create index if not exists orbit_rejects_anon_idx on orbit_rejects (anon_id, created_at);

-- Survival streak: one row per IST day with at least one run. frozen = covered by a Streak Freeze.
create table if not exists orbit_days (
  anon_id text not null,
  day     date not null,
  frozen  boolean not null default false,
  primary key (anon_id, day)
);

create table if not exists orbit_codex (
  anon_id  text not null,
  obit_id  smallint not null,
  run_id   text,
  found_at timestamptz not null default now(),
  primary key (anon_id, obit_id)
);

-- Cosmetics and titles earned by play ("hat:crown", "title:rock_dodger", ...). Never sold here.
create table if not exists orbit_unlocks (
  anon_id     text not null,
  item        text not null,
  unlocked_at timestamptz not null default now(),
  primary key (anon_id, item)
);

-- Daily mission reward crate (free; odds shown in the UI). One per player per IST day.
create table if not exists orbit_mission_claims (
  anon_id    text not null,
  day        date not null,
  reward     jsonb not null,
  created_at timestamptz not null default now(),
  primary key (anon_id, day)
);

-- Friends: linked when someone plays a duel link.
create table if not exists orbit_friends (
  anon_id   text not null,
  friend_id text not null,
  linked_at timestamptz not null default now(),
  primary key (anon_id, friend_id)
);

alter table orbit_players enable row level security;
alter table orbit_runs enable row level security;
alter table orbit_rejects enable row level security;
alter table orbit_days enable row level security;
alter table orbit_codex enable row level security;
alter table orbit_unlocks enable row level security;
alter table orbit_mission_claims enable row level security;
alter table orbit_friends enable row level security;
