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
