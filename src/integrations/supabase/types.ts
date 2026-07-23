export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      behavioral_agreements: {
        Row: {
          day: number
          full_name: string
          id: string
          points_agreed: Json
          signed_at: string
          user_id: string
        }
        Insert: {
          day?: number
          full_name: string
          id?: string
          points_agreed: Json
          signed_at?: string
          user_id: string
        }
        Update: {
          day?: number
          full_name?: string
          id?: string
          points_agreed?: Json
          signed_at?: string
          user_id?: string
        }
        Relationships: []
      }
      day_progress: {
        Row: {
          completed_at: string | null
          day_id: string
          id: string
          started_at: string | null
          status: Database["public"]["Enums"]["day_status"]
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          day_id: string
          id?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["day_status"]
          user_id: string
        }
        Update: {
          completed_at?: string | null
          day_id?: string
          id?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["day_status"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "day_progress_day_id_fkey"
            columns: ["day_id"]
            isOneToOne: false
            referencedRelation: "days"
            referencedColumns: ["id"]
          },
        ]
      }
      days: {
        Row: {
          content_md: string
          created_at: string
          day_number: number
          description: string
          id: string
          quiz_kind: Database["public"]["Enums"]["quiz_kind"] | null
          requires_nyc: boolean
          requires_presentation: boolean
          requires_self_review: boolean
          requires_upload: boolean
          resource_links: Json
          subtitle: string
          title: string
        }
        Insert: {
          content_md?: string
          created_at?: string
          day_number: number
          description?: string
          id?: string
          quiz_kind?: Database["public"]["Enums"]["quiz_kind"] | null
          requires_nyc?: boolean
          requires_presentation?: boolean
          requires_self_review?: boolean
          requires_upload?: boolean
          resource_links?: Json
          subtitle?: string
          title: string
        }
        Update: {
          content_md?: string
          created_at?: string
          day_number?: number
          description?: string
          id?: string
          quiz_kind?: Database["public"]["Enums"]["quiz_kind"] | null
          requires_nyc?: boolean
          requires_presentation?: boolean
          requires_self_review?: boolean
          requires_upload?: boolean
          resource_links?: Json
          subtitle?: string
          title?: string
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      lead_assignments: {
        Row: {
          assigned_user_id: string
          call_connected: boolean | null
          called_at: string | null
          created_at: string
          delta_seconds: number | null
          error: string | null
          gmail_message_id: string | null
          id: string
          lead_id: string
          outcome_notes: string | null
          outcome_updated_at: string | null
          scheduled_send_at: string
          sent_at: string | null
          status: string
        }
        Insert: {
          assigned_user_id: string
          call_connected?: boolean | null
          called_at?: string | null
          created_at?: string
          delta_seconds?: number | null
          error?: string | null
          gmail_message_id?: string | null
          id?: string
          lead_id: string
          outcome_notes?: string | null
          outcome_updated_at?: string | null
          scheduled_send_at: string
          sent_at?: string | null
          status?: string
        }
        Update: {
          assigned_user_id?: string
          call_connected?: boolean | null
          called_at?: string | null
          created_at?: string
          delta_seconds?: number | null
          error?: string | null
          gmail_message_id?: string | null
          id?: string
          lead_id?: string
          outcome_notes?: string | null
          outcome_updated_at?: string | null
          scheduled_send_at?: string
          sent_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_assignments_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: true
            referencedRelation: "leads_pool"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_drops: {
        Row: {
          ai_summary: string | null
          called_at: string | null
          created_at: string
          delta_seconds: number | null
          dropped_at: string
          id: string
          lead_id: string | null
          lead_snapshot: Json
          notes: string | null
          outcome: string | null
          proof_required: boolean
          proof_upload_id: string | null
          user_id: string
        }
        Insert: {
          ai_summary?: string | null
          called_at?: string | null
          created_at?: string
          delta_seconds?: number | null
          dropped_at?: string
          id?: string
          lead_id?: string | null
          lead_snapshot: Json
          notes?: string | null
          outcome?: string | null
          proof_required?: boolean
          proof_upload_id?: string | null
          user_id: string
        }
        Update: {
          ai_summary?: string | null
          called_at?: string | null
          created_at?: string
          delta_seconds?: number | null
          dropped_at?: string
          id?: string
          lead_id?: string | null
          lead_snapshot?: Json
          notes?: string | null
          outcome?: string | null
          proof_required?: boolean
          proof_upload_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_drops_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads_pool"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_drops_proof_upload_id_fkey"
            columns: ["proof_upload_id"]
            isOneToOne: false
            referencedRelation: "uploads"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_rotation_state: {
        Row: {
          cursor: number
          id: number
          updated_at: string
        }
        Insert: {
          cursor?: number
          id?: number
          updated_at?: string
        }
        Update: {
          cursor?: number
          id?: number
          updated_at?: string
        }
        Relationships: []
      }
      leads_pool: {
        Row: {
          active: boolean
          business: string
          created_at: string
          id: string
          lead_date: string
          lead_email: string
          lead_name: string
          lead_submitted_at: string | null
          lead_time: string
          notes: string | null
          phone: string
          source: string
          turnover: string
        }
        Insert: {
          active?: boolean
          business?: string
          created_at?: string
          id?: string
          lead_date?: string
          lead_email?: string
          lead_name: string
          lead_submitted_at?: string | null
          lead_time?: string
          notes?: string | null
          phone: string
          source?: string
          turnover?: string
        }
        Update: {
          active?: boolean
          business?: string
          created_at?: string
          id?: string
          lead_date?: string
          lead_email?: string
          lead_name?: string
          lead_submitted_at?: string | null
          lead_time?: string
          notes?: string | null
          phone?: string
          source?: string
          turnover?: string
        }
        Relationships: []
      }
      nyc_responses: {
        Row: {
          ai_feedback: Json | null
          ai_score: number | null
          answers: Json
          created_at: string
          id: string
          prospect_id: string
          questions: Json
          user_id: string
        }
        Insert: {
          ai_feedback?: Json | null
          ai_score?: number | null
          answers?: Json
          created_at?: string
          id?: string
          prospect_id: string
          questions?: Json
          user_id: string
        }
        Update: {
          ai_feedback?: Json | null
          ai_score?: number | null
          answers?: Json
          created_at?: string
          id?: string
          prospect_id?: string
          questions?: Json
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "nyc_responses_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "prospect_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pad_reports: {
        Row: {
          actual: string
          created_at: string
          deficit: string
          id: string
          planned: string
          report_date: string
          user_id: string
        }
        Insert: {
          actual?: string
          created_at?: string
          deficit?: string
          id?: string
          planned?: string
          report_date?: string
          user_id: string
        }
        Update: {
          actual?: string
          created_at?: string
          deficit?: string
          id?: string
          planned?: string
          report_date?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
          lead_sheet_url: string | null
          phone: string | null
          program_deadline_days: number
          program_started_at: string | null
          receives_leads: boolean
          reporting_manager_id: string | null
          status: Database["public"]["Enums"]["account_status"]
          updated_at: string
          welcome_seen_at: string | null
          working_hours_end: number
          working_hours_start: number
        }
        Insert: {
          created_at?: string
          email?: string
          full_name?: string
          id: string
          lead_sheet_url?: string | null
          phone?: string | null
          program_deadline_days?: number
          program_started_at?: string | null
          receives_leads?: boolean
          reporting_manager_id?: string | null
          status?: Database["public"]["Enums"]["account_status"]
          updated_at?: string
          welcome_seen_at?: string | null
          working_hours_end?: number
          working_hours_start?: number
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          lead_sheet_url?: string | null
          phone?: string | null
          program_deadline_days?: number
          program_started_at?: string | null
          receives_leads?: boolean
          reporting_manager_id?: string | null
          status?: Database["public"]["Enums"]["account_status"]
          updated_at?: string
          welcome_seen_at?: string | null
          working_hours_end?: number
          working_hours_start?: number
        }
        Relationships: []
      }
      prospect_profiles: {
        Row: {
          business: string
          company_name: string
          contact_name: string
          created_at: string
          customers: string
          display_order: number
          id: string
        }
        Insert: {
          business: string
          company_name: string
          contact_name: string
          created_at?: string
          customers: string
          display_order?: number
          id?: string
        }
        Update: {
          business?: string
          company_name?: string
          contact_name?: string
          created_at?: string
          customers?: string
          display_order?: number
          id?: string
        }
        Relationships: []
      }
      quiz_attempts: {
        Row: {
          ai_feedback: Json | null
          ai_score: number | null
          ai_summary: string | null
          answers: Json
          created_at: string
          day_id: string | null
          graded_at: string | null
          id: string
          kind: Database["public"]["Enums"]["quiz_kind"]
          questions: Json
          status: string
          user_id: string
        }
        Insert: {
          ai_feedback?: Json | null
          ai_score?: number | null
          ai_summary?: string | null
          answers?: Json
          created_at?: string
          day_id?: string | null
          graded_at?: string | null
          id?: string
          kind: Database["public"]["Enums"]["quiz_kind"]
          questions?: Json
          status?: string
          user_id: string
        }
        Update: {
          ai_feedback?: Json | null
          ai_score?: number | null
          ai_summary?: string | null
          answers?: Json
          created_at?: string
          day_id?: string | null
          graded_at?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["quiz_kind"]
          questions?: Json
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_attempts_day_id_fkey"
            columns: ["day_id"]
            isOneToOne: false
            referencedRelation: "days"
            referencedColumns: ["id"]
          },
        ]
      }
      role_acknowledgements: {
        Row: {
          acknowledged_at: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          acknowledged_at?: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          acknowledged_at?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      self_reviews: {
        Row: {
          ai_feedback: string | null
          ai_score: number | null
          best_call_recording: string
          best_lead_handled: string
          created_at: string
          id: string
          learnings: string
          missed_opportunity: string
          next_30_days_plan: string
          submitted_at: string | null
          top_strengths: string
          top_weaknesses: string
          user_id: string
        }
        Insert: {
          ai_feedback?: string | null
          ai_score?: number | null
          best_call_recording?: string
          best_lead_handled?: string
          created_at?: string
          id?: string
          learnings?: string
          missed_opportunity?: string
          next_30_days_plan?: string
          submitted_at?: string | null
          top_strengths?: string
          top_weaknesses?: string
          user_id: string
        }
        Update: {
          ai_feedback?: string | null
          ai_score?: number | null
          best_call_recording?: string
          best_lead_handled?: string
          created_at?: string
          id?: string
          learnings?: string
          missed_opportunity?: string
          next_30_days_plan?: string
          submitted_at?: string | null
          top_strengths?: string
          top_weaknesses?: string
          user_id?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      uploads: {
        Row: {
          ai_feedback: string | null
          ai_score: number | null
          created_at: string
          day_id: string | null
          file_path: string
          file_url: string | null
          id: string
          kind: Database["public"]["Enums"]["upload_kind"]
          notes: string | null
          related_lead_drop_id: string | null
          transcript: string | null
          user_id: string
        }
        Insert: {
          ai_feedback?: string | null
          ai_score?: number | null
          created_at?: string
          day_id?: string | null
          file_path: string
          file_url?: string | null
          id?: string
          kind: Database["public"]["Enums"]["upload_kind"]
          notes?: string | null
          related_lead_drop_id?: string | null
          transcript?: string | null
          user_id: string
        }
        Update: {
          ai_feedback?: string | null
          ai_score?: number | null
          created_at?: string
          day_id?: string | null
          file_path?: string
          file_url?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["upload_kind"]
          notes?: string | null
          related_lead_drop_id?: string | null
          transcript?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "uploads_day_id_fkey"
            columns: ["day_id"]
            isOneToOne: false
            referencedRelation: "days"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      email_queue_dispatch: { Args: never; Returns: undefined }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_approved: { Args: { _user_id: string }; Returns: boolean }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
    }
    Enums: {
      account_status: "pending" | "approved" | "rejected"
      app_role: "admin" | "trainee"
      day_status: "locked" | "unlocked" | "completed"
      quiz_kind:
        | "kb"
        | "sip"
        | "lgs"
        | "topic"
        | "ppm"
        | "objection"
        | "nyc"
        | "objection_sip"
        | "objection_lgs"
        | "objection_ppm"
        | "focused"
        | "roles"
        | "office_politics"
      upload_kind:
        | "script_10sec"
        | "call_recording"
        | "proof_screenshot"
        | "presentation"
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
    Enums: {
      account_status: ["pending", "approved", "rejected"],
      app_role: ["admin", "trainee"],
      day_status: ["locked", "unlocked", "completed"],
      quiz_kind: [
        "kb",
        "sip",
        "lgs",
        "topic",
        "ppm",
        "objection",
        "nyc",
        "objection_sip",
        "objection_lgs",
        "objection_ppm",
        "focused",
        "roles",
        "office_politics",
      ],
      upload_kind: [
        "script_10sec",
        "call_recording",
        "proof_screenshot",
        "presentation",
      ],
    },
  },
} as const
