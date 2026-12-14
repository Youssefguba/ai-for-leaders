-- The /apply form now treats "which task eats your time" (pain_point) as optional,
-- so a form row may arrive without it. Paying with the form is optional too, but that
-- needs no change here: payment_proof has always been nullable.
-- Only loosens a rule; no existing row is changed. The 5-1000 character check on
-- pain_point still applies whenever it is filled in.

alter table public.applications drop constraint if exists applications_form_complete;
alter table public.applications add constraint applications_form_complete check (
  manual or (phone is not null and email is not null and job_title is not null
    and company is not null and ai_experience is not null)
);
