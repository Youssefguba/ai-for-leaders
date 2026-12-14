-- What a visitor typed into the /apply form, saved as they go, even if they never press Send.
-- Written by the `track-visit` Edge Function with the rest of the visit (the public key
-- still has no access to `visits`); read by admins in the dashboard's "Unfinished" page.
-- Shape: { full_name, phone, email, job_title, company, ai_experience, pain_point,
--          source, promo_code, last_field, updated_at }  (only fields with a value)

alter table public.visits add column if not exists form_draft jsonb;
comment on column public.visits.form_draft is 'What the visitor typed into the apply form, kept even if they never sent it';

-- The dashboard lists drafts; this keeps that lookup cheap as visits grow.
create index if not exists visits_form_draft_idx on public.visits (updated_at desc) where form_draft is not null;
