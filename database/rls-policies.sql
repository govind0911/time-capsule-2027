alter table public.profiles enable row level security;
alter table public.capsules enable row level security;
alter table public.capsule_photos enable row level security;
alter table public.capsule_songs enable row level security;
alter table public.delivery_jobs enable row level security;
alter table public.delivery_logs enable row level security;

-- start from nothing, then grant only what the app needs
revoke all on public.profiles, public.capsules, public.capsule_photos, public.capsule_songs, public.delivery_jobs, public.delivery_logs from anon, authenticated;
grant all on public.profiles, public.capsules, public.capsule_photos, public.capsule_songs, public.delivery_jobs, public.delivery_logs to service_role;
grant select on public.profiles to authenticated;
grant select, delete on public.capsules to authenticated;
-- status, sealed_at and delivery_at are not writable from the browser
grant insert (user_id, title, predictions, goals, journal_entry, final_letter, privacy, timezone),
      update (title, predictions, goals, journal_entry, final_letter, privacy, timezone)
  on public.capsules to authenticated;
grant select, insert, update, delete on public.capsule_photos, public.capsule_songs to authenticated;
-- delivery_jobs and delivery_logs: no policies, server only

create policy profile_read on public.profiles for select to authenticated using (id = (select auth.uid()));

create policy capsule_read on public.capsules for select to authenticated using (user_id = (select auth.uid()));
create policy capsule_create on public.capsules for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'draft');
create policy capsule_edit on public.capsules for update to authenticated
  using (user_id = (select auth.uid()) and status = 'draft') with check (user_id = (select auth.uid()) and status = 'draft');
create policy capsule_delete on public.capsules for delete to authenticated
  using (user_id = (select auth.uid()) and status = 'draft');

create policy photo_read on public.capsule_photos for select to authenticated
  using (exists (select 1 from public.capsules c where c.id = capsule_id and c.user_id = (select auth.uid())));
create policy photo_write on public.capsule_photos for all to authenticated
  using (exists (select 1 from public.capsules c where c.id = capsule_id and c.user_id = (select auth.uid()) and c.status = 'draft'))
  with check (exists (select 1 from public.capsules c where c.id = capsule_id and c.user_id = (select auth.uid()) and c.status = 'draft')
    and storage_path like (select auth.uid())::text || '/%' and storage_path not like '%..%');

create policy song_read on public.capsule_songs for select to authenticated
  using (exists (select 1 from public.capsules c where c.id = capsule_id and c.user_id = (select auth.uid())));
create policy song_write on public.capsule_songs for all to authenticated
  using (exists (select 1 from public.capsules c where c.id = capsule_id and c.user_id = (select auth.uid()) and c.status = 'draft'))
  with check (exists (select 1 from public.capsules c where c.id = capsule_id and c.user_id = (select auth.uid()) and c.status = 'draft'));
