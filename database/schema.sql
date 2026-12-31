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
