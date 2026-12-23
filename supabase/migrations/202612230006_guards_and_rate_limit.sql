CREATE OR REPLACE FUNCTION private.guard_conversation_member_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF current_setting('relay.bypass_member_guard', true) IS DISTINCT FROM 'on' THEN
    IF NEW.conversation_id IS DISTINCT FROM OLD.conversation_id
      OR NEW.user_id IS DISTINCT FROM OLD.user_id
      OR NEW.role IS DISTINCT FROM OLD.role
      OR NEW.joined_at IS DISTINCT FROM OLD.joined_at
      OR NEW.left_at IS DISTINCT FROM OLD.left_at THEN
      RAISE EXCEPTION 'Cannot modify protected membership fields';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER conversation_members_guard_update_trg
  BEFORE UPDATE ON public.conversation_members
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_conversation_member_update();

CREATE OR REPLACE FUNCTION private.guard_conversation_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF current_setting('relay.bypass_conversation_guard', true) IS DISTINCT FROM 'on' THEN
    IF NEW.id IS DISTINCT FROM OLD.id
      OR NEW.type IS DISTINCT FROM OLD.type
      OR NEW.dm_key IS DISTINCT FROM OLD.dm_key
      OR NEW.created_by IS DISTINCT FROM OLD.created_by
      OR NEW.created_at IS DISTINCT FROM OLD.created_at
      OR NEW.current_key_version IS DISTINCT FROM OLD.current_key_version THEN
      RAISE EXCEPTION 'Cannot modify protected conversation fields';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER conversations_guard_update_trg
  BEFORE UPDATE ON public.conversations
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_conversation_update();

CREATE OR REPLACE FUNCTION private.enforce_message_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_reply_conv_id uuid;
  v_key_version integer;
  v_recent_count integer;
BEGIN
  SELECT c.current_key_version
  INTO v_key_version
  FROM public.conversations c
  WHERE c.id = NEW.conversation_id;

  IF v_key_version IS NULL THEN
    RAISE EXCEPTION 'Conversation not found';
  END IF;

  IF NEW.key_version > v_key_version THEN
    RAISE EXCEPTION 'Invalid key_version';
  END IF;

  IF NEW.reply_to_id IS NOT NULL THEN
    SELECT m.conversation_id
    INTO v_reply_conv_id
    FROM public.messages m
    WHERE m.id = NEW.reply_to_id;

    IF v_reply_conv_id IS DISTINCT FROM NEW.conversation_id THEN
      RAISE EXCEPTION 'reply_to_id must belong to the same conversation';
    END IF;
  END IF;

  IF private.is_dm_blocked(NEW.conversation_id, NEW.sender_id) THEN
    RAISE EXCEPTION 'Cannot send messages while blocked';
  END IF;

  SELECT count(*)::integer
  INTO v_recent_count
  FROM public.messages m
  WHERE m.sender_id = NEW.sender_id
    AND m.created_at >= now() - interval '10 seconds';

  IF v_recent_count >= 15 THEN
    RAISE EXCEPTION 'Send rate limit exceeded' USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER messages_enforce_insert_trg
  BEFORE INSERT ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION private.enforce_message_insert();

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
  RETURN NEW;
END;
$$;

CREATE TRIGGER messages_guard_update_trg
  BEFORE UPDATE ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_message_update();
