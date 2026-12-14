-- QA v4 S1: the 30-day purge also strips the exact birth moment from the two charts stored inside a match
-- (scans.result.a / .b: sky.jd and dasha.birth_utc). Computed facts, sky lst/lat and bodies stay so paid
-- reports keep rendering.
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
    returning 1)
  select ((select count(*) from u) + (select count(*) from c))::int;
$$;
