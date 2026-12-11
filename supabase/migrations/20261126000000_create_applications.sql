-- Workshop applications submitted from the /apply page.
-- The public (anon) key can only INSERT the form columns. Nobody can read,
-- update or delete rows with it; manage applications from the Supabase dashboard.

create table public.applications (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),

  full_name     text not null check (char_length(full_name) between 2 and 120),
  phone         text not null check (phone ~ '^\+?[0-9 -]{8,20}$'),
  email         text not null check (char_length(email) <= 200 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  job_title     text not null check (char_length(job_title) between 2 and 120),
  company       text not null check (char_length(company) between 1 and 160),
  role_type     text not null check (role_type in ('owner', 'ceo', 'manager', 'other')),
  ai_experience text not null check (ai_experience in ('never', 'tried', 'weekly', 'daily')),
  pain_point    text not null check (char_length(pain_point) between 5 and 1000),
  company_size  text check (company_size in ('1-10', '11-50', '51-200', '200+')),
  source        text check (source in ('linkedin', 'facebook', 'instagram', 'friend', 'other')),
  lang          text not null default 'en' check (lang in ('en', 'ar')),

  -- Your pipeline: new -> contacted -> paid -> confirmed (or rejected)
  status        text not null default 'new' check (status in ('new', 'contacted', 'paid', 'confirmed', 'rejected')),
  notes         text
);

create index applications_created_at_idx on public.applications (created_at desc);
create index applications_status_idx on public.applications (status);

alter table public.applications enable row level security;

-- Lock the table down, then allow only inserts of the form columns
-- (so the public can't set status, notes, id or created_at).
revoke all on public.applications from anon, authenticated;
grant insert (
  full_name, phone, email, job_title, company, role_type,
  ai_experience, pain_point, company_size, source, lang
) on public.applications to anon;

create policy "Anyone can submit an application"
  on public.applications
  for insert
  to anon
  with check (status = 'new' and notes is null);
