CREATE OR REPLACE FUNCTION private.guard_message_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id
    OR NEW.conversation_id IS DISTINCT FROM OLD.conversation_id
    OR NEW.sender_id IS DISTINCT FROM OLD.sender_id
    OR NEW.client_id IS DISTINCT FROM OLD.client_id
    OR NEW.kind IS DISTINCT FROM OLD.kind
    OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Cannot modify immutable message fields';
  END IF;

  IF OLD.deleted_at IS NOT NULL THEN
    RAISE EXCEPTION 'Cannot modify a deleted message';
  END IF;

  IF NEW.deleted_at IS NOT NULL THEN
    IF NEW.deleted_at < OLD.created_at THEN
      RAISE EXCEPTION 'Invalid deleted_at timestamp';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.ciphertext IS DISTINCT FROM OLD.ciphertext
    OR NEW.iv IS DISTINCT FROM OLD.iv
    OR NEW.edited_at IS DISTINCT FROM OLD.edited_at THEN
    IF OLD.kind <> 'text' THEN
      RAISE EXCEPTION 'Only text messages can be edited';
    END IF;
    IF now() - OLD.created_at > interval '15 minutes' THEN
      RAISE EXCEPTION 'Messages can only be edited within 15 minutes';
    END IF;
    IF NEW.edited_at IS NULL THEN
      NEW.edited_at := now();
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_message_for_everyone(p_message_id bigint)
RETURNS text[]
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_me uuid := auth.uid();
  v_sender uuid;
  v_conv_id uuid;
  v_paths text[];
BEGIN
  IF v_me IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT m.sender_id, m.conversation_id
  INTO v_sender, v_conv_id
  FROM public.messages m
  WHERE m.id = p_message_id
  FOR UPDATE;

  IF v_conv_id IS NULL THEN
    RAISE EXCEPTION 'Message not found';
  END IF;

  IF v_sender <> v_me OR NOT private.is_active_member(v_conv_id, v_me) THEN
    RAISE EXCEPTION 'Insufficient permissions';
  END IF;

  SELECT coalesce(array_agg(a.storage_path), ARRAY[]::text[])
  INTO v_paths
  FROM public.attachments a
  WHERE a.message_id = p_message_id;

  DELETE FROM public.attachments WHERE message_id = p_message_id;
  DELETE FROM public.message_reactions WHERE message_id = p_message_id;

  UPDATE public.messages
  SET ciphertext = '[deleted]',
      iv = '[deleted]',
      deleted_at = now()
  WHERE id = p_message_id;

  RETURN v_paths;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_message_for_everyone(bigint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_message_for_everyone(bigint) TO authenticated;
