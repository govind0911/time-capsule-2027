-- Run after schema.sql and rls-policies.sql
alter table public.capsules
  add column born_at timestamp,
  add constraint goals_size check (jsonb_array_length(goals) <= 20 and octet_length(goals::text) <= 20000),
  add constraint predictions_size check (octet_length(predictions::text) <= 4000);
grant insert (born_at), update (born_at) on public.capsules to authenticated;
