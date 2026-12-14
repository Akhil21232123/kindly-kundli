-- v4: link a match (scans row) to the two people's Cosmic IDs, so the ₹69 bundle can open both people's 2027
-- and the pair page can draw both real skies. Nullable: older checks and "add their details" checks may lack B.
alter table scans add column if not exists a_cosmic_id text references cosmic_ids(id) on delete set null;
alter table scans add column if not exists b_cosmic_id text references cosmic_ids(id) on delete set null;
create index if not exists scans_a_cosmic_idx on scans(a_cosmic_id);
create index if not exists scans_b_cosmic_idx on scans(b_cosmic_id);
