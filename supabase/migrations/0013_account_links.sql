-- "My skies": a signed-in account owns its Cosmic IDs and 2027 readings across devices (claimed from the anon cookie).
alter table cosmic_ids add column if not exists user_id uuid;
alter table years add column if not exists user_id uuid;
create index if not exists cosmic_ids_user_idx on cosmic_ids(user_id) where user_id is not null;
create index if not exists years_user_idx on years(user_id) where user_id is not null;
