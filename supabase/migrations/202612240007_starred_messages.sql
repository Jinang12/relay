CREATE TABLE public.starred_messages (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  message_id bigint NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, message_id)
);

CREATE INDEX starred_messages_user_created_idx
  ON public.starred_messages (user_id, created_at DESC);

CREATE INDEX starred_messages_message_id_idx
  ON public.starred_messages (message_id);

ALTER TABLE public.starred_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY starred_messages_select_self ON public.starred_messages
  FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    AND private.can_access_message(message_id, (SELECT auth.uid()))
  );

CREATE POLICY starred_messages_insert_self ON public.starred_messages
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND private.can_access_message(message_id, (SELECT auth.uid()))
  );

CREATE POLICY starred_messages_delete_self ON public.starred_messages
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));
