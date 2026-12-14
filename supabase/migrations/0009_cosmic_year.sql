-- v4: Cosmic ID ("Rashi Patra") and Your 2027.
-- Birth inputs purge after 30 days like every other table (CLAUDE.md rule 8). The purge also strips the exact
-- birth moment from stored charts (sky.jd, dasha.birth_utc); the computed facts, sky lst/lat and bodies stay so
-- pages keep rendering.

create table if not exists cosmic_ids (
  id              text primary key,
  anon_id         text not null,
  nick            text not null,
  input           jsonb not null,               -- birth_date, birth_time|null, place_id, place_name. purged after 30 days
  chart           jsonb not null,               -- engine v2 chart
  copy            jsonb,                        -- AI couplet (validated, cached)
  from_id         text references cosmic_ids(id) on delete set null,   -- invited by
  created_at      timestamptz not null default now(),
  inputs_purge_at timestamptz not null default now() + interval '30 days'
);
create index if not exists cosmic_ids_anon_idx on cosmic_ids(anon_id);
create index if not exists cosmic_ids_nak_idx on cosmic_ids((chart->'moon'->>'nakshatra'));

create table if not exists years (
  id          text primary key,
  cosmic_id   text not null references cosmic_ids(id) on delete cascade,
  anon_id     text not null,
  year        integer not null,
  answers     jsonb not null default '{}'::jsonb,   -- the user's own answers (focus, situation, ...). never sent to the AI raw
  data        jsonb not null,                       -- engine /v2/year output (computed facts)
  copy        jsonb,                                -- written year (cached)
  paid        boolean not null default false,
  created_at  timestamptz not null default now(),
  unique (cosmic_id, year)
);
create index if not exists years_anon_idx on years(anon_id);

alter table cosmic_ids enable row level security;
alter table years enable row level security;

create or replace function purge_birth_inputs() returns integer language sql as $$
  with u as (
    update scans set a_input = '{}'::jsonb, b_input = '{}'::jsonb
    where inputs_purge_at < now() and a_input <> '{}'::jsonb
    returning 1),
  c as (
    update cosmic_ids set input = '{}'::jsonb,
      chart = (chart #- '{sky,jd}') #- '{dasha,birth_utc}'
    where inputs_purge_at < now() and input <> '{}'::jsonb
    returning 1)
  select ((select count(*) from u) + (select count(*) from c))::int;
$$;
