-- Growth add-ons (owner, 16 Dec): anonymous crush check, friend group chart, campus ambassadors, and the
-- "Your 2027 + 30-day Daily pass" bundle. Nicknames only; no new birth data is stored anywhere (skies live in
-- cosmic_ids and are purged by purge_birth_inputs() like every other sky).

-- Anonymous crush check. The sender (one of their skies) makes a link; the person who opens it sees only "Someone
-- wants to check their compatibility with you". The pair check it creates carries a_nick = 'Someone' and no
-- a_cosmic_id until the sender chooses to reveal (reveal = true). `asked`: the recipient said they'd like to know who.
-- "Not interested" closes the link for good and deletes the recipient's check (and the sky made through the link).
create table if not exists crush_invites (
  id            text primary key,
  from_cosmic   text not null references cosmic_ids(id) on delete cascade,
  from_anon     text not null,
  from_user_id  uuid,
  reveal        boolean not null default false,
  asked         boolean not null default false,
  status        text not null default 'open' check (status in ('open', 'matched', 'declined')),
  check_id      text references scans(id) on delete set null,
  to_cosmic     text references cosmic_ids(id) on delete set null,
  to_new        boolean not null default false,     -- to_cosmic was made through this link (deleted on "not interested")
  to_anon       text,
  created_at    timestamptz not null default now(),
  closed_at     timestamptz
);
create index if not exists crush_invites_from_idx on crush_invites(from_anon, created_at desc);
create index if not exists crush_invites_user_idx on crush_invites(from_user_id, created_at desc) where from_user_id is not null;

-- Friend group chart (2 to 8 people). Each phone adds one sky. group_edges keeps only public-safe derived facts per
-- pair (pair type from the two ganas, sign-based contacts): never a guna, a koota mark or any part of a score.
create table if not exists friend_groups (
  id          text primary key,
  name        text not null,
  anon_id     text not null,
  user_id     uuid,
  created_at  timestamptz not null default now()
);
create table if not exists friend_group_members (
  group_id    text not null references friend_groups(id) on delete cascade,
  cosmic_id   text not null references cosmic_ids(id) on delete cascade,
  anon_id     text not null,
  joined_at   timestamptz not null default now(),
  primary key (group_id, cosmic_id),
  unique (group_id, anon_id)
);
create index if not exists friend_group_members_anon_idx on friend_group_members(anon_id);
create table if not exists friend_group_edges (
  group_id    text not null references friend_groups(id) on delete cascade,
  a           text not null,
  b           text not null,
  edge        jsonb not null,
  primary key (group_id, a, b)
);

-- Campus ambassadors: the application is private (no public read; RLS on, server role only). An ambassador's campus
-- code is a second referral code ('ca' prefix) on the same account, so attribution, caps, the 24-hour hold and
-- refund reversal are exactly the friend referral's (rewards are match credits).
create table if not exists ambassadors (
  user_id     uuid primary key,
  name        text not null,
  college     text not null,
  email       text not null,
  status      text not null default 'applied' check (status in ('applied', 'active', 'paused')),
  created_at  timestamptz not null default now()
);
alter table referral_codes add column if not exists kind text not null default 'friend';
do $$ begin
  alter table referral_codes add constraint referral_codes_kind_chk check (kind in ('friend', 'campus'));
exception when duplicate_object then null; end $$;
alter table referral_codes drop constraint if exists referral_codes_user_id_key;
create unique index if not exists referral_codes_user_kind_uq on referral_codes(user_id, kind);

-- Your 2027 + 30-day Daily pass (product year_daily): the order opens the years row; the pass row points at the order,
-- and the Daily entitlement is read through that paid order (a refund revokes it).
alter table daily_passes add column if not exists order_id bigint;
create unique index if not exists daily_passes_order_uq on daily_passes(order_id) where order_id is not null;

alter table crush_invites enable row level security;
alter table friend_groups enable row level security;
alter table friend_group_members enable row level security;
alter table friend_group_edges enable row level security;
alter table ambassadors enable row level security;
