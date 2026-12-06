-- Drawing from a Photo: table, storage buckets and security policies.
-- Paste into Supabase dashboard → SQL Editor → Run. Safe to run more than once.

begin;

-- ---------------------------------------------------------------- table

create table if not exists public.drawings (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title          text not null check (char_length(title) between 1 and 200),
  -- the source: either an uploaded photo or one of the built-in samples
  original_path  text,
  preset_id      text,
  -- the result
  drawing_path   text not null,
  thumb_path     text not null,
  width          integer not null check (width > 0),
  height         integer not null check (height > 0),
  -- everything needed to keep editing
  settings       jsonb not null,
  eraser_strokes jsonb not null default '[]'::jsonb,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint drawings_has_source check (num_nonnulls(original_path, preset_id) = 1)
);

create index if not exists drawings_user_updated_idx on public.drawings (user_id, updated_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists drawings_set_updated_at on public.drawings;
create trigger drawings_set_updated_at
  before update on public.drawings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------- table security

alter table public.drawings enable row level security;

revoke all on public.drawings from anon;
grant select, insert, update, delete on public.drawings to authenticated;

drop policy if exists "Users read own drawings" on public.drawings;
create policy "Users read own drawings" on public.drawings
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Users add own drawings" on public.drawings;
create policy "Users add own drawings" on public.drawings
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Users change own drawings" on public.drawings;
create policy "Users change own drawings" on public.drawings
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own drawings" on public.drawings;
create policy "Users delete own drawings" on public.drawings
  for delete to authenticated using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------- storage
-- Both buckets are private. Files live under {user_id}/{drawing_id}/…
-- 50 MB is also the per-file maximum on Supabase's free plan.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('originals', 'originals', false, 52428800, array['image/*']),
  ('drawings',  'drawings',  false, 52428800, array['image/png', 'image/jpeg'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users read own drawing files" on storage.objects;
create policy "Users read own drawing files" on storage.objects
  for select to authenticated using (
    bucket_id in ('originals', 'drawings')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users upload own drawing files" on storage.objects;
create policy "Users upload own drawing files" on storage.objects
  for insert to authenticated with check (
    bucket_id in ('originals', 'drawings')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users delete own drawing files" on storage.objects;
create policy "Users delete own drawing files" on storage.objects
  for delete to authenticated using (
    bucket_id in ('originals', 'drawings')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

commit;
