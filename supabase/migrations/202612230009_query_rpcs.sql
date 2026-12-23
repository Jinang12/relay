CREATE OR REPLACE FUNCTION public.list_conversations()
RETURNS TABLE (
  conversation_id uuid,
  type public.conversation_type,
  title text,
  avatar_path text,
  last_message_at timestamptz,
  current_key_version integer,
  my_role public.conversation_role,
  muted_until timestamptz,
  pinned_at timestamptz,
  archived_at timestamptz,
  last_read_message_id bigint,
  last_delivered_message_id bigint,
  unread_count bigint,
  last_message_id bigint,
  last_message_sender_id uuid,
  last_message_kind public.message_kind,
  last_message_ciphertext text,
  last_message_iv text,
  last_message_key_version integer,
  last_message_created_at timestamptz,
  other_user_id uuid,
  other_username text,
  other_display_name text,
  other_avatar_path text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    c.id,
    c.type,
    c.title,
    c.avatar_path,
    c.last_message_at,
    c.current_key_version,
    cm.role,
    cm.muted_until,
    cm.pinned_at,
    cm.archived_at,
    cm.last_read_message_id,
    cm.last_delivered_message_id,
    (
      SELECT count(*)::bigint
      FROM public.messages um
      WHERE um.conversation_id = c.id
        AND um.id > coalesce(cm.last_read_message_id, 0)
        AND um.sender_id <> auth.uid()
        AND um.deleted_at IS NULL
    ) AS unread_count,
    lm.id,
    lm.sender_id,
    lm.kind,
    lm.ciphertext,
    lm.iv,
    lm.key_version,
    lm.created_at,
    op.id,
    op.username::text,
    op.display_name,
    op.avatar_path
  FROM public.conversation_members cm
  JOIN public.conversations c ON c.id = cm.conversation_id
  LEFT JOIN LATERAL (
    SELECT m.id, m.sender_id, m.kind, m.ciphertext, m.iv, m.key_version, m.created_at
    FROM public.messages m
    WHERE m.conversation_id = c.id
      AND m.deleted_at IS NULL
    ORDER BY m.id DESC
    LIMIT 1
  ) lm ON true
  LEFT JOIN LATERAL (
    SELECT p.id, p.username, p.display_name, p.avatar_path
    FROM public.conversation_members ocm
    JOIN public.profiles p ON p.id = ocm.user_id
    WHERE c.type = 'direct'
      AND ocm.conversation_id = c.id
      AND ocm.user_id <> auth.uid()
    LIMIT 1
  ) op ON true
  WHERE cm.user_id = auth.uid()
    AND cm.left_at IS NULL
  ORDER BY cm.pinned_at DESC NULLS LAST, c.last_message_at DESC NULLS LAST, c.created_at DESC;
$$;

CREATE OR REPLACE FUNCTION public.mark_read(
  p_conversation_id uuid,
  p_message_id bigint
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_me uuid := auth.uid();
BEGIN
  IF v_me IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF NOT private.is_active_member(p_conversation_id, v_me) THEN
    RAISE EXCEPTION 'Not an active member';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.messages m
    WHERE m.id = p_message_id AND m.conversation_id = p_conversation_id
  ) THEN
    RAISE EXCEPTION 'Message not found in conversation';
  END IF;

  UPDATE public.conversation_members
  SET last_read_message_id = greatest(coalesce(last_read_message_id, 0), p_message_id),
      last_delivered_message_id = greatest(coalesce(last_delivered_message_id, 0), p_message_id)
  WHERE conversation_id = p_conversation_id
    AND user_id = v_me
    AND left_at IS NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.search_profiles(
  p_query text,
  p_limit integer DEFAULT 20
)
RETURNS TABLE (
  id uuid,
  username text,
  display_name text,
  avatar_path text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_prefix text;
  v_lim integer;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  v_prefix := lower(btrim(coalesce(p_query, '')));
  v_prefix := replace(replace(replace(v_prefix, '\', '\\'), '%', '\%'), '_', '\_');
  v_lim := least(greatest(coalesce(p_limit, 20), 1), 50);

  IF char_length(v_prefix) < 1 THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT p.id, p.username::text, p.display_name, p.avatar_path
  FROM public.profiles p
  WHERE lower(p.username::text) LIKE v_prefix || '%' ESCAPE '\'
  ORDER BY lower(p.username::text)
  LIMIT v_lim;
END;
$$;

REVOKE ALL ON FUNCTION
  public.list_conversations(),
  public.mark_read(uuid, bigint),
  public.search_profiles(text, integer)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION
  public.list_conversations(),
  public.mark_read(uuid, bigint),
  public.search_profiles(text, integer)
TO authenticated;
