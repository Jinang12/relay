import type { Json, PublicEnums } from '@/types/database/shared';

export type CoreTables = {
  conversation_members: {
    Row: {
      archived_at: string | null;
      chat_theme: string;
      conversation_id: string;
      joined_at: string;
      last_delivered_message_id: number | null;
      last_read_message_id: number | null;
      left_at: string | null;
      muted_until: string | null;
      pinned_at: string | null;
      role: PublicEnums['conversation_role'];
      user_id: string;
    };
    ComputedFields: never;
    Insert: {
      archived_at?: string | null;
      chat_theme?: string;
      conversation_id: string;
      joined_at?: string;
      last_delivered_message_id?: number | null;
      last_read_message_id?: number | null;
      left_at?: string | null;
      muted_until?: string | null;
      pinned_at?: string | null;
      role?: PublicEnums['conversation_role'];
      user_id: string;
    };
    Update: {
      archived_at?: string | null;
      chat_theme?: string;
      conversation_id?: string;
      joined_at?: string;
      last_delivered_message_id?: number | null;
      last_read_message_id?: number | null;
      left_at?: string | null;
      muted_until?: string | null;
      pinned_at?: string | null;
      role?: PublicEnums['conversation_role'];
      user_id?: string;
    };
    Relationships: [
      {
        foreignKeyName: 'conversation_members_conversation_id_fkey';
        columns: ['conversation_id'];
        isOneToOne: false;
        referencedRelation: 'conversations';
        referencedColumns: ['id'];
      },
      {
        foreignKeyName: 'conversation_members_last_delivered_fk';
        columns: ['last_delivered_message_id'];
        isOneToOne: false;
        referencedRelation: 'messages';
        referencedColumns: ['id'];
      },
      {
        foreignKeyName: 'conversation_members_last_read_fk';
        columns: ['last_read_message_id'];
        isOneToOne: false;
        referencedRelation: 'messages';
        referencedColumns: ['id'];
      },
      {
        foreignKeyName: 'conversation_members_user_id_fkey';
        columns: ['user_id'];
        isOneToOne: false;
        referencedRelation: 'profiles';
        referencedColumns: ['id'];
      },
    ];
  };
  conversations: {
    Row: {
      avatar_path: string | null;
      created_at: string;
      created_by: string | null;
      current_key_version: number;
      dm_key: string | null;
      id: string;
      last_message_at: string | null;
      title: string | null;
      type: PublicEnums['conversation_type'];
    };
    ComputedFields: never;
    Insert: {
      avatar_path?: string | null;
      created_at?: string;
      created_by?: string | null;
      current_key_version?: number;
      dm_key?: string | null;
      id?: string;
      last_message_at?: string | null;
      title?: string | null;
      type: PublicEnums['conversation_type'];
    };
    Update: {
      avatar_path?: string | null;
      created_at?: string;
      created_by?: string | null;
      current_key_version?: number;
      dm_key?: string | null;
      id?: string;
      last_message_at?: string | null;
      title?: string | null;
      type?: PublicEnums['conversation_type'];
    };
    Relationships: [
      {
        foreignKeyName: 'conversations_created_by_fkey';
        columns: ['created_by'];
        isOneToOne: false;
        referencedRelation: 'profiles';
        referencedColumns: ['id'];
      },
    ];
  };
  profiles: {
    Row: {
      avatar_path: string | null;
      bio: string;
      created_at: string;
      display_name: string;
      id: string;
      last_seen_at: string | null;
      username: string;
    };
    ComputedFields: never;
    Insert: {
      avatar_path?: string | null;
      bio?: string;
      created_at?: string;
      display_name: string;
      id: string;
      last_seen_at?: string | null;
      username: string;
    };
    Update: {
      avatar_path?: string | null;
      bio?: string;
      created_at?: string;
      display_name?: string;
      id?: string;
      last_seen_at?: string | null;
      username?: string;
    };
    Relationships: [];
  };
  user_keys: {
    Row: {
      encrypted_private_key: string;
      iv: string;
      kdf_iterations: number;
      public_key: NonNullable<Json>;
      salt: string;
      updated_at: string;
      user_id: string;
    };
    ComputedFields: never;
    Insert: {
      encrypted_private_key: string;
      iv: string;
      kdf_iterations: number;
      public_key: NonNullable<Json>;
      salt: string;
      updated_at?: string;
      user_id: string;
    };
    Update: {
      encrypted_private_key?: string;
      iv?: string;
      kdf_iterations?: number;
      public_key?: NonNullable<Json>;
      salt?: string;
      updated_at?: string;
      user_id?: string;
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
