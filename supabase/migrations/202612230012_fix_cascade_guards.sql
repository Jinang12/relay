CREATE OR REPLACE FUNCTION private.guard_conversation_member_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF coalesce(auth.role(), '') IN ('authenticated', 'anon')
    AND current_setting('relay.bypass_member_guard', true) IS DISTINCT FROM 'on' THEN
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

CREATE OR REPLACE FUNCTION private.guard_conversation_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF coalesce(auth.role(), '') IN ('authenticated', 'anon')
    AND current_setting('relay.bypass_conversation_guard', true) IS DISTINCT FROM 'on' THEN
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

CREATE OR REPLACE FUNCTION private.guard_message_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF coalesce(auth.role(), '') IN ('authenticated', 'anon') THEN
    IF NEW.id IS DISTINCT FROM OLD.id
      OR NEW.conversation_id IS DISTINCT FROM OLD.conversation_id
      OR NEW.sender_id IS DISTINCT FROM OLD.sender_id
      OR NEW.client_id IS DISTINCT FROM OLD.client_id
      OR NEW.kind IS DISTINCT FROM OLD.kind
      OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'Cannot modify immutable message fields';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
