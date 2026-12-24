export type SafetyExtraTables = {
  starred_messages: {
    Row: {
      created_at: string;
      message_id: number;
      user_id: string;
    };
    ComputedFields: never;
    Insert: {
      created_at?: string;
      message_id: number;
      user_id: string;
    };
    Update: {
      created_at?: string;
      message_id?: number;
      user_id?: string;
    };
    Relationships: [
      {
        foreignKeyName: 'starred_messages_message_id_fkey';
        columns: ['message_id'];
        isOneToOne: false;
        referencedRelation: 'messages';
        referencedColumns: ['id'];
      },
      {
        foreignKeyName: 'starred_messages_user_id_fkey';
        columns: ['user_id'];
        isOneToOne: false;
        referencedRelation: 'profiles';
        referencedColumns: ['id'];
      },
    ];
  };
};
