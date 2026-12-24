import type { Json, PublicEnums } from '@/types/database/shared';
import type { CoreTables } from '@/types/database/tablesCore';
import type { MessagingTables } from '@/types/database/tablesMessaging';
import type { SafetyTables } from '@/types/database/tablesSafety';
import type { SafetyExtraTables } from '@/types/database/tablesSafetyExtras';
import type { PublicFunctions, PublicViews } from '@/types/database/viewsAndFunctions';

export type { Json } from '@/types/database/shared';
export { Constants } from '@/types/database/shared';

type NeverRecord = {
  [_ in never]: never;
};

type PublicTables = {
  [K in keyof (CoreTables & MessagingTables & SafetyTables & SafetyExtraTables)]: (CoreTables &
    MessagingTables &
    SafetyTables &
    SafetyExtraTables)[K];
};

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '17.2';
  };
  graphql_public: {
    Tables: NeverRecord;
    Views: NeverRecord;
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: NeverRecord;
    CompositeTypes: NeverRecord;
  };
  public: {
    Tables: PublicTables;
    Views: PublicViews;
    Functions: PublicFunctions;
    Enums: PublicEnums;
    CompositeTypes: NeverRecord;
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;
type DefaultSchema = DatabaseWithoutInternals['public'];

export type Tables<T extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])> =
  (DefaultSchema['Tables'] & DefaultSchema['Views'])[T] extends { Row: infer R } ? R : never;

export type TablesInsert<T extends keyof DefaultSchema['Tables']> =
  DefaultSchema['Tables'][T] extends { Insert: infer I } ? I : never;

export type TablesUpdate<T extends keyof DefaultSchema['Tables']> =
  DefaultSchema['Tables'][T] extends { Update: infer U } ? U : never;

export type Enums<T extends keyof DefaultSchema['Enums']> = DefaultSchema['Enums'][T];
