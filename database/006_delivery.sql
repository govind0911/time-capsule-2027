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
