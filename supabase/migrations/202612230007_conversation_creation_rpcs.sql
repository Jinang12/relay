CREATE OR REPLACE FUNCTION public.get_or_create_direct(
  p_other_user_id uuid,
  p_my_wrapped_key text DEFAULT NULL,
  p_my_iv text DEFAULT NULL,
  p_other_wrapped_key text DEFAULT NULL,
  p_other_iv text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_me uuid := auth.uid();
  v_dm_key text;
  v_conv_id uuid;
BEGIN
  IF v_me IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF p_other_user_id IS NULL OR p_other_user_id = v_me THEN
    RAISE EXCEPTION 'Invalid target user';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = p_other_user_id) THEN
    RAISE EXCEPTION 'Target user not found';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.blocks b
    WHERE (b.blocker_id = v_me AND b.blocked_id = p_other_user_id)
       OR (b.blocker_id = p_other_user_id AND b.blocked_id = v_me)
  ) THEN
    RAISE EXCEPTION 'Cannot create direct conversation with blocked user';
  END IF;

  v_dm_key := least(v_me::text, p_other_user_id::text) || ':' || greatest(v_me::text, p_other_user_id::text);
  PERFORM pg_advisory_xact_lock(hashtext(v_dm_key));

  SELECT c.id INTO v_conv_id
  FROM public.conversations c
  WHERE c.dm_key = v_dm_key;

  IF v_conv_id IS NULL THEN
    INSERT INTO public.conversations (type, dm_key, created_by)
    VALUES ('direct', v_dm_key, v_me)
    RETURNING id INTO v_conv_id;

    INSERT INTO public.conversation_members (conversation_id, user_id, role)
    VALUES
      (v_conv_id, v_me, 'member'),
      (v_conv_id, p_other_user_id, 'member')
    ON CONFLICT (conversation_id, user_id) DO NOTHING;

    IF p_my_wrapped_key IS NOT NULL AND p_my_iv IS NOT NULL THEN
      INSERT INTO public.conversation_keys (conversation_id, key_version, user_id, wrapped_by, wrapped_key, iv)
      VALUES (v_conv_id, 1, v_me, v_me, p_my_wrapped_key, p_my_iv)
      ON CONFLICT DO NOTHING;
    END IF;

    IF p_other_wrapped_key IS NOT NULL AND p_other_iv IS NOT NULL THEN
      INSERT INTO public.conversation_keys (conversation_id, key_version, user_id, wrapped_by, wrapped_key, iv)
      VALUES (v_conv_id, 1, p_other_user_id, v_me, p_other_wrapped_key, p_other_iv)
      ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  RETURN v_conv_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_group(
  p_title text,
  p_member_ids uuid[],
  p_wrapped_keys jsonb DEFAULT '[]'::jsonb,
  p_avatar_path text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_me uuid := auth.uid();
  v_conv_id uuid;
  v_clean_title text;
  v_uid uuid;
  v_entry jsonb;
BEGIN
  IF v_me IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  v_clean_title := btrim(coalesce(p_title, ''));
  IF char_length(v_clean_title) < 1 OR char_length(v_clean_title) > 100 THEN
    RAISE EXCEPTION 'Invalid group title';
  END IF;

  INSERT INTO public.conversations (type, title, avatar_path, created_by)
  VALUES ('group', v_clean_title, p_avatar_path, v_me)
  RETURNING id INTO v_conv_id;

  INSERT INTO public.conversation_members (conversation_id, user_id, role)
  VALUES (v_conv_id, v_me, 'owner');

  IF p_member_ids IS NOT NULL THEN
    FOR v_uid IN
      SELECT DISTINCT u
      FROM unnest(p_member_ids) AS u
      JOIN public.profiles p ON p.id = u
      WHERE u <> v_me
    LOOP
      INSERT INTO public.conversation_members (conversation_id, user_id, role)
      VALUES (v_conv_id, v_uid, 'member')
      ON CONFLICT (conversation_id, user_id) DO NOTHING;
    END LOOP;
  END IF;

  IF jsonb_typeof(p_wrapped_keys) = 'array' THEN
    FOR v_entry IN SELECT jsonb_array_elements(p_wrapped_keys) LOOP
      v_uid := (v_entry ->> 'user_id')::uuid;
      IF private.is_active_member(v_conv_id, v_uid) THEN
        INSERT INTO public.conversation_keys (
          conversation_id, key_version, user_id, wrapped_by, wrapped_key, iv
        ) VALUES (
          v_conv_id,
          1,
          v_uid,
          v_me,
          v_entry ->> 'wrapped_key',
          v_entry ->> 'iv'
        )
        ON CONFLICT (conversation_id, key_version, user_id) DO NOTHING;
      END IF;
    END LOOP;
  END IF;

  RETURN v_conv_id;
END;
$$;

REVOKE ALL ON FUNCTION
  public.get_or_create_direct(uuid, text, text, text, text),
  public.create_group(text, uuid[], jsonb, text)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION
  public.get_or_create_direct(uuid, text, text, text, text),
  public.create_group(text, uuid[], jsonb, text)
TO authenticated;
