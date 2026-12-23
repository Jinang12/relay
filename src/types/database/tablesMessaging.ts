import type { PublicEnums } from '@/types/database/shared';

export type MessagingTables = {
  conversation_keys: {
    Row: {
      conversation_id: string;
      created_at: string;
      iv: string;
      key_version: number;
      user_id: string;
      wrapped_by: string | null;
      wrapped_key: string;
    };
    ComputedFields: never;
    Insert: {
      conversation_id: string;
      created_at?: string;
      iv: string;
      key_version: number;
      user_id: string;
      wrapped_by?: string | null;
      wrapped_key: string;
    };
    Update: {
      conversation_id?: string;
      created_at?: string;
      iv?: string;
      key_version?: number;
      user_id?: string;
      wrapped_by?: string | null;
      wrapped_key?: string;
    };
    Relationships: [
      {
        foreignKeyName: 'conversation_keys_conversation_id_fkey';
        columns: ['conversation_id'];
        isOneToOne: false;
        referencedRelation: 'conversations';
        referencedColumns: ['id'];
      },
      {
        foreignKeyName: 'conversation_keys_user_id_fkey';
        columns: ['user_id'];
        isOneToOne: false;
        referencedRelation: 'profiles';
        referencedColumns: ['id'];
      },
      {
        foreignKeyName: 'conversation_keys_wrapped_by_fkey';
        columns: ['wrapped_by'];
        isOneToOne: false;
        referencedRelation: 'profiles';
        referencedColumns: ['id'];
      },
    ];
  };
  message_reactions: {
    Row: {
      created_at: string;
      emoji: string;
      message_id: number;
      user_id: string;
    };
    ComputedFields: never;
    Insert: {
      created_at?: string;
      emoji: string;
      message_id: number;
      user_id: string;
    };
    Update: {
      created_at?: string;
      emoji?: string;
      message_id?: number;
      user_id?: string;
    };
    Relationships: [
      {
        foreignKeyName: 'message_reactions_message_id_fkey';
        columns: ['message_id'];
        isOneToOne: false;
        referencedRelation: 'messages';
        referencedColumns: ['id'];
      },
      {
        foreignKeyName: 'message_reactions_user_id_fkey';
        columns: ['user_id'];
        isOneToOne: false;
        referencedRelation: 'profiles';
        referencedColumns: ['id'];
      },
    ];
  };
  messages: {
    Row: {
      ciphertext: string;
      client_id: string;
      conversation_id: string;
      created_at: string;
      deleted_at: string | null;
      edited_at: string | null;
      id: number;
      iv: string;
      key_version: number;
      kind: PublicEnums['message_kind'];
      reply_to_id: number | null;
      sender_id: string;
    };
    ComputedFields: never;
    Insert: {
      ciphertext: string;
      client_id: string;
      conversation_id: string;
      created_at?: string;
      deleted_at?: string | null;
      edited_at?: string | null;
      id?: never;
      iv: string;
      key_version: number;
      kind: PublicEnums['message_kind'];
      reply_to_id?: number | null;
      sender_id: string;
    };
    Update: {
      ciphertext?: string;
      client_id?: string;
      conversation_id?: string;
      created_at?: string;
      deleted_at?: string | null;
      edited_at?: string | null;
      id?: never;
      iv?: string;
      key_version?: number;
      kind?: PublicEnums['message_kind'];
      reply_to_id?: number | null;
      sender_id?: string;
    };
    Relationships: [
      {
        foreignKeyName: 'messages_conversation_id_fkey';
        columns: ['conversation_id'];
        isOneToOne: false;
        referencedRelation: 'conversations';
        referencedColumns: ['id'];
      },
      {
        foreignKeyName: 'messages_reply_to_id_fkey';
        columns: ['reply_to_id'];
        isOneToOne: false;
        referencedRelation: 'messages';
        referencedColumns: ['id'];
      },
      {
        foreignKeyName: 'messages_sender_id_fkey';
        columns: ['sender_id'];
        isOneToOne: false;
        referencedRelation: 'profiles';
        referencedColumns: ['id'];
      },
    ];
  };
};
