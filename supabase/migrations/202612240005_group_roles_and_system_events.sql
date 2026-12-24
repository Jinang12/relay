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

      PERFORM realtime.send(
        payload => jsonb_build_object('conversation_id', v_conv_id),
        event => 'conversation_added',
        topic => 'user:' || v_uid::text,
        private => true
      );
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

  PERFORM realtime.send(
    payload => jsonb_build_object('conversation_id', p_conversation_id, 'user_id', p_user_id, 'key_version', v_new_version),
    event => 'member_added',
    topic => 'conversation:' || p_conversation_id::text,
    private => true
  );

  PERFORM realtime.send(
    payload => jsonb_build_object('conversation_id', p_conversation_id),
    event => 'conversation_added',
    topic => 'user:' || p_user_id::text,
    private => true
  );

  RETURN v_new_version;
END;
$$;

DROP FUNCTION IF EXISTS public.remove_member(uuid, uuid, jsonb);

CREATE OR REPLACE FUNCTION public.remove_member(
  p_conversation_id uuid,
  p_user_id uuid,
  p_wrapped_keys jsonb DEFAULT '[]'::jsonb,
  p_system_client_id uuid DEFAULT NULL,
  p_system_ciphertext text DEFAULT NULL,
  p_system_iv text DEFAULT NULL
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_me uuid := auth.uid();
  v_type public.conversation_type;
  v_my_role public.conversation_role;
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

  SELECT cm.role INTO v_my_role
  FROM public.conversation_members cm
  WHERE cm.conversation_id = p_conversation_id
    AND cm.user_id = v_me
    AND cm.left_at IS NULL;

  IF v_my_role IS NULL THEN
    RAISE EXCEPTION 'Active membership required';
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
    IF v_my_role NOT IN ('owner', 'admin') THEN
      RAISE EXCEPTION 'Insufficient permissions';
    END IF;
    IF v_target_role = 'owner' THEN
      RAISE EXCEPTION 'Cannot remove conversation owner';
    END IF;
    IF v_target_role = 'admin' AND v_my_role <> 'owner' THEN
      RAISE EXCEPTION 'Only group owner can remove admins';
    END IF;
  ELSIF v_target_role = 'owner' AND EXISTS (
    SELECT 1
    FROM public.conversation_members cm
    WHERE cm.conversation_id = p_conversation_id
      AND cm.user_id <> v_me
      AND cm.left_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Transfer group ownership before leaving';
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

  IF p_system_client_id IS NOT NULL
    AND p_system_ciphertext IS NOT NULL
    AND p_system_iv IS NOT NULL THEN
    INSERT INTO public.messages (
      conversation_id, sender_id, client_id, kind, ciphertext, iv, key_version
    ) VALUES (
      p_conversation_id,
      v_me,
      p_system_client_id,
      'system',
      p_system_ciphertext,
      p_system_iv,
      v_new_version
    )
    ON CONFLICT (sender_id, client_id) DO NOTHING;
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

CREATE OR REPLACE FUNCTION public.update_group_member_role(
  p_conversation_id uuid,
  p_user_id uuid,
  p_role public.conversation_role
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_me uuid := auth.uid();
  v_type public.conversation_type;
  v_my_role public.conversation_role;
  v_target_role public.conversation_role;
BEGIN
  IF v_me IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_role NOT IN ('admin', 'member') THEN
    RAISE EXCEPTION 'Role must be admin or member';
  END IF;

  SELECT c.type INTO v_type
  FROM public.conversations c
  WHERE c.id = p_conversation_id
  FOR UPDATE;

  IF v_type IS NULL OR v_type <> 'group' THEN
    RAISE EXCEPTION 'Group conversation not found';
  END IF;

  SELECT cm.role INTO v_my_role
  FROM public.conversation_members cm
  WHERE cm.conversation_id = p_conversation_id
    AND cm.user_id = v_me
    AND cm.left_at IS NULL;

  IF v_my_role <> 'owner' THEN
    RAISE EXCEPTION 'Only group owner can change roles';
  END IF;

  IF p_user_id = v_me THEN
    RAISE EXCEPTION 'Owner cannot change own role';
  END IF;

  SELECT cm.role INTO v_target_role
  FROM public.conversation_members cm
  WHERE cm.conversation_id = p_conversation_id
    AND cm.user_id = p_user_id
    AND cm.left_at IS NULL;

  IF v_target_role IS NULL OR v_target_role = 'owner' THEN
    RAISE EXCEPTION 'Target active member not found';
  END IF;

  PERFORM set_config('relay.bypass_member_guard', 'on', true);

  UPDATE public.conversation_members
  SET role = p_role
  WHERE conversation_id = p_conversation_id
    AND user_id = p_user_id
    AND left_at IS NULL;

  PERFORM realtime.send(
    payload => jsonb_build_object('conversation_id', p_conversation_id, 'user_id', p_user_id, 'role', p_role),
    event => 'member_role_changed',
    topic => 'conversation:' || p_conversation_id::text,
    private => true
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.transfer_group_ownership(
  p_conversation_id uuid,
  p_new_owner_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_me uuid := auth.uid();
  v_type public.conversation_type;
  v_my_role public.conversation_role;
BEGIN
  IF v_me IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_new_owner_id = v_me THEN
    RAISE EXCEPTION 'Already group owner';
  END IF;

  SELECT c.type INTO v_type
  FROM public.conversations c
  WHERE c.id = p_conversation_id
  FOR UPDATE;

  IF v_type IS NULL OR v_type <> 'group' THEN
    RAISE EXCEPTION 'Group conversation not found';
  END IF;

  SELECT cm.role INTO v_my_role
  FROM public.conversation_members cm
  WHERE cm.conversation_id = p_conversation_id
    AND cm.user_id = v_me
    AND cm.left_at IS NULL;

  IF v_my_role <> 'owner' THEN
    RAISE EXCEPTION 'Only group owner can transfer ownership';
  END IF;

  IF NOT private.is_active_member(p_conversation_id, p_new_owner_id) THEN
    RAISE EXCEPTION 'Target must be an active member';
  END IF;

  PERFORM set_config('relay.bypass_member_guard', 'on', true);

  UPDATE public.conversation_members
  SET role = 'admin'
  WHERE conversation_id = p_conversation_id
    AND user_id = v_me
    AND left_at IS NULL;

  UPDATE public.conversation_members
  SET role = 'owner'
  WHERE conversation_id = p_conversation_id
    AND user_id = p_new_owner_id
    AND left_at IS NULL;

  PERFORM realtime.send(
    payload => jsonb_build_object('conversation_id', p_conversation_id, 'user_id', p_new_owner_id, 'role', 'owner'),
    event => 'member_role_changed',
    topic => 'conversation:' || p_conversation_id::text,
    private => true
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.get_conversation_members(p_conversation_id uuid)
RETURNS TABLE (
  user_id uuid,
  username text,
  display_name text,
  avatar_path text,
  role public.conversation_role,
  joined_at timestamptz,
  last_read_message_id bigint,
  last_delivered_message_id bigint,
  last_seen_at timestamptz,
  has_public_key boolean
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT private.is_active_member(p_conversation_id, auth.uid()) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  RETURN QUERY
  SELECT
    cm.user_id,
    p.username::text,
    p.display_name,
    p.avatar_path,
    cm.role,
    cm.joined_at,
    cm.last_read_message_id,
    cm.last_delivered_message_id,
    p.last_seen_at,
    EXISTS (
      SELECT 1 FROM public.user_keys uk WHERE uk.user_id = cm.user_id
    ) AS has_public_key
  FROM public.conversation_members cm
  JOIN public.profiles p ON p.id = cm.user_id
  WHERE cm.conversation_id = p_conversation_id
    AND cm.left_at IS NULL
  ORDER BY
    CASE cm.role
      WHEN 'owner' THEN 0
      WHEN 'admin' THEN 1
      ELSE 2
    END,
    cm.joined_at ASC;
END;
$$;

CREATE OR REPLACE FUNCTION private.handle_conversation_after_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_member_id uuid;
BEGIN
  IF NEW.type = 'group' AND (
    NEW.title IS DISTINCT FROM OLD.title
    OR NEW.avatar_path IS DISTINCT FROM OLD.avatar_path
  ) THEN
    PERFORM realtime.send(
      payload => jsonb_build_object(
        'conversation_id', NEW.id,
        'title', NEW.title,
        'avatar_path', NEW.avatar_path
      ),
      event => 'group_updated',
      topic => 'conversation:' || NEW.id::text,
      private => true
    );

    FOR v_member_id IN
      SELECT cm.user_id
      FROM public.conversation_members cm
      WHERE cm.conversation_id = NEW.id
        AND cm.left_at IS NULL
    LOOP
      PERFORM realtime.send(
        payload => jsonb_build_object('conversation_id', NEW.id),
        event => 'conversation_updated',
        topic => 'user:' || v_member_id::text,
        private => true
      );
    END LOOP;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS conversations_after_update_trg ON public.conversations;
CREATE TRIGGER conversations_after_update_trg
  AFTER UPDATE ON public.conversations
  FOR EACH ROW
  EXECUTE FUNCTION private.handle_conversation_after_update();

REVOKE ALL ON FUNCTION
  public.create_group(text, uuid[], jsonb, text),
  public.add_member(uuid, uuid, jsonb),
  public.remove_member(uuid, uuid, jsonb, uuid, text, text),
  public.update_group_member_role(uuid, uuid, public.conversation_role),
  public.transfer_group_ownership(uuid, uuid),
  public.get_conversation_members(uuid)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION
  public.create_group(text, uuid[], jsonb, text),
  public.add_member(uuid, uuid, jsonb),
  public.remove_member(uuid, uuid, jsonb, uuid, text, text),
  public.update_group_member_role(uuid, uuid, public.conversation_role),
  public.transfer_group_ownership(uuid, uuid),
  public.get_conversation_members(uuid)
TO authenticated;
