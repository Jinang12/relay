CREATE SCHEMA IF NOT EXISTS private;

REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;

CREATE EXTENSION IF NOT EXISTS citext WITH SCHEMA extensions;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE t.typname = 'conversation_type' AND n.nspname = 'public') THEN
    CREATE TYPE public.conversation_type AS ENUM ('direct', 'group');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE t.typname = 'conversation_role' AND n.nspname = 'public') THEN
    CREATE TYPE public.conversation_role AS ENUM ('owner', 'admin', 'member');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE t.typname = 'message_kind' AND n.nspname = 'public') THEN
    CREATE TYPE public.message_kind AS ENUM ('text', 'image', 'file', 'voice', 'system');
  END IF;
END
$$;
