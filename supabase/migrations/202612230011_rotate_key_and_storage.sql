CREATE OR REPLACE FUNCTION public.rotate_conversation_key(
  p_conversation_id uuid,
  p_wrapped_keys jsonb
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_me uuid := auth.uid();
  v_type public.conversation_type;
  v_new_version integer;
  v_entry jsonb;
  v_target_uid uuid;
BEGIN
  IF v_me IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  SELECT c.type INTO v_type
  FROM public.conversations c
  WHERE c.id = p_conversation_id
  FOR UPDATE;

  IF v_type IS NULL THEN
    RAISE EXCEPTION 'Conversation not found';
  END IF;
  IF NOT private.is_active_member(p_conversation_id, v_me) THEN
    RAISE EXCEPTION 'Insufficient permissions';
  END IF;

  PERFORM set_config('relay.bypass_conversation_guard', 'on', true);

  UPDATE public.conversations
  SET current_key_version = current_key_version + 1
  WHERE id = p_conversation_id
  RETURNING current_key_version INTO v_new_version;

  IF jsonb_typeof(p_wrapped_keys) = 'array' THEN
    FOR v_entry IN SELECT jsonb_array_elements(p_wrapped_keys) LOOP
      v_target_uid := (v_entry ->> 'user_id')::uuid;
      IF private.is_active_member(p_conversation_id, v_target_uid) THEN
        INSERT INTO public.conversation_keys (
          conversation_id, key_version, user_id, wrapped_by, wrapped_key, iv
        ) VALUES (
          p_conversation_id,
          v_new_version,
          v_target_uid,
          v_me,
          v_entry ->> 'wrapped_key',
          v_entry ->> 'iv'
        )
        ON CONFLICT (conversation_id, key_version, user_id) DO NOTHING;
      END IF;
    END LOOP;
  END IF;

  RETURN v_new_version;
END;
$$;

REVOKE ALL ON FUNCTION public.rotate_conversation_key(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rotate_conversation_key(uuid, jsonb) TO authenticated;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'attachments',
  'attachments',
  false,
  26214400,
  ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'audio/webm',
    'audio/ogg',
    'audio/mp4',
    'application/pdf',
    'application/octet-stream'
  ]
)
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'avatars',
  'avatars',
  false,
  2097152,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE POLICY attachments_storage_select ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'attachments'
    AND private.can_access_storage_object(bucket_id, name, (SELECT auth.uid()), false)
  );

CREATE POLICY attachments_storage_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'attachments'
    AND private.can_access_storage_object(bucket_id, name, (SELECT auth.uid()), true)
  );

CREATE POLICY attachments_storage_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'attachments'
    AND private.can_access_storage_object(bucket_id, name, (SELECT auth.uid()), true)
  );

CREATE POLICY avatars_storage_select ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'avatars');

CREATE POLICY avatars_storage_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

CREATE POLICY avatars_storage_update ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  )
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

CREATE POLICY avatars_storage_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );
