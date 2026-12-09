-- Generic orders: any product, any target table. Price is from lib/products.ts (server).
alter table orders alter column scan_id drop not null;
alter table orders add column if not exists target_id text;
alter table orders add column if not exists discount_paise integer not null default 0;
alter table orders add column if not exists anon_id text;
update orders set target_id = scan_id where target_id is null;
alter table orders alter column target_id set not null;
create index if not exists orders_target_idx on orders(product, target_id);
