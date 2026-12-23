ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY profiles_select_auth ON public.profiles
  FOR SELECT TO authenticated USING (true);
CREATE POLICY profiles_insert_self ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (id = (SELECT auth.uid()));
CREATE POLICY profiles_update_self ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));

CREATE POLICY user_keys_select_self ON public.user_keys
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY user_keys_insert_self ON public.user_keys
  FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY user_keys_update_self ON public.user_keys
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY user_keys_delete_self ON public.user_keys
  FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));

CREATE POLICY conversations_select_member ON public.conversations
  FOR SELECT TO authenticated
  USING (private.is_active_member(id, (SELECT auth.uid())));
CREATE POLICY conversations_update_admin ON public.conversations
  FOR UPDATE TO authenticated
  USING (type = 'group' AND private.is_active_admin_or_owner(id, (SELECT auth.uid())))
  WITH CHECK (type = 'group' AND private.is_active_admin_or_owner(id, (SELECT auth.uid())));

CREATE POLICY conversation_members_select_active ON public.conversation_members
  FOR SELECT TO authenticated
  USING (private.is_active_member(conversation_id, (SELECT auth.uid())));
CREATE POLICY conversation_members_update_self ON public.conversation_members
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()) AND left_at IS NULL)
  WITH CHECK (user_id = (SELECT auth.uid()) AND left_at IS NULL);

REVOKE UPDATE ON public.conversation_members FROM authenticated;
GRANT UPDATE (
  last_delivered_message_id,
  last_read_message_id,
  muted_until,
  pinned_at,
  archived_at
) ON public.conversation_members TO authenticated;

CREATE POLICY conversation_keys_select_active ON public.conversation_keys
  FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    AND private.is_active_member(conversation_id, (SELECT auth.uid()))
  );

CREATE POLICY messages_select_active ON public.messages
  FOR SELECT TO authenticated
  USING (private.is_active_member(conversation_id, (SELECT auth.uid())));
CREATE POLICY messages_insert_active ON public.messages
  FOR INSERT TO authenticated
  WITH CHECK (
    sender_id = (SELECT auth.uid())
    AND private.is_active_member(conversation_id, (SELECT auth.uid()))
    AND NOT private.is_dm_blocked(conversation_id, (SELECT auth.uid()))
  );
CREATE POLICY messages_update_sender ON public.messages
  FOR UPDATE TO authenticated
  USING (
    sender_id = (SELECT auth.uid())
    AND private.is_active_member(conversation_id, (SELECT auth.uid()))
  )
  WITH CHECK (
    sender_id = (SELECT auth.uid())
    AND private.is_active_member(conversation_id, (SELECT auth.uid()))
  );

CREATE POLICY message_reactions_select_active ON public.message_reactions
  FOR SELECT TO authenticated
  USING (private.can_access_message(message_id, (SELECT auth.uid())));
CREATE POLICY message_reactions_insert_active ON public.message_reactions
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND private.can_access_message(message_id, (SELECT auth.uid()))
  );
CREATE POLICY message_reactions_delete_active ON public.message_reactions
  FOR DELETE TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    AND private.can_access_message(message_id, (SELECT auth.uid()))
  );

CREATE POLICY attachments_select_active ON public.attachments
  FOR SELECT TO authenticated
  USING (private.can_access_message(message_id, (SELECT auth.uid())));
CREATE POLICY attachments_insert_sender ON public.attachments
  FOR INSERT TO authenticated
  WITH CHECK (private.is_message_sender_and_active(message_id, (SELECT auth.uid())));
CREATE POLICY attachments_delete_sender ON public.attachments
  FOR DELETE TO authenticated
  USING (private.is_message_sender_and_active(message_id, (SELECT auth.uid())));

CREATE POLICY blocks_select_self ON public.blocks
  FOR SELECT TO authenticated USING (blocker_id = (SELECT auth.uid()));
CREATE POLICY blocks_insert_self ON public.blocks
  FOR INSERT TO authenticated WITH CHECK (blocker_id = (SELECT auth.uid()));
CREATE POLICY blocks_delete_self ON public.blocks
  FOR DELETE TO authenticated USING (blocker_id = (SELECT auth.uid()));

CREATE POLICY reports_select_self ON public.reports
  FOR SELECT TO authenticated USING (reporter_id = (SELECT auth.uid()));
CREATE POLICY reports_insert_self ON public.reports
  FOR INSERT TO authenticated
  WITH CHECK (
    reporter_id = (SELECT auth.uid())
    AND (
      conversation_id IS NULL
      OR private.is_active_member(conversation_id, (SELECT auth.uid()))
    )
    AND (
      message_id IS NULL
      OR private.can_access_message(message_id, (SELECT auth.uid()))
    )
  );

CREATE POLICY push_subscriptions_select_self ON public.push_subscriptions
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY push_subscriptions_insert_self ON public.push_subscriptions
  FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY push_subscriptions_update_self ON public.push_subscriptions
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY push_subscriptions_delete_self ON public.push_subscriptions
  FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));
