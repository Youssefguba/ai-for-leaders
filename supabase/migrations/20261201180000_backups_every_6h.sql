-- Backups every 6 hours: pg_cron calls the `backup-data` Edge Function at 00:00, 06:00,
-- 12:00 and 18:00 UTC. Each run adds a new JSON snapshot of every table (and copies new
-- payment-proof images) to the private `backups` bucket.
--
-- Nothing is ever deleted or overwritten: no retention, no cleanup. This migration only
-- adds a bucket, an extension and a cron job; it does not touch existing data.
-- Uses the existing vault secret `notify_webhook_secret` (= the functions' WEBHOOK_SECRET).

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

-- Private bucket, no policies: only the service role (the Edge Function, the dashboard)
-- can read or write it. `do nothing` leaves an existing bucket and its files untouched.
insert into storage.buckets (id, name, public)
values ('backups', 'backups', false)
on conflict (id) do nothing;

create or replace function public.run_backup()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  secret text;
begin
  select decrypted_secret into secret
    from vault.decrypted_secrets where name = 'notify_webhook_secret' limit 1;

  perform net.http_post(
    url := 'https://fmcarodnmqwqvivudyhw.supabase.co/functions/v1/backup-data',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-webhook-secret', coalesce(secret, '')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000
  );
end;
$$;

revoke all on function public.run_backup() from public, anon, authenticated;

select cron.schedule('backup-data-every-6h', '0 */6 * * *', 'select public.run_backup()');
