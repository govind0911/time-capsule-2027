-- ONE-TIME INITIAL DATABASE SETUP for a brand-new Supabase project.
-- Run this entire file once in Supabase SQL Editor. Do not rerun after success.
-- It combines schema.sql, rls-policies.sql, 002_editor.sql through 006_delivery.sql.
-- Existing separate SQL files remain the source for staged/manual migrations.

-- 1. Core tables, indexes, triggers and Google profile sync

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text not null,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.capsules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  predictions jsonb not null default '{}' check (jsonb_typeof(predictions) = 'object'),
  goals jsonb not null default '[]' check (jsonb_typeof(goals) = 'array'),
  journal_entry text not null default '' check (char_length(journal_entry) <= 20000),
  final_letter text not null default '' check (char_length(final_letter) <= 20000),
  privacy text not null default 'private' check (privacy in ('private','shared')),
  status text not null default 'draft' check (status in ('draft','sealed','delivered')),
  delivery_at timestamptz not null default '2027-12-31T00:00:00Z',
  timezone text not null default 'UTC',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  sealed_at timestamptz,
  check (status = 'draft' or sealed_at is not null)
);
create table public.capsule_photos (
  id uuid primary key default gen_random_uuid(),
  capsule_id uuid not null references public.capsules(id) on delete cascade,
  storage_path text not null unique,
  display_order int not null default 0 check (display_order >= 0),
  created_at timestamptz not null default now(),
  unique (capsule_id, display_order) deferrable
);
create table public.capsule_songs (
  id uuid primary key default gen_random_uuid(),
  capsule_id uuid not null unique references public.capsules(id) on delete cascade,
  provider text not null,
  provider_track_id text not null,
  title text not null,
  artist text not null,
  artwork_url text check (artwork_url like 'https://%'),
  external_url text not null check (external_url like 'https://%'),
  created_at timestamptz not null default now()
);
create table public.delivery_jobs (
  id uuid primary key default gen_random_uuid(),
  capsule_id uuid not null unique references public.capsules(id) on delete cascade,
  recipient_email text not null,
  scheduled_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending','processing','sent','failed')),
  attempts int not null default 0 check (attempts >= 0),
  last_error text,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index delivery_jobs_due on public.delivery_jobs (scheduled_at) where status = 'pending';
create table public.delivery_logs (
  id uuid primary key default gen_random_uuid(),
  delivery_job_id uuid not null references public.delivery_jobs(id) on delete cascade,
  event_type text not null,
  message text,
  created_at timestamptz not null default now()
);
create index delivery_logs_job on public.delivery_logs (delivery_job_id, created_at);

create function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
create trigger touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger touch before update on public.capsules for each row execute function public.touch_updated_at();
create trigger touch before update on public.delivery_jobs for each row execute function public.touch_updated_at();

-- creates or refreshes the profile whenever Google sign-in changes the auth user
create function public.sync_profile() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (new.id, new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    coalesce(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture'))
  on conflict (id) do update set email = excluded.email, full_name = excluded.full_name, avatar_url = excluded.avatar_url;
  return new;
end $$;
revoke execute on function public.sync_profile() from public, anon, authenticated;
create trigger on_auth_user_changed after insert or update of email, raw_user_meta_data on auth.users
  for each row execute function public.sync_profile();


-- 2. Row Level Security and grants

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


-- 3. Editor fields and validation

-- Run after schema.sql and rls-policies.sql
alter table public.capsules
  add column born_at timestamp,
  add constraint goals_size check (jsonb_array_length(goals) <= 20 and octet_length(goals::text) <= 20000),
  add constraint predictions_size check (octet_length(predictions::text) <= 4000);
grant insert (born_at), update (born_at) on public.capsules to authenticated;


-- 4. Private photo bucket, policies and reorder function

-- Run after 002_editor.sql. Private bucket, JPEG only, 2 MB per developed photo.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('capsule-photos', 'capsule-photos', false, 2097152, '{image/jpeg}');

-- users read only their own folder, and change it only while the capsule is unsealed
create policy photos_object_read on storage.objects for select to authenticated
  using (bucket_id = 'capsule-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy photos_object_add on storage.objects for insert to authenticated
  with check (bucket_id = 'capsule-photos' and (storage.foldername(name))[1] = (select auth.uid())::text
    and not exists (select 1 from public.capsules where user_id = (select auth.uid()) and status <> 'draft'));
create policy photos_object_remove on storage.objects for delete to authenticated
  using (bucket_id = 'capsule-photos' and (storage.foldername(name))[1] = (select auth.uid())::text
    and not exists (select 1 from public.capsules where user_id = (select auth.uid()) and status <> 'draft'));

alter table public.capsule_photos add constraint photo_limit check (display_order < 10);

-- one statement, so the deferrable unique constraint is checked after all rows move; RLS still applies
create function public.reorder_photos(ids uuid[]) returns void language sql set search_path = '' as $$
  update public.capsule_photos set display_order = array_position(ids, id) - 1 where id = any(ids)
$$;
revoke execute on function public.reorder_photos(uuid[]) from public, anon;
grant execute on function public.reorder_photos(uuid[]) to authenticated;


-- 5. YouTube song validation

-- Run after 003_photos.sql. YouTube only, with every link derived from the video ID.
alter table public.capsule_songs
  add constraint song_youtube check (provider = 'youtube' and provider_track_id ~ '^[A-Za-z0-9_-]{11}$'
    and external_url = 'https://www.youtube.com/watch?v=' || provider_track_id
    and artwork_url = 'https://i.ytimg.com/vi/' || provider_track_id || '/mqdefault.jpg'),
  add constraint song_text check (char_length(title) <= 200 and char_length(artist) <= 200);


-- 6. Capsule sealing and delivery job creation

-- Run after 004_music.sql. Sealing is the only way a browser can change a capsule's status.
create function public.seal_capsule(opens timestamptz, zone text) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.capsules; mail text; job uuid;
begin
  select * into c from public.capsules where user_id = (select auth.uid()) for update;
  if c.id is null then raise exception 'Start your capsule first.'; end if;
  if c.status <> 'draft' then raise exception 'This capsule is already sealed.'; end if;
  if c.final_letter !~ '\S' and c.journal_entry !~ '\S' then raise exception 'Write your letter or a journal entry first.'; end if;
  -- midnight starting 31 December 2027, in any time zone
  if opens is null or opens <= now() or opens not between '2027-12-30T10:00Z' and '2027-12-31T12:00Z' then
    raise exception 'That opening date isn’t available.'; end if;
  update public.capsules set status = 'sealed', sealed_at = now(), delivery_at = opens, timezone = left(coalesce(zone, 'UTC'), 60) where id = c.id;
  select email into mail from public.profiles where id = c.user_id;
  insert into public.delivery_jobs (capsule_id, recipient_email, scheduled_at) values (c.id, mail, opens) returning id into job;
  insert into public.delivery_logs (delivery_job_id, event_type, message) values (job, 'scheduled', 'Capsule sealed');
end $$;
revoke execute on function public.seal_capsule(timestamptz, text) from public, anon;
grant execute on function public.seal_capsule(timestamptz, text) to authenticated;


-- 7. Delivery worker functions and search quota

-- Run after 005_sealing.sql. Delivery queue (server only) and a daily song-search limit per user.
create function public.claim_jobs(batch int) returns setof public.delivery_jobs language sql set search_path = '' as $$
  update public.delivery_jobs set status = 'processing', attempts = attempts + 1
  where id in (select id from public.delivery_jobs
    where scheduled_at <= now() and attempts < 5
      and ((status = 'pending' and (attempts = 0 or updated_at < now() - interval '1 hour'))
        or (status = 'processing' and updated_at < now() - interval '15 minutes'))
    order by scheduled_at limit batch for update skip locked)
  returning *
$$;
create function public.finish_job(job uuid, err text default null) returns void language plpgsql set search_path = '' as $$
declare capsule uuid;
begin
  update public.delivery_jobs set status = case when err is null then 'sent' when attempts < 5 then 'pending' else 'failed' end,
    sent_at = case when err is null then now() end, last_error = left(err, 500)
  where id = job returning capsule_id into capsule;
  if err is null then update public.capsules set status = 'delivered' where id = capsule; end if;
  insert into public.delivery_logs (delivery_job_id, event_type, message) values (job, case when err is null then 'sent' else 'error' end, left(err, 500));
end $$;
revoke execute on function public.claim_jobs(int), public.finish_job(uuid, text) from public, anon, authenticated;
grant execute on function public.claim_jobs(int), public.finish_job(uuid, text) to service_role;

create table public.search_usage (user_id uuid not null references auth.users(id) on delete cascade, day date not null default current_date, n int not null default 1, primary key (user_id, day));
alter table public.search_usage enable row level security;
create function public.take_search() returns boolean language sql security definer set search_path = '' as $$
  insert into public.search_usage (user_id) values ((select auth.uid()))
  on conflict (user_id, day) do update set n = public.search_usage.n + 1
  returning n <= 15
$$;
revoke execute on function public.take_search() from public, anon;
grant execute on function public.take_search() to authenticated;
