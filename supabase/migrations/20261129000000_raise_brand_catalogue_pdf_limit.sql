-- Align the private brand-catalogues bucket with the 100 MB upload limit used
-- by the admin catalogue API. PDFs remain private and PDF-only.
update storage.buckets
  set file_size_limit = 104857600
  where id = 'brand-catalogues';
