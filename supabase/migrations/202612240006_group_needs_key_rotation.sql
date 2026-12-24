CREATE OR REPLACE FUNCTION public.group_needs_key_rotation(p_conversation_id uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT private.is_active_member(p_conversation_id, auth.uid()) THEN
    RETURN false;
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM public.conversations c
    JOIN public.conversation_members cm
      ON cm.conversation_id = c.id
     AND cm.left_at IS NULL
    JOIN public.user_keys uk
      ON uk.user_id = cm.user_id
    WHERE c.id = p_conversation_id
      AND c.type = 'group'
      AND NOT EXISTS (
        SELECT 1
        FROM public.conversation_keys ck
        WHERE ck.conversation_id = c.id
          AND ck.key_version = c.current_key_version
          AND ck.user_id = cm.user_id
      )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.group_needs_key_rotation(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.group_needs_key_rotation(uuid) TO authenticated;
