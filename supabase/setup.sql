-- Setup for a NEW dedicated EscapeBox Supabase project; review before executing.
-- A private JSON document intentionally retains the existing v1 game model
-- including questionnaire answers; normalization can follow without data loss.
begin;
create table if not exists public.escape_projects (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  document jsonb not null check(jsonb_typeof(document) = 'object' and coalesce(document->>'id','') = id::text and octet_length(document::text) <= 5000000),
  updated_at timestamptz not null default now()
);
create index if not exists escape_projects_owner_updated on public.escape_projects(owner_id,updated_at desc);
alter table public.escape_projects enable row level security;
revoke all on public.escape_projects from anon, public;
grant select,insert,update,delete on public.escape_projects to authenticated;
drop policy if exists escape_owner_select on public.escape_projects;
drop policy if exists escape_owner_insert on public.escape_projects;
drop policy if exists escape_owner_update on public.escape_projects;
drop policy if exists escape_owner_delete on public.escape_projects;
create policy escape_owner_select on public.escape_projects for select to authenticated using ((select auth.uid()) = owner_id);
create policy escape_owner_insert on public.escape_projects for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy escape_owner_update on public.escape_projects for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy escape_owner_delete on public.escape_projects for delete to authenticated using ((select auth.uid()) = owner_id);
commit;
