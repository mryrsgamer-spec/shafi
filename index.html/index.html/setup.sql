-- SHAFI APK publisher policies
-- Before running this SQL:
-- 1) Create a PUBLIC bucket named exactly: shafi-apk
-- 2) Create your admin user in Supabase Authentication > Users
-- 3) Replace admin@example.com below with that exact admin email address.
-- Public visitors can download from the public bucket URL. Only the admin email
-- can read/list, upload, or replace objects through the Storage API.

create policy "SHAFI admin can read release files"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'shafi-apk'
  and (auth.jwt() ->> 'email') = 'admin@example.com'
);

create policy "SHAFI admin can upload release files"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'shafi-apk'
  and (auth.jwt() ->> 'email') = 'admin@example.com'
);

create policy "SHAFI admin can replace release files"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'shafi-apk'
  and (auth.jwt() ->> 'email') = 'admin@example.com'
)
with check (
  bucket_id = 'shafi-apk'
  and (auth.jwt() ->> 'email') = 'admin@example.com'
);
