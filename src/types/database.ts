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
      activities: {
        Row: {
          best_time: string;
          category: string;
          created_at: string;
          duration_minutes: number;
          energy_required: string;
          id: string;
          instructions: string;
          published_at: string | null;
          review_note: string | null;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          summary: string;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          best_time?: string;
          category: string;
          created_at?: string;
          duration_minutes: number;
          energy_required?: string;
          id?: string;
          instructions: string;
          published_at?: string | null;
          review_note?: string | null;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          summary: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          best_time?: string;
          category?: string;
          created_at?: string;
          duration_minutes?: number;
          energy_required?: string;
          id?: string;
          instructions?: string;
          published_at?: string | null;
          review_note?: string | null;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          summary?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      activity_completions: {
        Row: {
          activity_id: string | null;
          category: string;
          completed_at: string;
          completed_on: string;
          detox_session_id: string | null;
          duration_minutes: number | null;
          id: string;
          journey_item_id: string | null;
          nature_session_id: string | null;
          practice_session_id: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          activity_id?: string | null;
          category: string;
          completed_at?: string;
          completed_on: string;
          detox_session_id?: string | null;
          duration_minutes?: number | null;
          id?: string;
          journey_item_id?: string | null;
          nature_session_id?: string | null;
          practice_session_id?: string | null;
          user_id: string;
        };
        Update: {
          activity_id?: string | null;
          category?: string;
          completed_at?: string;
          completed_on?: string;
          detox_session_id?: string | null;
          duration_minutes?: number | null;
          id?: string;
          journey_item_id?: string | null;
          nature_session_id?: string | null;
          practice_session_id?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "activity_completions_activity_id_fkey";
            columns: ["activity_id"];
            isOneToOne: false;
            referencedRelation: "activities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "activity_completions_detox_session_id_fkey";
            columns: ["detox_session_id"];
            isOneToOne: true;
            referencedRelation: "detox_sessions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "activity_completions_journey_item_id_fkey";
            columns: ["journey_item_id"];
            isOneToOne: true;
            referencedRelation: "journey_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "activity_completions_nature_session_id_fkey";
            columns: ["nature_session_id"];
            isOneToOne: true;
            referencedRelation: "nature_sessions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "activity_completions_practice_session_id_fkey";
            columns: ["practice_session_id"];
            isOneToOne: true;
            referencedRelation: "practice_sessions";
            referencedColumns: ["id"];
          },
        ];
      };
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
      ai_conversations: {
        Row: {
          created_at: string;
          id: string;
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          title?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      ai_insights: {
        Row: {
          content: NonNullable<Json>;
          created_at: string;
          entry_count: number;
          id: string;
          kind: string;
          period_end: string;
          period_start: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          content: NonNullable<Json>;
          created_at?: string;
          entry_count: number;
          id?: string;
          kind: string;
          period_end: string;
          period_start: string;
          user_id: string;
        };
        Update: {
          content?: NonNullable<Json>;
          created_at?: string;
          entry_count?: number;
          id?: string;
          kind?: string;
          period_end?: string;
          period_start?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      ai_messages: {
        Row: {
          content: string;
          context_scopes: string[];
          conversation_id: string;
          created_at: string;
          flagged_support: boolean;
          id: string;
          role: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          content: string;
          context_scopes?: string[];
          conversation_id: string;
          created_at?: string;
          flagged_support?: boolean;
          id?: string;
          role: string;
          user_id: string;
        };
        Update: {
          content?: string;
          context_scopes?: string[];
          conversation_id?: string;
          created_at?: string;
          flagged_support?: boolean;
          id?: string;
          role?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ai_messages_conversation_id_user_id_fkey";
            columns: ["conversation_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "ai_conversations";
            referencedColumns: ["id", "user_id"];
          },
        ];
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
      ai_requests: {
        Row: {
          completed_at: string | null;
          context_scopes: string[];
          created_at: string;
          id: string;
          input_tokens: number | null;
          kind: string;
          model: string | null;
          output_tokens: number | null;
          status: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          completed_at?: string | null;
          context_scopes?: string[];
          created_at?: string;
          id?: string;
          input_tokens?: number | null;
          kind: string;
          model?: string | null;
          output_tokens?: number | null;
          status?: string;
          user_id: string;
        };
        Update: {
          completed_at?: string | null;
          context_scopes?: string[];
          created_at?: string;
          id?: string;
          input_tokens?: number | null;
          kind?: string;
          model?: string | null;
          output_tokens?: number | null;
          status?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      articles: {
        Row: {
          author_id: string | null;
          author_name: string | null;
          body: string;
          created_at: string;
          evidence_level: Database["public"]["Enums"]["evidence_level"] | null;
          featured: boolean;
          id: string;
          published_at: string | null;
          review_note: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          search: unknown;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          summary: string;
          title: string;
          topic: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string | null;
          author_name?: string | null;
          body: string;
          created_at?: string;
          evidence_level?: Database["public"]["Enums"]["evidence_level"] | null;
          featured?: boolean;
          id?: string;
          published_at?: string | null;
          review_note?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          search?: never;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          summary: string;
          title: string;
          topic: string;
          updated_at?: string;
        };
        Update: {
          author_id?: string | null;
          author_name?: string | null;
          body?: string;
          created_at?: string;
          evidence_level?: Database["public"]["Enums"]["evidence_level"] | null;
          featured?: boolean;
          id?: string;
          published_at?: string | null;
          review_note?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          search?: never;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          summary?: string;
          title?: string;
          topic?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      audio_tracks: {
        Row: {
          created_at: string;
          credit: string | null;
          description: string;
          duration_seconds: number;
          id: string;
          licence: string | null;
          mime_type: string;
          published_at: string | null;
          review_note: string | null;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          storage_path: string;
          studio: string;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          credit?: string | null;
          description: string;
          duration_seconds: number;
          id?: string;
          licence?: string | null;
          mime_type: string;
          published_at?: string | null;
          review_note?: string | null;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          storage_path: string;
          studio: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          credit?: string | null;
          description?: string;
          duration_seconds?: number;
          id?: string;
          licence?: string | null;
          mime_type?: string;
          published_at?: string | null;
          review_note?: string | null;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          storage_path?: string;
          studio?: string;
          title?: string;
          updated_at?: string;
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
      challenge_checkins: {
        Row: {
          created_at: string;
          day_number: number;
          done_on: string;
          enrolment_id: string;
          id: string;
          note: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          day_number: number;
          done_on: string;
          enrolment_id: string;
          id?: string;
          note?: string | null;
          user_id: string;
        };
        Update: {
          created_at?: string;
          day_number?: number;
          done_on?: string;
          enrolment_id?: string;
          id?: string;
          note?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "challenge_checkins_enrolment_id_user_id_fkey";
            columns: ["enrolment_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "challenge_enrolments";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      challenge_days: {
        Row: {
          activity_id: string | null;
          challenge_id: string;
          day_number: number;
          id: string;
          prompt: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          activity_id?: string | null;
          challenge_id: string;
          day_number: number;
          id?: string;
          prompt: string;
          title: string;
        };
        Update: {
          activity_id?: string | null;
          challenge_id?: string;
          day_number?: number;
          id?: string;
          prompt?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "challenge_days_activity_id_fkey";
            columns: ["activity_id"];
            isOneToOne: false;
            referencedRelation: "activities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "challenge_days_challenge_id_fkey";
            columns: ["challenge_id"];
            isOneToOne: false;
            referencedRelation: "challenges";
            referencedColumns: ["id"];
          },
        ];
      };
      challenge_enrolments: {
        Row: {
          challenge_id: string;
          completed_at: string | null;
          created_at: string;
          id: string;
          started_on: string;
          status: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          challenge_id: string;
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          started_on: string;
          status?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          challenge_id?: string;
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          started_on?: string;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "challenge_enrolments_challenge_id_fkey";
            columns: ["challenge_id"];
            isOneToOne: false;
            referencedRelation: "challenges";
            referencedColumns: ["id"];
          },
        ];
      };
      challenges: {
        Row: {
          created_at: string;
          description: string;
          duration_days: number;
          id: string;
          published_at: string | null;
          review_note: string | null;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          summary: string;
          theme: string;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description: string;
          duration_days: number;
          id?: string;
          published_at?: string | null;
          review_note?: string | null;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          summary: string;
          theme: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          description?: string;
          duration_days?: number;
          id?: string;
          published_at?: string | null;
          review_note?: string | null;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          summary?: string;
          theme?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      content_embeddings: {
        Row: {
          chunk: string;
          chunk_index: number;
          content_id: string;
          content_type: string;
          embedding: string;
          id: string;
          model: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          chunk: string;
          chunk_index?: number;
          content_id: string;
          content_type: string;
          embedding: string;
          id?: string;
          model: string;
          updated_at?: string;
        };
        Update: {
          chunk?: string;
          chunk_index?: number;
          content_id?: string;
          content_type?: string;
          embedding?: string;
          id?: string;
          model?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      content_references: {
        Row: {
          article_id: string | null;
          citation: string;
          created_at: string;
          id: string;
          position: number;
          therapy_id: string | null;
          url: string | null;
        };
        ComputedFields: never;
        Insert: {
          article_id?: string | null;
          citation: string;
          created_at?: string;
          id?: string;
          position?: number;
          therapy_id?: string | null;
          url?: string | null;
        };
        Update: {
          article_id?: string | null;
          citation?: string;
          created_at?: string;
          id?: string;
          position?: number;
          therapy_id?: string | null;
          url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "content_references_article_id_fkey";
            columns: ["article_id"];
            isOneToOne: false;
            referencedRelation: "articles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "content_references_therapy_id_fkey";
            columns: ["therapy_id"];
            isOneToOne: false;
            referencedRelation: "natural_therapies";
            referencedColumns: ["id"];
          },
        ];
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
      detox_sessions: {
        Row: {
          created_at: string;
          felt: string | null;
          id: string;
          intention: string | null;
          kind: string;
          minutes: number;
          occurred_on: string;
          reflection: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          felt?: string | null;
          id?: string;
          intention?: string | null;
          kind: string;
          minutes: number;
          occurred_on: string;
          reflection?: string | null;
          user_id: string;
        };
        Update: {
          created_at?: string;
          felt?: string | null;
          id?: string;
          intention?: string | null;
          kind?: string;
          minutes?: number;
          occurred_on?: string;
          reflection?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      favourites: {
        Row: {
          content_id: string;
          content_type: string;
          created_at: string;
          id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          content_id: string;
          content_type: string;
          created_at?: string;
          id?: string;
          user_id: string;
        };
        Update: {
          content_id?: string;
          content_type?: string;
          created_at?: string;
          id?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      food_diary_entries: {
        Row: {
          comfort_after: number | null;
          created_at: string;
          description: string;
          energy_after: number | null;
          entry_date: string;
          hunger_before: number | null;
          id: string;
          meal: string;
          notes: string | null;
          recipe_id: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          comfort_after?: number | null;
          created_at?: string;
          description: string;
          energy_after?: number | null;
          entry_date: string;
          hunger_before?: number | null;
          id?: string;
          meal: string;
          notes?: string | null;
          recipe_id?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          comfort_after?: number | null;
          created_at?: string;
          description?: string;
          energy_after?: number | null;
          entry_date?: string;
          hunger_before?: number | null;
          id?: string;
          meal?: string;
          notes?: string | null;
          recipe_id?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "food_diary_entries_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "recipes";
            referencedColumns: ["id"];
          },
        ];
      };
      hydration_records: {
        Row: {
          glasses: number;
          id: string;
          record_date: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          glasses?: number;
          id?: string;
          record_date: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          glasses?: number;
          id?: string;
          record_date?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      journal_entries: {
        Row: {
          body: string;
          created_at: string;
          entry_date: string;
          entry_type: string;
          id: string;
          is_favourite: boolean;
          is_private: boolean;
          mood: number | null;
          search_vector: unknown;
          title: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          created_at?: string;
          entry_date: string;
          entry_type?: string;
          id?: string;
          is_favourite?: boolean;
          is_private?: boolean;
          mood?: number | null;
          search_vector?: never;
          title?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          entry_date?: string;
          entry_type?: string;
          id?: string;
          is_favourite?: boolean;
          is_private?: boolean;
          mood?: number | null;
          search_vector?: never;
          title?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      journal_entry_tags: {
        Row: {
          entry_id: string;
          tag_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          entry_id: string;
          tag_id: string;
          user_id: string;
        };
        Update: {
          entry_id?: string;
          tag_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "journal_entry_tags_entry_id_user_id_fkey";
            columns: ["entry_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "journal_entries";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "journal_entry_tags_tag_id_user_id_fkey";
            columns: ["tag_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "journal_tags";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      journal_media: {
        Row: {
          created_at: string;
          entry_id: string;
          id: string;
          mime_type: string;
          size_bytes: number;
          storage_path: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          entry_id: string;
          id?: string;
          mime_type: string;
          size_bytes: number;
          storage_path: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          entry_id?: string;
          id?: string;
          mime_type?: string;
          size_bytes?: number;
          storage_path?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "journal_media_entry_id_user_id_fkey";
            columns: ["entry_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "journal_entries";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      journal_tags: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      journey_items: {
        Row: {
          activity_id: string;
          completed_at: string | null;
          created_at: string;
          id: string;
          position: number;
          programme_id: string | null;
          reason: string | null;
          rescheduled_from: string | null;
          scheduled_date: string;
          source: string;
          status: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          activity_id: string;
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          position?: number;
          programme_id?: string | null;
          reason?: string | null;
          rescheduled_from?: string | null;
          scheduled_date: string;
          source?: string;
          status?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          activity_id?: string;
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          position?: number;
          programme_id?: string | null;
          reason?: string | null;
          rescheduled_from?: string | null;
          scheduled_date?: string;
          source?: string;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "journey_items_activity_id_fkey";
            columns: ["activity_id"];
            isOneToOne: false;
            referencedRelation: "activities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "journey_items_programme_id_fkey";
            columns: ["programme_id"];
            isOneToOne: false;
            referencedRelation: "programmes";
            referencedColumns: ["id"];
          },
        ];
      };
      meal_plan_items: {
        Row: {
          created_at: string;
          id: string;
          meal: string;
          plan_date: string;
          plan_id: string;
          recipe_id: string;
          servings: number;
          source: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          meal: string;
          plan_date: string;
          plan_id: string;
          recipe_id: string;
          servings?: number;
          source?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          meal?: string;
          plan_date?: string;
          plan_id?: string;
          recipe_id?: string;
          servings?: number;
          source?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "meal_plan_items_plan_id_user_id_fkey";
            columns: ["plan_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "meal_plans";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "meal_plan_items_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "recipes";
            referencedColumns: ["id"];
          },
        ];
      };
      meal_plans: {
        Row: {
          created_at: string;
          id: string;
          updated_at: string;
          user_id: string;
          week_start: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          updated_at?: string;
          user_id: string;
          week_start: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          updated_at?: string;
          user_id?: string;
          week_start?: string;
        };
        Relationships: [];
      };
      natural_therapies: {
        Row: {
          author_id: string | null;
          created_at: string;
          evidence_level: Database["public"]["Enums"]["evidence_level"];
          evidence_summary: string;
          id: string;
          name: string;
          overview: string;
          practitioner_advice: string | null;
          published_at: string | null;
          review_note: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          safety: string;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          summary: string;
          updated_at: string;
          what_to_expect: string | null;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string | null;
          created_at?: string;
          evidence_level: Database["public"]["Enums"]["evidence_level"];
          evidence_summary: string;
          id?: string;
          name: string;
          overview: string;
          practitioner_advice?: string | null;
          published_at?: string | null;
          review_note?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          safety: string;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          summary: string;
          updated_at?: string;
          what_to_expect?: string | null;
        };
        Update: {
          author_id?: string | null;
          created_at?: string;
          evidence_level?: Database["public"]["Enums"]["evidence_level"];
          evidence_summary?: string;
          id?: string;
          name?: string;
          overview?: string;
          practitioner_advice?: string | null;
          published_at?: string | null;
          review_note?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          safety?: string;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          summary?: string;
          updated_at?: string;
          what_to_expect?: string | null;
        };
        Relationships: [];
      };
      nature_sessions: {
        Row: {
          activity: string;
          created_at: string;
          feeling: string | null;
          id: string;
          minutes: number;
          noticed: string | null;
          occurred_on: string;
          setting: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          activity?: string;
          created_at?: string;
          feeling?: string | null;
          id?: string;
          minutes: number;
          noticed?: string | null;
          occurred_on: string;
          setting: string;
          user_id: string;
        };
        Update: {
          activity?: string;
          created_at?: string;
          feeling?: string | null;
          id?: string;
          minutes?: number;
          noticed?: string | null;
          occurred_on?: string;
          setting?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      news_items: {
        Row: {
          created_at: string;
          guid: string;
          id: string;
          journal: string | null;
          kind: string;
          published_at: string;
          source_id: string;
          status: Database["public"]["Enums"]["content_status"];
          study_type: string | null;
          summary: string | null;
          title: string;
          url: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          guid: string;
          id?: string;
          journal?: string | null;
          kind: string;
          published_at: string;
          source_id: string;
          status?: Database["public"]["Enums"]["content_status"];
          study_type?: string | null;
          summary?: string | null;
          title: string;
          url: string;
        };
        Update: {
          created_at?: string;
          guid?: string;
          id?: string;
          journal?: string | null;
          kind?: string;
          published_at?: string;
          source_id?: string;
          status?: Database["public"]["Enums"]["content_status"];
          study_type?: string | null;
          summary?: string | null;
          title?: string;
          url?: string;
        };
        Relationships: [
          {
            foreignKeyName: "news_items_source_id_fkey";
            columns: ["source_id"];
            isOneToOne: false;
            referencedRelation: "news_sources";
            referencedColumns: ["id"];
          },
        ];
      };
      news_sources: {
        Row: {
          auto_publish: boolean;
          category: string;
          created_at: string;
          enabled: boolean;
          feed_url: string | null;
          homepage: string | null;
          id: string;
          kind: string;
          last_error: string | null;
          last_fetched_at: string | null;
          last_status: string | null;
          name: string;
          query: string | null;
          review_note: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          auto_publish?: boolean;
          category: string;
          created_at?: string;
          enabled?: boolean;
          feed_url?: string | null;
          homepage?: string | null;
          id?: string;
          kind: string;
          last_error?: string | null;
          last_fetched_at?: string | null;
          last_status?: string | null;
          name: string;
          query?: string | null;
          review_note?: string | null;
          updated_at?: string;
        };
        Update: {
          auto_publish?: boolean;
          category?: string;
          created_at?: string;
          enabled?: boolean;
          feed_url?: string | null;
          homepage?: string | null;
          id?: string;
          kind?: string;
          last_error?: string | null;
          last_fetched_at?: string | null;
          last_status?: string | null;
          name?: string;
          query?: string | null;
          review_note?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      podcast_episodes: {
        Row: {
          created_at: string;
          duration_seconds: number | null;
          external_id: string;
          external_url: string;
          id: string;
          podcast_id: string;
          published_at: string | null;
          summary: string | null;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          duration_seconds?: number | null;
          external_id: string;
          external_url: string;
          id?: string;
          podcast_id: string;
          published_at?: string | null;
          summary?: string | null;
          title: string;
        };
        Update: {
          created_at?: string;
          duration_seconds?: number | null;
          external_id?: string;
          external_url?: string;
          id?: string;
          podcast_id?: string;
          published_at?: string | null;
          summary?: string | null;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "podcast_episodes_podcast_id_fkey";
            columns: ["podcast_id"];
            isOneToOne: false;
            referencedRelation: "podcasts";
            referencedColumns: ["id"];
          },
        ];
      };
      podcasts: {
        Row: {
          added_by: string | null;
          artwork_url: string | null;
          created_at: string;
          description: string | null;
          editor_note: string | null;
          episodes_refreshed_at: string | null;
          external_id: string;
          external_url: string;
          id: string;
          provider: string;
          published_at: string | null;
          publisher: string | null;
          refresh_error: string | null;
          status: Database["public"]["Enums"]["content_status"];
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          added_by?: string | null;
          artwork_url?: string | null;
          created_at?: string;
          description?: string | null;
          editor_note?: string | null;
          episodes_refreshed_at?: string | null;
          external_id: string;
          external_url: string;
          id?: string;
          provider: string;
          published_at?: string | null;
          publisher?: string | null;
          refresh_error?: string | null;
          status?: Database["public"]["Enums"]["content_status"];
          title: string;
          updated_at?: string;
        };
        Update: {
          added_by?: string | null;
          artwork_url?: string | null;
          created_at?: string;
          description?: string | null;
          editor_note?: string | null;
          episodes_refreshed_at?: string | null;
          external_id?: string;
          external_url?: string;
          id?: string;
          provider?: string;
          published_at?: string | null;
          publisher?: string | null;
          refresh_error?: string | null;
          status?: Database["public"]["Enums"]["content_status"];
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      practice_sessions: {
        Row: {
          completed_seconds: number;
          created_at: string;
          id: string;
          planned_seconds: number | null;
          practice: string;
          session_date: string;
          studio: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          completed_seconds: number;
          created_at?: string;
          id?: string;
          planned_seconds?: number | null;
          practice: string;
          session_date: string;
          studio: string;
          user_id: string;
        };
        Update: {
          completed_seconds?: number;
          created_at?: string;
          id?: string;
          planned_seconds?: number | null;
          practice?: string;
          session_date?: string;
          studio?: string;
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
      programme_days: {
        Row: {
          activity_id: string | null;
          day_number: number;
          guidance: string;
          id: string;
          programme_id: string;
          title: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          activity_id?: string | null;
          day_number: number;
          guidance: string;
          id?: string;
          programme_id: string;
          title: string;
          user_id: string;
        };
        Update: {
          activity_id?: string | null;
          day_number?: number;
          guidance?: string;
          id?: string;
          programme_id?: string;
          title?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "programme_days_activity_id_fkey";
            columns: ["activity_id"];
            isOneToOne: false;
            referencedRelation: "activities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "programme_days_programme_id_user_id_fkey";
            columns: ["programme_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "programmes";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      programmes: {
        Row: {
          created_at: string;
          duration_days: number;
          focus: string | null;
          id: string;
          source: string;
          start_date: string | null;
          status: string;
          summary: string;
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          duration_days: number;
          focus?: string | null;
          id?: string;
          source?: string;
          start_date?: string | null;
          status?: string;
          summary: string;
          title: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          duration_days?: number;
          focus?: string | null;
          id?: string;
          source?: string;
          start_date?: string | null;
          status?: string;
          summary?: string;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      recipe_ingredients: {
        Row: {
          aisle: string;
          allergens: string[];
          created_at: string;
          id: string;
          name: string;
          note: string | null;
          position: number;
          quantity: number | null;
          recipe_id: string;
          unit: string | null;
        };
        ComputedFields: never;
        Insert: {
          aisle?: string;
          allergens?: string[];
          created_at?: string;
          id?: string;
          name: string;
          note?: string | null;
          position?: number;
          quantity?: number | null;
          recipe_id: string;
          unit?: string | null;
        };
        Update: {
          aisle?: string;
          allergens?: string[];
          created_at?: string;
          id?: string;
          name?: string;
          note?: string | null;
          position?: number;
          quantity?: number | null;
          recipe_id?: string;
          unit?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "recipe_ingredients_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "recipes";
            referencedColumns: ["id"];
          },
        ];
      };
      recipes: {
        Row: {
          allergens: string[];
          allergens_reviewed: boolean;
          cook_minutes: number;
          created_at: string;
          credit: string | null;
          id: string;
          meal_types: string[];
          method: string;
          prep_minutes: number;
          published_at: string | null;
          review_note: string | null;
          servings: number;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          suitable_for: string[];
          summary: string;
          tips: string | null;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          allergens?: string[];
          allergens_reviewed?: boolean;
          cook_minutes?: number;
          created_at?: string;
          credit?: string | null;
          id?: string;
          meal_types: string[];
          method: string;
          prep_minutes?: number;
          published_at?: string | null;
          review_note?: string | null;
          servings?: number;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          suitable_for?: string[];
          summary: string;
          tips?: string | null;
          title: string;
          updated_at?: string;
        };
        Update: {
          allergens?: string[];
          allergens_reviewed?: boolean;
          cook_minutes?: number;
          created_at?: string;
          credit?: string | null;
          id?: string;
          meal_types?: string[];
          method?: string;
          prep_minutes?: number;
          published_at?: string | null;
          review_note?: string | null;
          servings?: number;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          suitable_for?: string[];
          summary?: string;
          tips?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      shopping_list_items: {
        Row: {
          aisle: string;
          checked: boolean;
          created_at: string;
          id: string;
          list_id: string;
          name: string;
          position: number;
          quantity: number | null;
          unit: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          aisle?: string;
          checked?: boolean;
          created_at?: string;
          id?: string;
          list_id: string;
          name: string;
          position?: number;
          quantity?: number | null;
          unit?: string | null;
          user_id: string;
        };
        Update: {
          aisle?: string;
          checked?: boolean;
          created_at?: string;
          id?: string;
          list_id?: string;
          name?: string;
          position?: number;
          quantity?: number | null;
          unit?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "shopping_list_items_list_id_user_id_fkey";
            columns: ["list_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "shopping_lists";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      shopping_lists: {
        Row: {
          created_at: string;
          id: string;
          meal_plan_id: string | null;
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          meal_plan_id?: string | null;
          title: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          meal_plan_id?: string | null;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "shopping_lists_meal_plan_id_fkey";
            columns: ["meal_plan_id"];
            isOneToOne: false;
            referencedRelation: "meal_plans";
            referencedColumns: ["id"];
          },
        ];
      };
      sleep_records: {
        Row: {
          bed_time: string;
          created_at: string;
          duration_minutes: number | null;
          id: string;
          notes: string | null;
          quality: number;
          sleep_date: string;
          updated_at: string;
          user_id: string;
          wake_time: string;
        };
        ComputedFields: never;
        Insert: {
          bed_time: string;
          created_at?: string;
          duration_minutes?: never;
          id?: string;
          notes?: string | null;
          quality: number;
          sleep_date: string;
          updated_at?: string;
          user_id: string;
          wake_time: string;
        };
        Update: {
          bed_time?: string;
          created_at?: string;
          duration_minutes?: never;
          id?: string;
          notes?: string | null;
          quality?: number;
          sleep_date?: string;
          updated_at?: string;
          user_id?: string;
          wake_time?: string;
        };
        Relationships: [];
      };
      user_affirmations: {
        Row: {
          affirmation_id: string | null;
          body: string | null;
          created_at: string;
          id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          affirmation_id?: string | null;
          body?: string | null;
          created_at?: string;
          id?: string;
          user_id: string;
        };
        Update: {
          affirmation_id?: string | null;
          body?: string | null;
          created_at?: string;
          id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_affirmations_affirmation_id_fkey";
            columns: ["affirmation_id"];
            isOneToOne: false;
            referencedRelation: "affirmations";
            referencedColumns: ["id"];
          },
        ];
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
      admin_list_members: {
        Args: { p_limit?: number; p_offset?: number; p_search?: string };
        Returns: {
          created_at: string;
          display_name: string;
          email: string;
          id: string;
          last_sign_in_at: string;
          onboarded: boolean;
          roles: Database["public"]["Enums"]["app_role"][];
          total: number;
        }[];
      };
      admin_set_role: {
        Args: { p_granted: boolean; p_role: Database["public"]["Enums"]["app_role"]; p_user: string };
        Returns: undefined;
      };
      applied_migration: { Args: Record<PropertyKey, never>; Returns: string };
      challenge_days_complete: { Args: { p_challenge: string; p_duration: number }; Returns: boolean };
      claim_ai_request: { Args: { p_daily_limit: number; p_kind: string; p_scopes: string[] }; Returns: string };
      complete_ai_request: {
        Args: { p_id: string; p_input_tokens: number; p_model: string; p_output_tokens: number; p_status: string };
        Returns: undefined;
      };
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
      match_content: {
        Args: { match_count?: number; query_embedding: string };
        Returns: {
          chunk: string;
          content_id: string;
          content_type: string;
          similarity: number;
        }[];
      };
      replace_challenge_days: { Args: { p_challenge: string; p_rows: Json }; Returns: undefined };
      replace_content_references: { Args: { p_article: string; p_rows: Json; p_therapy: string }; Returns: undefined };
      replace_recipe_ingredients: { Args: { p_recipe: string; p_rows: Json }; Returns: undefined };
      set_journal_entry_tags: { Args: { p_entry_id: string; p_tags: string[] }; Returns: undefined };
      uk_allergens: { Args: Record<PropertyKey, never>; Returns: string[] };
    };
    Enums: {
      app_role: "admin" | "editor";
      content_status: "draft" | "published" | "archived";
      evidence_level: "strong" | "moderate" | "emerging" | "traditional" | "insufficient";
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
      evidence_level: ["strong", "moderate", "emerging", "traditional", "insufficient"],
    },
  },
} as const;
