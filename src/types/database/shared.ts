export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type PublicEnums = {
  conversation_role: 'owner' | 'admin' | 'member';
  conversation_type: 'direct' | 'group';
  message_kind: 'text' | 'image' | 'file' | 'voice' | 'system';
};

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      conversation_role: ['owner', 'admin', 'member'],
      conversation_type: ['direct', 'group'],
      message_kind: ['text', 'image', 'file', 'voice', 'system'],
    },
  },
} as const;
