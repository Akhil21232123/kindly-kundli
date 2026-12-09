-- Paid features: Rashi Roast (roasts), Kalesh Decoder (decodes), Squad Report (squads + squad_members).
-- Product tables (see lib/products.ts) MUST have: id text primary key, paid boolean not null default false.
-- Nicknames only. Birth inputs are purged after 30 days by purge_feature_inputs() (schedule it daily,
-- next to purge_birth_inputs()). Computed charts stay so paid results keep working.

create table if not exists roasts (
  id              text primary key,
  anon_id         text not null,
  nick            text not null,
  subject         text not null default 'self' check (subject in ('self','friend')),
  intensity       text not null check (intensity in ('mild','medium','spicy')),
  input           jsonb not null,               -- birth date/time/place id. purged after 30 days
  chart           jsonb not null,               -- computed chart (no raw DOB inside)
  pack            jsonb,                        -- generated paid copy, cached
  from_id         text references roasts(id) on delete set null,  -- roast-a-friend loop
  paid            boolean not null default false,
  created_at      timestamptz not null default now(),
  inputs_purge_at timestamptz not null default now() + interval '30 days'
);
create index if not exists roasts_anon_idx on roasts(anon_id);
create index if not exists roasts_from_idx on roasts(from_id);

create table if not exists decodes (
  id              text primary key,
  anon_id         text not null,
  scan_id         text references scans(id) on delete set null,  -- reused scan (owner checked)
  a_nick          text not null,
  b_nick          text not null,
  a_input         jsonb not null,
  b_input         jsonb not null,
  chips           text[] not null default '{}',
  result          jsonb not null,               -- charts + transits + clash analysis
  report          jsonb,
  paid            boolean not null default false,
  created_at      timestamptz not null default now(),
  inputs_purge_at timestamptz not null default now() + interval '30 days'
);
-- The free-text context line is never stored. Safety-triggered requests create no row at all.
create index if not exists decodes_anon_idx on decodes(anon_id);

create table if not exists squads (
  id          text primary key,
  anon_id     text not null,                    -- creator
  name        text not null,
  result      jsonb,                            -- group computation for >= 3 members (server only until paid)
  paid        boolean not null default false,
  created_at  timestamptz not null default now()
);

create table if not exists squad_members (
  id              bigserial primary key,
  squad_id        text not null references squads(id) on delete cascade,
  position        smallint not null check (position between 0 and 5),
  anon_id         text not null,
  nick            text not null,
  input           jsonb not null,               -- only ever read by the server
  chart           jsonb not null,
  created_at      timestamptz not null default now(),
  inputs_purge_at timestamptz not null default now() + interval '30 days',
  unique (squad_id, position),
  unique (squad_id, anon_id)                    -- each person adds only themselves
);

create or replace function purge_feature_inputs() returns integer language sql as $$
  with r as (update roasts set input='{}'::jsonb where inputs_purge_at < now() and input <> '{}'::jsonb returning 1),
       d as (update decodes set a_input='{}'::jsonb, b_input='{}'::jsonb where inputs_purge_at < now() and a_input <> '{}'::jsonb returning 1),
       m as (update squad_members set input='{}'::jsonb where inputs_purge_at < now() and input <> '{}'::jsonb returning 1)
  select ((select count(*) from r) + (select count(*) from d) + (select count(*) from m))::int;
$$;

alter table roasts enable row level security;
alter table decodes enable row level security;
alter table squads enable row level security;
alter table squad_members enable row level security;
