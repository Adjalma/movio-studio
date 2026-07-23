export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      ai_generations: {
        Row: {
          created_at: string
          error_message: string | null
          feature: string
          id: string
          input_summary: Json | null
          model: string
          output: Json | null
          project_id: string | null
          provider: string
          status: string | null
          usage: Json | null
          workspace_id: string
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          feature: string
          id?: string
          input_summary?: Json | null
          model: string
          output?: Json | null
          project_id?: string | null
          provider: string
          status?: string | null
          usage?: Json | null
          workspace_id: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          feature?: string
          id?: string
          input_summary?: Json | null
          model?: string
          output?: Json | null
          project_id?: string | null
          provider?: string
          status?: string | null
          usage?: Json | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_generations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "video_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_generations_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      video_assets: {
        Row: {
          created_at: string
          deleted_at: string | null
          duration_ms: number | null
          file_size_bytes: number
          fps: number | null
          has_audio: boolean
          height: number | null
          id: string
          kind: string
          metadata: Json
          mime_type: string
          original_filename: string
          project_id: string
          sort_order: number
          storage_bucket: string
          storage_path: string
          uploaded_by: string
          width: number | null
          workspace_id: string
        }
        Insert: {
          created_at?: string
          deleted_at?: string | null
          duration_ms?: number | null
          file_size_bytes: number
          fps?: number | null
          has_audio?: boolean
          height?: number | null
          id?: string
          kind: string
          metadata?: Json
          mime_type: string
          original_filename: string
          project_id: string
          sort_order?: number
          storage_bucket: string
          storage_path: string
          uploaded_by: string
          width?: number | null
          workspace_id: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          duration_ms?: number | null
          file_size_bytes?: number
          fps?: number | null
          has_audio?: boolean
          height?: number | null
          id?: string
          kind?: string
          metadata?: Json
          mime_type?: string
          original_filename?: string
          project_id?: string
          sort_order?: number
          storage_bucket?: string
          storage_path?: string
          uploaded_by?: string
          width?: number | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_assets_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "video_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "video_assets_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      video_projects: {
        Row: {
          completed_at: string | null
          cover_asset_id: string | null
          created_at: string
          created_by: string
          cta: string | null
          current_timeline: Json | null
          deleted_at: string | null
          description: string | null
          id: string
          language: string
          last_error_code: string | null
          last_error_message: string | null
          objective: string | null
          render_path: string | null
          status: string
          target_audience: string | null
          target_duration_seconds: number | null
          template_key: string | null
          thumbnail_path: string | null
          timeline_version: number
          title: string
          tone: string | null
          updated_at: string
          workspace_id: string
        }
        Insert: {
          completed_at?: string | null
          cover_asset_id?: string | null
          created_at?: string
          created_by: string
          cta?: string | null
          current_timeline?: Json | null
          deleted_at?: string | null
          description?: string | null
          id?: string
          language?: string
          last_error_code?: string | null
          last_error_message?: string | null
          objective?: string | null
          render_path?: string | null
          status?: string
          target_audience?: string | null
          target_duration_seconds?: number | null
          template_key?: string | null
          thumbnail_path?: string | null
          timeline_version?: number
          title: string
          tone?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          completed_at?: string | null
          cover_asset_id?: string | null
          created_at?: string
          created_by?: string
          cta?: string | null
          current_timeline?: Json | null
          deleted_at?: string | null
          description?: string | null
          id?: string
          language?: string
          last_error_code?: string | null
          last_error_message?: string | null
          objective?: string | null
          render_path?: string | null
          status?: string
          target_audience?: string | null
          target_duration_seconds?: number | null
          template_key?: string | null
          thumbnail_path?: string | null
          timeline_version?: number
          title?: string
          tone?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_projects_cover_asset_id_fkey"
            columns: ["cover_asset_id"]
            isOneToOne: false
            referencedRelation: "video_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "video_projects_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      video_render_jobs: {
        Row: {
          attempt: number
          cancel_requested_at: string | null
          created_at: string
          error_code: string | null
          error_message: string | null
          finished_at: string | null
          id: string
          idempotency_key: string
          max_attempts: number
          output_metadata: Json
          output_storage_path: string | null
          progress: number
          project_id: string
          queue_job_id: string | null
          started_at: string | null
          status: string
          thumbnail_storage_path: string | null
          timeline_id: string
          updated_at: string
          workspace_id: string
        }
        Insert: {
          attempt?: number
          cancel_requested_at?: string | null
          created_at?: string
          error_code?: string | null
          error_message?: string | null
          finished_at?: string | null
          id?: string
          idempotency_key: string
          max_attempts?: number
          output_metadata?: Json
          output_storage_path?: string | null
          progress?: number
          project_id: string
          queue_job_id?: string | null
          started_at?: string | null
          status?: string
          thumbnail_storage_path?: string | null
          timeline_id: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          attempt?: number
          cancel_requested_at?: string | null
          created_at?: string
          error_code?: string | null
          error_message?: string | null
          finished_at?: string | null
          id?: string
          idempotency_key?: string
          max_attempts?: number
          output_metadata?: Json
          output_storage_path?: string | null
          progress?: number
          project_id?: string
          queue_job_id?: string | null
          started_at?: string | null
          status?: string
          thumbnail_storage_path?: string | null
          timeline_id?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_render_jobs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "video_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "video_render_jobs_timeline_id_fkey"
            columns: ["timeline_id"]
            isOneToOne: false
            referencedRelation: "video_timelines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "video_render_jobs_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      video_render_logs: {
        Row: {
          created_at: string
          details: Json
          event: string
          id: number
          level: string
          message: string
          render_job_id: string
        }
        Insert: {
          created_at?: string
          details?: Json
          event: string
          id?: never
          level: string
          message: string
          render_job_id: string
        }
        Update: {
          created_at?: string
          details?: Json
          event?: string
          id?: never
          level?: string
          message?: string
          render_job_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_render_logs_render_job_id_fkey"
            columns: ["render_job_id"]
            isOneToOne: false
            referencedRelation: "video_render_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      video_templates: {
        Row: {
          category: string | null
          composition_id: string
          config_schema: Json
          created_at: string
          default_timeline: Json
          description: string | null
          id: string
          is_active: boolean
          key: string
          name: string
          preview_image_path: string | null
          updated_at: string
        }
        Insert: {
          category?: string | null
          composition_id: string
          config_schema: Json
          created_at?: string
          default_timeline: Json
          description?: string | null
          id?: string
          is_active?: boolean
          key: string
          name: string
          preview_image_path?: string | null
          updated_at?: string
        }
        Update: {
          category?: string | null
          composition_id?: string
          config_schema?: Json
          created_at?: string
          default_timeline?: Json
          description?: string | null
          id?: string
          is_active?: boolean
          key?: string
          name?: string
          preview_image_path?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      video_timelines: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          project_id: string
          source: string
          timeline: Json
          version: number
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          project_id: string
          source: string
          timeline: Json
          version: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          project_id?: string
          source?: string
          timeline?: Json
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "video_timelines_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "video_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_members: {
        Row: {
          created_at: string
          role: string
          user_id: string
          workspace_id: string
        }
        Insert: {
          created_at?: string
          role: string
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          role?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_members_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspaces: {
        Row: {
          created_at: string
          id: string
          name: string
          owner_id: string
          plan: string
          slug: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          owner_id: string
          plan?: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
          plan?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_edit_workspace: { Args: { p_workspace_id: string }; Returns: boolean }
      is_workspace_admin: { Args: { p_workspace_id: string }; Returns: boolean }
      is_workspace_member: {
        Args: { p_workspace_id: string }
        Returns: boolean
      }
      shares_workspace_with: { Args: { p_user_id: string }; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const

