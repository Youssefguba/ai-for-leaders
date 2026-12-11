-- The form no longer asks for role type or company size.
-- Keep the columns (and any existing answers) but stop requiring role_type.
alter table public.applications alter column role_type drop not null;
