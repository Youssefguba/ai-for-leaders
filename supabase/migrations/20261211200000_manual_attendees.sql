-- Attendees added by hand from the admin dashboard (VIP guests, people who paid directly),
-- and a fee per person that overrides the automatic price.
-- Only adds columns and loosens rules for manual rows; no existing row is changed.

alter table public.applications
  add column if not exists manual boolean not null default false,
  add column if not exists is_vip boolean not null default false,
  add column if not exists fee numeric(10, 2) check (fee >= 0);
comment on column public.applications.manual is 'Added from the dashboard, not the public form';
comment on column public.applications.fee is 'What this person pays, in EGP. Null = workshop price minus their promo code';

-- Manual rows only need a name. The public form still has to send everything.
alter table public.applications
  alter column phone drop not null,
  alter column email drop not null,
  alter column job_title drop not null,
  alter column company drop not null,
  alter column ai_experience drop not null,
  alter column pain_point drop not null;
alter table public.applications add constraint applications_form_complete check (
  manual or (phone is not null and email is not null and job_title is not null
    and company is not null and ai_experience is not null and pain_point is not null)
);

-- Admins can add manual rows and set the fee / VIP flag. The public key gets no access to
-- the new columns, so nobody can give themselves a free seat through the form.
grant insert (full_name, phone, email, job_title, company, status, notes, manual, is_vip, fee)
  on public.applications to authenticated;
grant update (is_vip, fee) on public.applications to authenticated;
create policy "Admins add attendees" on public.applications
  for insert to authenticated with check ((select public.is_admin()) and manual);

-- Manual rows go to the Google Sheet but don't send a "new application" Telegram alert:
-- `notify-application` treats type UPDATE as sheet only.
create or replace function public.notify_new_application()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  secret text;
begin
  select decrypted_secret into secret
    from vault.decrypted_secrets where name = 'notify_webhook_secret' limit 1;

  -- Async HTTP call: never blocks or fails the insert/update.
  perform net.http_post(
    url := 'https://fmcarodnmqwqvivudyhw.supabase.co/functions/v1/notify-application',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-webhook-secret', coalesce(secret, '')
    ),
    body := jsonb_build_object('type', case when new.manual then 'UPDATE' else TG_OP end, 'record', to_jsonb(new))
  );
  return new;
end;
$$;
