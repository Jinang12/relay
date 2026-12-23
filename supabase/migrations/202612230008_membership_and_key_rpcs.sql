CREATE OR REPLACE FUNCTION public.add_member(
  p_conversation_id uuid,
  p_user_id uuid,
  p_wrapped_keys jsonb DEFAULT '[]'::jsonb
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

  IF v_type IS NULL OR v_type <> 'group' THEN
    RAISE EXCEPTION 'Group conversation not found';
  END IF;
  IF NOT private.is_active_admin_or_owner(p_conversation_id, v_me) THEN
    RAISE EXCEPTION 'Insufficient permissions';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = p_user_id) THEN
    RAISE EXCEPTION 'User not found';
  END IF;

  PERFORM set_config('relay.bypass_member_guard', 'on', true);
  PERFORM set_config('relay.bypass_conversation_guard', 'on', true);

  INSERT INTO public.conversation_members (
    conversation_id, user_id, role, joined_at, left_at, last_delivered_message_id, last_read_message_id
  ) VALUES (
    p_conversation_id, p_user_id, 'member', now(), NULL, NULL, NULL
  )
  ON CONFLICT (conversation_id, user_id) DO UPDATE
  SET role = 'member',
      joined_at = now(),
      left_at = NULL,
      last_delivered_message_id = NULL,
      last_read_message_id = NULL;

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

CREATE OR REPLACE FUNCTION public.remove_member(
  p_conversation_id uuid,
  p_user_id uuid,
  p_wrapped_keys jsonb DEFAULT '[]'::jsonb
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_me uuid := auth.uid();
  v_type public.conversation_type;
  v_target_role public.conversation_role;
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

  IF v_type IS NULL OR v_type <> 'group' THEN
    RAISE EXCEPTION 'Group conversation not found';
  END IF;

  SELECT cm.role INTO v_target_role
  FROM public.conversation_members cm
  WHERE cm.conversation_id = p_conversation_id
    AND cm.user_id = p_user_id
    AND cm.left_at IS NULL;

  IF v_target_role IS NULL THEN
    RAISE EXCEPTION 'Active member not found';
  END IF;

  IF p_user_id <> v_me THEN
    IF NOT private.is_active_admin_or_owner(p_conversation_id, v_me) THEN
      RAISE EXCEPTION 'Insufficient permissions';
    END IF;
    IF v_target_role = 'owner' THEN
      RAISE EXCEPTION 'Cannot remove conversation owner';
    END IF;
  END IF;

  PERFORM set_config('relay.bypass_member_guard', 'on', true);
  PERFORM set_config('relay.bypass_conversation_guard', 'on', true);

  UPDATE public.conversation_members
  SET left_at = now()
  WHERE conversation_id = p_conversation_id
    AND user_id = p_user_id
    AND left_at IS NULL;

  UPDATE public.conversations
  SET current_key_version = current_key_version + 1
  WHERE id = p_conversation_id
  RETURNING current_key_version INTO v_new_version;

  IF jsonb_typeof(p_wrapped_keys) = 'array' THEN
    FOR v_entry IN SELECT jsonb_array_elements(p_wrapped_keys) LOOP
      v_target_uid := (v_entry ->> 'user_id')::uuid;
      IF v_target_uid <> p_user_id AND private.is_active_member(p_conversation_id, v_target_uid) THEN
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

  PERFORM realtime.send(
    payload => jsonb_build_object('conversation_id', p_conversation_id, 'user_id', p_user_id, 'key_version', v_new_version),
    event => 'member_removed',
    topic => 'conversation:' || p_conversation_id::text,
    private => true
  );

  PERFORM realtime.send(
    payload => jsonb_build_object('conversation_id', p_conversation_id),
    event => 'conversation_removed',
    topic => 'user:' || p_user_id::text,
    private => true
  );

  RETURN v_new_version;
END;
$$;

REVOKE ALL ON FUNCTION
  public.add_member(uuid, uuid, jsonb),
  public.remove_member(uuid, uuid, jsonb)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION
  public.add_member(uuid, uuid, jsonb),
  public.remove_member(uuid, uuid, jsonb)
TO authenticated;
