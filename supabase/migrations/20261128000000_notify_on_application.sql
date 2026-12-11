-- Sends every new application to the `notify-application` Edge Function,
-- which forwards it to Telegram.
--
-- The shared secret lives in Vault as `notify_webhook_secret` and must equal the
-- function's WEBHOOK_SECRET. Create it once (not in this file) with:
--   select vault.create_secret(encode(extensions.gen_random_bytes(24), 'hex'), 'notify_webhook_secret');

create extension if not exists pg_net with schema extensions;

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

  -- Async HTTP call: never blocks or fails the insert.
  perform net.http_post(
    url := 'https://fmcarodnmqwqvivudyhw.supabase.co/functions/v1/notify-application',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-webhook-secret', coalesce(secret, '')
    ),
    body := jsonb_build_object('type', 'INSERT', 'record', to_jsonb(new))
  );
  return new;
end;
$$;

revoke all on function public.notify_new_application() from public, anon, authenticated;

create trigger applications_notify
  after insert on public.applications
  for each row execute function public.notify_new_application();
