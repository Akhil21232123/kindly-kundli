-- Numerology (19 Dec): Mulank, Bhagyank and the Chaldean name number, read for one domain (life | love | business).
-- The engine computes; this table only caches its result per owner + domain + inputs, so the same person asking the
-- same thing twice gets the same answer without another engine call. No name and no birth date are stored: the
-- inputs live only as an HMAC (input_hash), and the result holds numbers and graha names. Rows auto-delete after 30
-- days with the other birth data (purge_birth_inputs below).
create table if not exists numerology_readings (
  id          text primary key,
  anon_id     text not null,
  user_id     uuid,
  domain      text not null check (domain in ('life', 'love', 'business')),
  input_hash  text not null,
  result      jsonb not null,
  created_at  timestamptz not null default now(),
  unique (anon_id, domain, input_hash)
);
create index if not exists numerology_user_idx on numerology_readings(user_id) where user_id is not null;
alter table numerology_readings enable row level security;

create or replace function purge_birth_inputs() returns integer language sql as $$
  with u as (
    update scans set a_input = '{}'::jsonb, b_input = '{}'::jsonb,
      result = case when result ? 'a' and result ? 'b' then
        jsonb_set(jsonb_set(result,
          '{a}', ((result->'a') #- '{sky,jd}') #- '{dasha,birth_utc}'),
          '{b}', ((result->'b') #- '{sky,jd}') #- '{dasha,birth_utc}')
        else result end
    where inputs_purge_at < now() and a_input <> '{}'::jsonb
    returning 1),
  c as (
    update cosmic_ids set input = '{}'::jsonb,
      chart = (chart #- '{sky,jd}') #- '{dasha,birth_utc}'
    where inputs_purge_at < now() and input <> '{}'::jsonb
    returning 1),
  n as (
    delete from numerology_readings where created_at < now() - interval '30 days'
    returning 1)
  select ((select count(*) from u) + (select count(*) from c) + (select count(*) from n))::int;
$$;
