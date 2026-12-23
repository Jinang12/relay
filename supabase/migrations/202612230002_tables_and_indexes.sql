CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username extensions.citext NOT NULL UNIQUE,
  display_name text NOT NULL,
  avatar_path text NULL,
  bio text NOT NULL DEFAULT '',
  last_seen_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profiles_username_format_chk CHECK (
    char_length(username::text) BETWEEN 3 AND 32
    AND username::text ~ '^[a-zA-Z0-9_.-]+$'
  ),
  CONSTRAINT profiles_display_name_chk CHECK (
    char_length(btrim(display_name)) BETWEEN 1 AND 80
  ),
  CONSTRAINT profiles_avatar_path_chk CHECK (
    avatar_path IS NULL OR char_length(avatar_path) BETWEEN 1 AND 512
  ),
  CONSTRAINT profiles_bio_chk CHECK (char_length(bio) <= 280)
);

CREATE INDEX profiles_username_lower_prefix_idx
  ON public.profiles (lower(username::text) text_pattern_ops);

CREATE TABLE public.user_keys (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  public_key jsonb NOT NULL,
  encrypted_private_key text NOT NULL,
  salt text NOT NULL,
  iv text NOT NULL,
  kdf_iterations integer NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT user_keys_public_key_chk CHECK (
    jsonb_typeof(public_key) = 'object' AND public_key ? 'kty'
  ),
  CONSTRAINT user_keys_encrypted_private_key_chk CHECK (
    char_length(encrypted_private_key) BETWEEN 1 AND 16384
  ),
  CONSTRAINT user_keys_salt_chk CHECK (char_length(salt) BETWEEN 1 AND 256),
  CONSTRAINT user_keys_iv_chk CHECK (char_length(iv) BETWEEN 1 AND 128),
  CONSTRAINT user_keys_kdf_iterations_chk CHECK (
    kdf_iterations BETWEEN 100000 AND 10000000
  )
);

CREATE VIEW public.user_public_keys AS
SELECT user_id, public_key, updated_at
FROM public.user_keys;

REVOKE ALL ON public.user_public_keys FROM PUBLIC, anon;
GRANT SELECT ON public.user_public_keys TO authenticated;

CREATE TABLE public.conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type public.conversation_type NOT NULL,
  title text NULL,
  avatar_path text NULL,
  dm_key text NULL UNIQUE,
  created_by uuid NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  last_message_at timestamptz NULL,
  current_key_version integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT conversations_type_fields_chk CHECK (
    (type = 'direct' AND dm_key IS NOT NULL AND title IS NULL)
    OR (
      type = 'group'
      AND dm_key IS NULL
      AND title IS NOT NULL
      AND char_length(btrim(title)) BETWEEN 1 AND 100
    )
  ),
  CONSTRAINT conversations_avatar_path_chk CHECK (
    avatar_path IS NULL OR char_length(avatar_path) BETWEEN 1 AND 512
  ),
  CONSTRAINT conversations_key_version_chk CHECK (current_key_version >= 1)
);

CREATE INDEX conversations_last_message_at_idx
  ON public.conversations (last_message_at DESC NULLS LAST);

CREATE INDEX conversations_created_by_idx
  ON public.conversations (created_by)
  WHERE created_by IS NOT NULL;

CREATE TABLE public.conversation_members (
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role public.conversation_role NOT NULL DEFAULT 'member',
  joined_at timestamptz NOT NULL DEFAULT now(),
  left_at timestamptz NULL,
  last_delivered_message_id bigint NULL,
  last_read_message_id bigint NULL,
  muted_until timestamptz NULL,
  pinned_at timestamptz NULL,
  archived_at timestamptz NULL,
  PRIMARY KEY (conversation_id, user_id),
  CONSTRAINT conversation_members_left_after_join_chk CHECK (
    left_at IS NULL OR left_at >= joined_at
  )
);

CREATE INDEX conversation_members_user_active_idx
  ON public.conversation_members (user_id, conversation_id)
  WHERE left_at IS NULL;

CREATE TABLE public.conversation_keys (
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  key_version integer NOT NULL CHECK (key_version >= 1),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  wrapped_by uuid NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  wrapped_key text NOT NULL CHECK (char_length(wrapped_key) BETWEEN 1 AND 8192),
  iv text NOT NULL CHECK (char_length(iv) BETWEEN 1 AND 128),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (conversation_id, key_version, user_id)
);

CREATE INDEX conversation_keys_user_idx
  ON public.conversation_keys (user_id, conversation_id, key_version DESC);

CREATE INDEX conversation_keys_wrapped_by_idx
  ON public.conversation_keys (wrapped_by)
  WHERE wrapped_by IS NOT NULL;

CREATE TABLE public.messages (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  client_id uuid NOT NULL,
  kind public.message_kind NOT NULL,
  ciphertext text NOT NULL CHECK (char_length(ciphertext) BETWEEN 1 AND 65536),
  iv text NOT NULL CHECK (char_length(iv) BETWEEN 1 AND 128),
  key_version integer NOT NULL CHECK (key_version >= 1),
  reply_to_id bigint NULL REFERENCES public.messages(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  edited_at timestamptz NULL,
  deleted_at timestamptz NULL,
  UNIQUE (sender_id, client_id),
  CONSTRAINT messages_edited_after_created_chk CHECK (
    edited_at IS NULL OR edited_at >= created_at
  ),
  CONSTRAINT messages_deleted_after_created_chk CHECK (
    deleted_at IS NULL OR deleted_at >= created_at
  )
);

ALTER TABLE public.conversation_members
  ADD CONSTRAINT conversation_members_last_delivered_fk
  FOREIGN KEY (last_delivered_message_id) REFERENCES public.messages(id) ON DELETE SET NULL;

ALTER TABLE public.conversation_members
  ADD CONSTRAINT conversation_members_last_read_fk
  FOREIGN KEY (last_read_message_id) REFERENCES public.messages(id) ON DELETE SET NULL;

CREATE INDEX conversation_members_last_delivered_idx
  ON public.conversation_members (last_delivered_message_id)
  WHERE last_delivered_message_id IS NOT NULL;

CREATE INDEX conversation_members_last_read_idx
  ON public.conversation_members (last_read_message_id)
  WHERE last_read_message_id IS NOT NULL;

CREATE INDEX messages_conversation_id_desc_idx
  ON public.messages (conversation_id, id DESC);

CREATE INDEX messages_sender_created_idx
  ON public.messages (sender_id, created_at DESC);

CREATE INDEX messages_reply_to_idx
  ON public.messages (reply_to_id)
  WHERE reply_to_id IS NOT NULL;
