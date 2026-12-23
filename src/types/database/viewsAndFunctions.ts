import type { Json, PublicEnums } from '@/types/database/shared';

export type PublicViews = {
  user_public_keys: {
    Row: {
      public_key: Json | null;
      updated_at: string | null;
      user_id: string | null;
    };
    ComputedFields: never;
    Insert: {
      public_key?: Json | null;
      updated_at?: string | null;
      user_id?: string | null;
    };
    Update: {
      public_key?: Json | null;
      updated_at?: string | null;
      user_id?: string | null;
    };
    Relationships: [
      {
        foreignKeyName: 'user_keys_user_id_fkey';
        columns: ['user_id'];
        isOneToOne: true;
        referencedRelation: 'profiles';
        referencedColumns: ['id'];
      },
    ];
  };
};

export type PublicFunctions = {
  add_member: {
    Args: {
      p_conversation_id: string;
      p_user_id: string;
      p_wrapped_keys?: Json;
    };
    Returns: number;
  };
  create_group: {
    Args: {
      p_avatar_path?: string;
      p_member_ids: string[];
      p_title: string;
      p_wrapped_keys?: Json;
    };
    Returns: string;
  };
  get_or_create_direct: {
    Args: {
      p_my_iv?: string;
      p_my_wrapped_key?: string;
      p_other_iv?: string;
      p_other_user_id: string;
      p_other_wrapped_key?: string;
    };
    Returns: string;
  };
  list_conversations: {
    Args: Record<PropertyKey, never>;
    Returns: {
      archived_at: string;
      avatar_path: string;
      conversation_id: string;
      current_key_version: number;
      last_delivered_message_id: number;
      last_message_at: string;
      last_message_ciphertext: string;
      last_message_created_at: string;
      last_message_id: number;
      last_message_iv: string;
      last_message_key_version: number;
      last_message_kind: PublicEnums['message_kind'];
      last_message_sender_id: string;
      last_read_message_id: number;
      muted_until: string;
      my_role: PublicEnums['conversation_role'];
      other_avatar_path: string;
      other_display_name: string;
      other_user_id: string;
      other_username: string;
      pinned_at: string;
      title: string;
      type: PublicEnums['conversation_type'];
      unread_count: number;
    }[];
  };
  mark_read: {
    Args: { p_conversation_id: string; p_message_id: number };
    Returns: undefined;
  };
  remove_member: {
    Args: {
      p_conversation_id: string;
      p_user_id: string;
      p_wrapped_keys?: Json;
    };
    Returns: number;
  };
  rotate_conversation_key: {
    Args: { p_conversation_id: string; p_wrapped_keys: Json };
    Returns: number;
  };
  search_profiles: {
    Args: { p_limit?: number; p_query: string };
    Returns: {
      avatar_path: string;
      display_name: string;
      id: string;
      username: string;
    }[];
  };
};
