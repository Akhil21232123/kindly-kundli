-- Micro-unlocks (owner, 22 Dec, post-launch changes v2.0): Kundli in detail (₹39) opens the sealed dosha / dasha /
-- yoga blocks of one sky; Numerology in detail (₹29) opens the Lo Shu grid, pinnacles and remedies of one reading.
-- Row products (lib/products.ts): markPaid sets paid = true on the row whose id the order names.
alter table cosmic_ids add column if not exists paid boolean not null default false;
alter table numerology_readings add column if not exists paid boolean not null default false;

-- a paid numerology reading holds only numbers (no name, no date) and stays; unpaid ones still go after 30 days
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
    delete from numerology_readings where created_at < now() - interval '30 days' and not paid
    returning 1)
  select ((select count(*) from u) + (select count(*) from c) + (select count(*) from n))::int;
$$;
