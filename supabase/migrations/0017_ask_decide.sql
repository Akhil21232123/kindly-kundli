-- Ask one question and the Big Decisions report (16 Dec). Both are row products (lib/products.ts): the browser makes a
-- row, /api/checkout prices it on the server, markPaid sets paid (idempotent, HMAC-verified client verify + webhook),
-- a refund (webhook) sets it back. Private to their owner (anon cookie, or the signed-in account): never public, never
-- shared, never in the sitemap. No birth details are stored here: only the engine's computed facts (`data`, from
-- /v2/ask and /v2/decide) and the written copy. The question text is the person's own words, shown only to them.
create table if not exists questions (
  id          text primary key,
  cosmic_id   text not null references cosmic_ids(id) on delete cascade,
  anon_id     text not null,
  user_id     uuid,
  topic       text not null check (topic in ('career','study','love','marriage','money','business','travel','family','self')),
  question    text not null check (char_length(question) between 8 and 220),
  data        jsonb not null,               -- engine /v2/ask output (computed facts for the next 12 months)
  copy        jsonb,                        -- the written answer (cached once paid)
  paid        boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists questions_anon_idx on questions(anon_id);
create index if not exists questions_user_idx on questions(user_id) where user_id is not null;

create table if not exists decisions (
  id          text primary key,
  cosmic_id   text not null references cosmic_ids(id) on delete cascade,
  anon_id     text not null,
  user_id     uuid,
  start_ym    text not null,                -- first month of the 24-month window, 'YYYY-MM'
  data        jsonb not null,               -- engine /v2/decide output
  copy        jsonb,
  paid        boolean not null default false,
  created_at  timestamptz not null default now(),
  unique (cosmic_id, start_ym)
);
create index if not exists decisions_anon_idx on decisions(anon_id);
create index if not exists decisions_user_idx on decisions(user_id) where user_id is not null;

alter table questions enable row level security;
alter table decisions enable row level security;
