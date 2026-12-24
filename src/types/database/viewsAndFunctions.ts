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
  delete_message_for_everyone: {
    Args: { p_message_id: number };
    Returns: string[];
  };
  get_conversation_members: {
    Args: { p_conversation_id: string };
    Returns: {
      avatar_path: string | null;
      display_name: string;
      has_public_key: boolean;
      joined_at: string;
      last_delivered_message_id: number | null;
      last_read_message_id: number | null;
      last_seen_at: string | null;
      role: PublicEnums['conversation_role'];
      user_id: string;
      username: string;
    }[];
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
  group_needs_key_rotation: {
    Args: { p_conversation_id: string };
    Returns: boolean;
  };
  list_conversations: {
    Args: Record<PropertyKey, never>;
    Returns: {
      archived_at: string | null;
      avatar_path: string | null;
      chat_theme: string;
      conversation_id: string;
      current_key_version: number;
      last_delivered_message_id: number | null;
      last_message_at: string | null;
      last_message_ciphertext: string | null;
      last_message_client_id: string | null;
      last_message_created_at: string | null;
      last_message_id: number | null;
      last_message_iv: string | null;
      last_message_key_version: number | null;
      last_message_kind: PublicEnums['message_kind'] | null;
      last_message_sender_id: string | null;
      last_read_message_id: number | null;
      muted_until: string | null;
      my_role: PublicEnums['conversation_role'];
      other_avatar_path: string | null;
      other_display_name: string | null;
      other_last_read_message_id: number | null;
      other_last_seen_at: string | null;
      other_user_id: string | null;
      other_username: string | null;
      pinned_at: string | null;
      title: string | null;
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
      p_system_ciphertext?: string;
      p_system_client_id?: string;
      p_system_iv?: string;
      p_user_id: string;
      p_wrapped_keys?: Json;
    };
    Returns: number;
  };
  rotate_conversation_key: {
    Args: {
      p_conversation_id: string;
      p_expected_key_version?: number;
      p_wrapped_keys: Json;
    };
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
  transfer_group_ownership: {
    Args: { p_conversation_id: string; p_new_owner_id: string };
    Returns: undefined;
  };
  update_group_member_role: {
    Args: {
      p_conversation_id: string;
      p_role: PublicEnums['conversation_role'];
      p_user_id: string;
    };
    Returns: undefined;
  };
};
