-- InstaPay payment proof: applicants upload a screenshot of their transfer with the form.
-- The image goes to a private Storage bucket; the application row stores its path.
-- The public key can upload (never read, list or overwrite); only admins can view the images.

-- 1. Private bucket, images only, max 5 MB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('payment-proofs', 'payment-proofs', false, 5242880,
        array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "Anyone can upload a payment proof"
  on storage.objects for insert to anon
  with check (
    bucket_id = 'payment-proofs'
    and name ~ '^[0-9a-f-]{36}\.(jpg|jpeg|png|webp|heic|heif)$'
  );

create policy "Admins read payment proofs"
  on storage.objects for select to authenticated
  using (bucket_id = 'payment-proofs' and (select public.is_admin()));

-- 2. Path of the uploaded image on the application (null for older rows).
alter table public.applications add column if not exists payment_proof text
  check (payment_proof ~ '^[0-9a-f-]{36}\.(jpg|jpeg|png|webp|heic|heif)$');
grant insert (payment_proof) on public.applications to anon;
