-- Also send status / comment edits (from the admin dashboard) to `notify-application`,
-- which upserts the row in the Google Sheet. Updates go to the sheet only, not Telegram.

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
    body := jsonb_build_object('type', TG_OP, 'record', to_jsonb(new))
  );
  return new;
end;
$$;

revoke all on function public.notify_new_application() from public, anon, authenticated;

drop trigger if exists applications_sync_update on public.applications;
create trigger applications_sync_update
  after update on public.applications
  for each row
  when (old.status is distinct from new.status or old.notes is distinct from new.notes)
  execute function public.notify_new_application();
