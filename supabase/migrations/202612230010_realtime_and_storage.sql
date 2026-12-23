CREATE OR REPLACE FUNCTION private.handle_message_after_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_member_id uuid;
BEGIN
  PERFORM set_config('relay.bypass_conversation_guard', 'on', true);

  UPDATE public.conversations
  SET last_message_at = greatest(coalesce(last_message_at, NEW.created_at), NEW.created_at)
  WHERE id = NEW.conversation_id;

  PERFORM realtime.broadcast_changes(
    'conversation:' || NEW.conversation_id::text,
    TG_OP,
    TG_OP,
    TG_TABLE_NAME,
    TG_TABLE_SCHEMA,
    NEW,
    OLD
  );

  FOR v_member_id IN
    SELECT cm.user_id
    FROM public.conversation_members cm
    WHERE cm.conversation_id = NEW.conversation_id
      AND cm.left_at IS NULL
  LOOP
    PERFORM realtime.send(
      payload => jsonb_build_object(
        'conversation_id', NEW.conversation_id,
        'message_id', NEW.id,
        'sender_id', NEW.sender_id,
        'created_at', NEW.created_at
      ),
      event => 'inbox_message',
      topic => 'user:' || v_member_id::text,
      private => true
    );
  END LOOP;

  RETURN NULL;
END;
$$;

CREATE TRIGGER messages_after_insert_trg
  AFTER INSERT ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION private.handle_message_after_insert();

CREATE OR REPLACE FUNCTION private.handle_message_after_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  PERFORM realtime.broadcast_changes(
    'conversation:' || NEW.conversation_id::text,
    TG_OP,
    TG_OP,
    TG_TABLE_NAME,
    TG_TABLE_SCHEMA,
    NEW,
    OLD
  );
  RETURN NULL;
END;
$$;

CREATE TRIGGER messages_after_update_trg
  AFTER UPDATE ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION private.handle_message_after_update();

CREATE OR REPLACE FUNCTION private.handle_reaction_broadcast()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_msg_id bigint;
  v_conv_id uuid;
BEGIN
  v_msg_id := coalesce(NEW.message_id, OLD.message_id);
  SELECT m.conversation_id INTO v_conv_id
  FROM public.messages m
  WHERE m.id = v_msg_id;

  IF v_conv_id IS NOT NULL THEN
    PERFORM realtime.broadcast_changes(
      'conversation:' || v_conv_id::text,
      TG_OP,
      TG_OP,
      TG_TABLE_NAME,
      TG_TABLE_SCHEMA,
      NEW,
      OLD
    );
  END IF;
  RETURN NULL;
END;
$$;

CREATE TRIGGER message_reactions_broadcast_trg
  AFTER INSERT OR DELETE ON public.message_reactions
  FOR EACH ROW
  EXECUTE FUNCTION private.handle_reaction_broadcast();

CREATE POLICY relay_realtime_select ON realtime.messages
  FOR SELECT TO authenticated
  USING (
    realtime.messages.extension IN ('broadcast', 'presence')
    AND private.can_access_realtime_topic(realtime.topic(), (SELECT auth.uid()))
  );

CREATE POLICY relay_realtime_insert ON realtime.messages
  FOR INSERT TO authenticated
  WITH CHECK (
    realtime.messages.extension IN ('broadcast', 'presence')
    AND private.can_access_realtime_topic(realtime.topic(), (SELECT auth.uid()))
  );
