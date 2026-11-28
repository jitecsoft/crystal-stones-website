-- Keep manufacturer PDFs private. The public site lists catalogue items as
-- cards only; the PDF may contain factory contact details and is never served
-- publicly. Editors can still open it through the authenticated admin route.

update storage.buckets
  set public = false,
      file_size_limit = 52428800,
      allowed_mime_types = array['application/pdf']
  where id = 'brand-catalogues';

drop policy if exists "public reads brand catalogue files" on storage.objects;
drop policy if exists "editors read brand catalogue files" on storage.objects;

create policy "editors read brand catalogue files" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'brand-catalogues'
    and private.has_media_role(array['administrator','content_editor']::public.media_team_role[])
  );
