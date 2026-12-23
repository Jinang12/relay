CREATE TABLE public.message_reactions (
  message_id bigint NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  emoji text NOT NULL CHECK (char_length(emoji) BETWEEN 1 AND 16),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (message_id, user_id, emoji)
);

CREATE INDEX message_reactions_user_idx
  ON public.message_reactions (user_id);

CREATE TABLE public.attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id bigint NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  storage_path text NOT NULL UNIQUE CHECK (char_length(storage_path) BETWEEN 1 AND 512),
  size_bytes bigint NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 26214400),
  iv text NOT NULL CHECK (char_length(iv) BETWEEN 1 AND 128),
  mime_type text NOT NULL CHECK (
    mime_type IN (
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
      'audio/webm',
      'audio/ogg',
      'audio/mp4',
      'application/pdf',
      'application/octet-stream'
    )
  ),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX attachments_message_id_idx
  ON public.attachments (message_id);

CREATE TABLE public.blocks (
  blocker_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  blocked_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id),
  CONSTRAINT blocks_no_self_chk CHECK (blocker_id <> blocked_id)
);

CREATE INDEX blocks_blocked_id_idx
  ON public.blocks (blocked_id);

CREATE TABLE public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reported_user_id uuid NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  conversation_id uuid NULL REFERENCES public.conversations(id) ON DELETE SET NULL,
  message_id bigint NULL REFERENCES public.messages(id) ON DELETE SET NULL,
  reason text NOT NULL CHECK (reason IN ('spam', 'harassment', 'csam', 'malware', 'other')),
  details text NOT NULL DEFAULT '' CHECK (char_length(details) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT reports_target_chk CHECK (
    reported_user_id IS NOT NULL OR conversation_id IS NOT NULL OR message_id IS NOT NULL
  )
);

CREATE INDEX reports_reporter_idx
  ON public.reports (reporter_id);

CREATE INDEX reports_reported_user_idx
  ON public.reports (reported_user_id)
  WHERE reported_user_id IS NOT NULL;

CREATE INDEX reports_conversation_idx
  ON public.reports (conversation_id)
  WHERE conversation_id IS NOT NULL;

CREATE INDEX reports_message_idx
  ON public.reports (message_id)
  WHERE message_id IS NOT NULL;

CREATE TABLE public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  endpoint text NOT NULL UNIQUE CHECK (
    endpoint ~ '^https://' AND char_length(endpoint) <= 2048
  ),
  p256dh text NOT NULL CHECK (char_length(p256dh) BETWEEN 1 AND 512),
  auth text NOT NULL CHECK (char_length(auth) BETWEEN 1 AND 256),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX push_subscriptions_user_idx
  ON public.push_subscriptions (user_id);
