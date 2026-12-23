DROP FUNCTION IF EXISTS public.rotate_conversation_key(uuid, jsonb);

CREATE FUNCTION public.rotate_conversation_key(
  p_conversation_id uuid,
  p_wrapped_keys jsonb,
  p_expected_key_version integer DEFAULT NULL
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_me uuid := auth.uid();
  v_type public.conversation_type;
  v_current_version integer;
  v_new_version integer;
  v_entry jsonb;
  v_target_uid uuid;
BEGIN
  IF v_me IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  SELECT c.type, c.current_key_version
  INTO v_type, v_current_version
  FROM public.conversations c
  WHERE c.id = p_conversation_id
  FOR UPDATE;

  IF v_type IS NULL THEN
    RAISE EXCEPTION 'Conversation not found';
  END IF;
  IF NOT private.is_active_member(p_conversation_id, v_me) THEN
    RAISE EXCEPTION 'Insufficient permissions';
  END IF;
  IF p_expected_key_version IS NOT NULL AND v_current_version <> p_expected_key_version THEN
    RAISE EXCEPTION 'Key version conflict: refetch conversation keys' USING ERRCODE = '40001';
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

REVOKE ALL ON FUNCTION public.rotate_conversation_key(uuid, jsonb, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rotate_conversation_key(uuid, jsonb, integer) TO authenticated;
