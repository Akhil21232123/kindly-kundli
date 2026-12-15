-- One device identity per account: signing in on a new phone adopts the account's anon id, so ownership checks
-- (which are anon-based everywhere) work on every phone the person signs in on.
create table if not exists user_anons (
  user_id    uuid primary key,
  anon_id    text not null,
  created_at timestamptz not null default now()
);

-- Move everything a device made to the account's anon id. Per table, all-or-nothing: if a row would clash with one
-- the account already has (e.g. the same streak day), that table's device rows stay where they are.
create or replace function merge_anon(dev text, canon text) returns void language plpgsql as $$
declare t text;
begin
  if dev is null or canon is null or dev = canon then return; end if;
  for t in
    select c.table_name from information_schema.columns c
    join information_schema.tables tb on tb.table_schema = c.table_schema and tb.table_name = c.table_name and tb.table_type = 'BASE TABLE'
    where c.table_schema = 'public' and c.column_name = 'anon_id' and c.table_name <> 'events'
  loop
    begin
      execute format('update %I set anon_id = $2 where anon_id = $1', t) using dev, canon;
    exception when unique_violation then
      null;
    end;
  end loop;
end $$;
