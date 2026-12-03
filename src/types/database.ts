export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: { Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json }; Returns: Json };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      affirmations: {
        Row: {
          author_id: string | null;
          body: string;
          category: string;
          created_at: string;
          id: string;
          published_at: string | null;
          review_note: string | null;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string | null;
          body: string;
          category?: string;
          created_at?: string;
          id?: string;
          published_at?: string | null;
          review_note?: string | null;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
        };
        Update: {
          author_id?: string | null;
          body?: string;
          category?: string;
          created_at?: string;
          id?: string;
          published_at?: string | null;
          review_note?: string | null;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
        };
        Relationships: [];
      };
      ai_permissions: {
        Row: {
          allow_activity: boolean;
          allow_goals: boolean;
          allow_journal: boolean;
          allow_mood: boolean;
          allow_preferences: boolean;
          allow_sleep: boolean;
          created_at: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          allow_activity?: boolean;
          allow_goals?: boolean;
          allow_journal?: boolean;
          allow_mood?: boolean;
          allow_preferences?: boolean;
          allow_sleep?: boolean;
          created_at?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          allow_activity?: boolean;
          allow_goals?: boolean;
          allow_journal?: boolean;
          allow_mood?: boolean;
          allow_preferences?: boolean;
          allow_sleep?: boolean;
          created_at?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      audit_log: {
        Row: {
          action: string;
          actor_id: string | null;
          created_at: string;
          entity: string | null;
          entity_id: string | null;
          id: string;
          metadata: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          created_at?: string;
          entity?: string | null;
          entity_id?: string | null;
          id?: string;
          metadata?: NonNullable<Json>;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          created_at?: string;
          entity?: string | null;
          entity_id?: string | null;
          id?: string;
          metadata?: NonNullable<Json>;
        };
        Relationships: [];
      };
      daily_checkins: {
        Row: {
          checkin_date: string;
          created_at: string;
          energy: number;
          id: string;
          mood: number;
          note: string | null;
          sleep_quality: number | null;
          stress: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          checkin_date: string;
          created_at?: string;
          energy: number;
          id?: string;
          mood: number;
          note?: string | null;
          sleep_quality?: number | null;
          stress: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          checkin_date?: string;
          created_at?: string;
          energy?: number;
          id?: string;
          mood?: number;
          note?: string | null;
          sleep_quality?: number | null;
          stress?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          created_at: string;
          display_name: string | null;
          id: string;
          onboarding_completed_at: string | null;
          timezone: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          display_name?: string | null;
          id: string;
          onboarding_completed_at?: string | null;
          timezone?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          display_name?: string | null;
          id?: string;
          onboarding_completed_at?: string | null;
          timezone?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_preferences: {
        Row: {
          activity_level: string | null;
          allergies: string[];
          content_formats: string[];
          created_at: string;
          daily_minutes: number | null;
          dashboard_hidden_sections: string[];
          dietary_preferences: string[];
          interests: string[];
          meditation_experience: string | null;
          preferred_activities: string[];
          preferred_time: string | null;
          updated_at: string;
          user_id: string;
          yoga_experience: string | null;
        };
        ComputedFields: never;
        Insert: {
          activity_level?: string | null;
          allergies?: string[];
          content_formats?: string[];
          created_at?: string;
          daily_minutes?: number | null;
          dashboard_hidden_sections?: string[];
          dietary_preferences?: string[];
          interests?: string[];
          meditation_experience?: string | null;
          preferred_activities?: string[];
          preferred_time?: string | null;
          updated_at?: string;
          user_id: string;
          yoga_experience?: string | null;
        };
        Update: {
          activity_level?: string | null;
          allergies?: string[];
          content_formats?: string[];
          created_at?: string;
          daily_minutes?: number | null;
          dashboard_hidden_sections?: string[];
          dietary_preferences?: string[];
          interests?: string[];
          meditation_experience?: string | null;
          preferred_activities?: string[];
          preferred_time?: string | null;
          updated_at?: string;
          user_id?: string;
          yoga_experience?: string | null;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          granted_at: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          granted_at?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          granted_at?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
      wellness_goals: {
        Row: {
          category: string;
          completed_at: string | null;
          created_at: string;
          id: string;
          status: string;
          target_per_week: number | null;
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          category?: string;
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          status?: string;
          target_per_week?: number | null;
          title: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          category?: string;
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          status?: string;
          target_per_week?: number | null;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      daily_affirmation: {
        Args: { for_date: string };
        Returns: {
          author_id: string | null;
          body: string;
          category: string;
          created_at: string;
          id: string;
          published_at: string | null;
          review_note: string | null;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "affirmations";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      has_role: { Args: { required: Database["public"]["Enums"]["app_role"] }; Returns: boolean };
    };
    Enums: {
      app_role: "admin" | "editor";
      content_status: "draft" | "published" | "archived";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    keyof (DefaultSchema["Tables"] & DefaultSchema["Views"]) | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      app_role: ["admin", "editor"],
      content_status: ["draft", "published", "archived"],
    },
  },
} as const;
