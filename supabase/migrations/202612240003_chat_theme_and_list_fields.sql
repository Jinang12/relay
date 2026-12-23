ALTER TABLE public.conversation_members
  ADD COLUMN IF NOT EXISTS chat_theme text NOT NULL DEFAULT 'cobalt';

ALTER TABLE public.conversation_members
  DROP CONSTRAINT IF EXISTS conversation_members_chat_theme_chk;

ALTER TABLE public.conversation_members
  ADD CONSTRAINT conversation_members_chat_theme_chk CHECK (
    chat_theme IN ('cobalt', 'emerald', 'violet', 'amber', 'rose', 'slate')
  );

GRANT UPDATE (chat_theme) ON public.conversation_members TO authenticated;

DROP FUNCTION IF EXISTS public.list_conversations();

CREATE FUNCTION public.list_conversations()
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
  other_avatar_path text,
  last_message_client_id uuid,
  chat_theme text,
  other_last_read_message_id bigint,
  other_last_seen_at timestamptz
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
    op.avatar_path,
    lm.client_id,
    cm.chat_theme,
    op.last_read_message_id,
    op.last_seen_at
  FROM public.conversation_members cm
  JOIN public.conversations c ON c.id = cm.conversation_id
  LEFT JOIN LATERAL (
    SELECT m.id, m.sender_id, m.kind, m.ciphertext, m.iv, m.key_version, m.created_at, m.client_id
    FROM public.messages m
    WHERE m.conversation_id = c.id
      AND m.deleted_at IS NULL
    ORDER BY m.id DESC
    LIMIT 1
  ) lm ON true
  LEFT JOIN LATERAL (
    SELECT p.id, p.username, p.display_name, p.avatar_path, ocm.last_read_message_id, p.last_seen_at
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

REVOKE ALL ON FUNCTION public.list_conversations() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_conversations() TO authenticated;
