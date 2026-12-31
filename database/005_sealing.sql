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
