UPDATE storage.buckets
SET public = false,
    file_size_limit = 10551296,
    allowed_mime_types = ARRAY['application/octet-stream']
WHERE id = 'attachments';

ALTER TABLE public.attachments
  DROP CONSTRAINT IF EXISTS attachments_size_bytes_check;

ALTER TABLE public.attachments
  ADD CONSTRAINT attachments_size_bytes_check
  CHECK (size_bytes > 0 AND size_bytes <= 10551296);
