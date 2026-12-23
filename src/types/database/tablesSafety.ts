export type SafetyTables = {
  attachments: {
    Row: {
      created_at: string;
      id: string;
      iv: string;
      message_id: number;
      mime_type: string;
      size_bytes: number;
      storage_path: string;
    };
    ComputedFields: never;
    Insert: {
      created_at?: string;
      id?: string;
      iv: string;
      message_id: number;
      mime_type: string;
      size_bytes: number;
      storage_path: string;
    };
    Update: {
      created_at?: string;
      id?: string;
      iv?: string;
      message_id?: number;
      mime_type?: string;
      size_bytes?: number;
      storage_path?: string;
    };
    Relationships: [
      {
        foreignKeyName: 'attachments_message_id_fkey';
        columns: ['message_id'];
        isOneToOne: false;
        referencedRelation: 'messages';
        referencedColumns: ['id'];
      },
    ];
  };
  blocks: {
    Row: {
      blocked_id: string;
      blocker_id: string;
      created_at: string;
    };
    ComputedFields: never;
    Insert: {
      blocked_id: string;
      blocker_id: string;
      created_at?: string;
    };
    Update: {
      blocked_id?: string;
      blocker_id?: string;
      created_at?: string;
    };
    Relationships: [
      {
        foreignKeyName: 'blocks_blocked_id_fkey';
        columns: ['blocked_id'];
        isOneToOne: false;
        referencedRelation: 'profiles';
        referencedColumns: ['id'];
      },
      {
        foreignKeyName: 'blocks_blocker_id_fkey';
        columns: ['blocker_id'];
        isOneToOne: false;
        referencedRelation: 'profiles';
        referencedColumns: ['id'];
      },
    ];
  };
  push_subscriptions: {
    Row: {
      auth: string;
      created_at: string;
      endpoint: string;
      id: string;
      p256dh: string;
      updated_at: string;
      user_id: string;
    };
    ComputedFields: never;
    Insert: {
      auth: string;
      created_at?: string;
      endpoint: string;
      id?: string;
      p256dh: string;
      updated_at?: string;
      user_id: string;
    };
    Update: {
      auth?: string;
      created_at?: string;
      endpoint?: string;
      id?: string;
      p256dh?: string;
      updated_at?: string;
      user_id?: string;
    };
    Relationships: [
      {
        foreignKeyName: 'push_subscriptions_user_id_fkey';
        columns: ['user_id'];
        isOneToOne: false;
        referencedRelation: 'profiles';
        referencedColumns: ['id'];
      },
    ];
  };
  reports: {
    Row: {
      conversation_id: string | null;
      created_at: string;
      details: string;
      id: string;
      message_id: number | null;
      reason: string;
      reported_user_id: string | null;
      reporter_id: string;
    };
    ComputedFields: never;
    Insert: {
      conversation_id?: string | null;
      created_at?: string;
      details?: string;
      id?: string;
      message_id?: number | null;
      reason: string;
      reported_user_id?: string | null;
      reporter_id: string;
    };
    Update: {
      conversation_id?: string | null;
      created_at?: string;
      details?: string;
      id?: string;
      message_id?: number | null;
      reason?: string;
      reported_user_id?: string | null;
      reporter_id?: string;
    };
    Relationships: [
      {
        foreignKeyName: 'reports_conversation_id_fkey';
        columns: ['conversation_id'];
        isOneToOne: false;
        referencedRelation: 'conversations';
        referencedColumns: ['id'];
      },
      {
        foreignKeyName: 'reports_message_id_fkey';
        columns: ['message_id'];
        isOneToOne: false;
        referencedRelation: 'messages';
        referencedColumns: ['id'];
      },
      {
        foreignKeyName: 'reports_reported_user_id_fkey';
        columns: ['reported_user_id'];
        isOneToOne: false;
        referencedRelation: 'profiles';
        referencedColumns: ['id'];
      },
      {
        foreignKeyName: 'reports_reporter_id_fkey';
        columns: ['reporter_id'];
        isOneToOne: false;
        referencedRelation: 'profiles';
        referencedColumns: ['id'];
      },
    ];
  };
};
