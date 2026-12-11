-- Admin dashboard: call statuses, a comment per person, and read/update access
-- for admin users only (listed in public.admins).

-- 1. Call status replaces the old pipeline (the table had no rows when this ran).
alter table public.applications drop constraint if exists applications_status_check;
update public.applications set status = 'not_called' where status not in ('not_called', 'called', 'coming', 'rejected');
alter table public.applications alter column status set default 'not_called';
alter table public.applications add constraint applications_status_check
  check (status in ('not_called', 'called', 'coming', 'rejected'));
comment on column public.applications.notes is 'Admin comment, edited from the dashboard';
alter table public.applications add column if not exists updated_at timestamptz;

drop policy if exists "Anyone can submit an application" on public.applications;
create policy "Anyone can submit an application"
  on public.applications for insert to anon
  with check (status = 'not_called' and notes is null);

-- 2. Who counts as an admin.
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins where user_id = (select auth.uid())) $$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- 3. Admins can read everyone and change only status + comment.
grant select on public.applications to authenticated;
grant update (status, notes, updated_at) on public.applications to authenticated;
create policy "Admins read applications" on public.applications
  for select to authenticated using ((select public.is_admin()));
create policy "Admins update applications" on public.applications
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Visit details (country, device, source) shown in the popup.
grant select on public.visits to authenticated;
create policy "Admins read visits" on public.visits
  for select to authenticated using ((select public.is_admin()));
