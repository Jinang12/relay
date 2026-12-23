CREATE OR REPLACE FUNCTION private.is_active_member(
  p_conversation_id uuid,
  p_user_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p_user_id IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.conversation_members cm
    WHERE cm.conversation_id = p_conversation_id
      AND cm.user_id = p_user_id
      AND cm.left_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION private.is_active_admin_or_owner(
  p_conversation_id uuid,
  p_user_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p_user_id IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.conversation_members cm
    WHERE cm.conversation_id = p_conversation_id
      AND cm.user_id = p_user_id
      AND cm.left_at IS NULL
      AND cm.role IN ('owner', 'admin')
  );
$$;

CREATE OR REPLACE FUNCTION private.can_access_message(
  p_message_id bigint,
  p_user_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p_user_id IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.messages m
    JOIN public.conversation_members cm
      ON cm.conversation_id = m.conversation_id
    WHERE m.id = p_message_id
      AND cm.user_id = p_user_id
      AND cm.left_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION private.is_message_sender_and_active(
  p_message_id bigint,
  p_user_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p_user_id IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.messages m
    JOIN public.conversation_members cm
      ON cm.conversation_id = m.conversation_id
    WHERE m.id = p_message_id
      AND m.sender_id = p_user_id
      AND cm.user_id = p_user_id
      AND cm.left_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION private.is_dm_blocked(
  p_conversation_id uuid,
  p_sender_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.conversations c
    JOIN public.conversation_members cm
      ON cm.conversation_id = c.id
    JOIN public.blocks b
      ON (b.blocker_id = p_sender_id AND b.blocked_id = cm.user_id)
      OR (b.blocker_id = cm.user_id AND b.blocked_id = p_sender_id)
    WHERE c.id = p_conversation_id
      AND c.type = 'direct'
      AND cm.user_id <> p_sender_id
  );
$$;

CREATE OR REPLACE FUNCTION private.can_access_realtime_topic(
  p_topic text,
  p_user_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_conv_id uuid;
BEGIN
  IF p_user_id IS NULL OR p_topic IS NULL THEN
    RETURN false;
  END IF;

  IF p_topic = 'user:' || p_user_id::text THEN
    RETURN true;
  END IF;

  IF p_topic ~ '^conversation:[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' THEN
    v_conv_id := substring(p_topic FROM 14)::uuid;
    RETURN private.is_active_member(v_conv_id, p_user_id);
  END IF;

  RETURN false;
END;
$$;

CREATE OR REPLACE FUNCTION private.can_access_storage_object(
  p_bucket_id text,
  p_name text,
  p_user_id uuid,
  p_require_owner boolean
)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_parts text[];
  v_conv_id uuid;
  v_uuid_regex text := '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$';
BEGIN
  IF p_user_id IS NULL OR p_bucket_id <> 'attachments' OR p_name IS NULL THEN
    RETURN false;
  END IF;

  v_parts := string_to_array(p_name, '/');
  IF array_length(v_parts, 1) < 3 THEN
    RETURN false;
  END IF;

  IF NOT (v_parts[1] ~ v_uuid_regex AND v_parts[2] ~ v_uuid_regex) THEN
    RETURN false;
  END IF;

  v_conv_id := v_parts[1]::uuid;
  IF p_require_owner AND v_parts[2] <> p_user_id::text THEN
    RETURN false;
  END IF;

  RETURN private.is_active_member(v_conv_id, p_user_id);
END;
$$;

GRANT USAGE ON SCHEMA private TO authenticated;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA private FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION
  private.is_active_member(uuid, uuid),
  private.is_active_admin_or_owner(uuid, uuid),
  private.can_access_message(bigint, uuid),
  private.is_message_sender_and_active(bigint, uuid),
  private.is_dm_blocked(uuid, uuid),
  private.can_access_realtime_topic(text, uuid),
  private.can_access_storage_object(text, text, uuid, boolean)
TO authenticated;
