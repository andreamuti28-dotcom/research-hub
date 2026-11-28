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
      dashboards: {
        Row: {
          component_key: string
          created_at: string
          description: string | null
          description_en: string | null
          id: string
          is_published: boolean
          sort_order: number
          title: string
          title_en: string | null
          updated_at: string
        }
        Insert: {
          component_key: string
          created_at?: string
          description?: string | null
          description_en?: string | null
          id?: string
          is_published?: boolean
          sort_order?: number
          title: string
          title_en?: string | null
          updated_at?: string
        }
        Update: {
          component_key?: string
          created_at?: string
          description?: string | null
          description_en?: string | null
          id?: string
          is_published?: boolean
          sort_order?: number
          title?: string
          title_en?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      login_attempts: {
        Row: {
          created_at: string
          email_hash: string | null
          id: string
          ip_hash: string
          succeeded: boolean
        }
        Insert: {
          created_at?: string
          email_hash?: string | null
          id?: string
          ip_hash: string
          succeeded?: boolean
        }
        Update: {
          created_at?: string
          email_hash?: string | null
          id?: string
          ip_hash?: string
          succeeded?: boolean
        }
        Relationships: []
      }
      market_reports: {
        Row: {
          content: string
          created_at: string
          id: string
          is_current: boolean
          report_date: string
          source: string | null
          title: string
        }
        Insert: {
          content?: string
          created_at?: string
          id?: string
          is_current?: boolean
          report_date?: string
          source?: string | null
          title?: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_current?: boolean
          report_date?: string
          source?: string | null
          title?: string
        }
        Relationships: []
      }
      news_archive: {
        Row: {
          created_at: string
          first_seen_at: string
          id: string
          image: string | null
          published_at: string
          snippet: string | null
          source: string | null
          title: string
          url: string
        }
        Insert: {
          created_at?: string
          first_seen_at?: string
          id?: string
          image?: string | null
          published_at?: string
          snippet?: string | null
          source?: string | null
          title: string
          url: string
        }
        Update: {
          created_at?: string
          first_seen_at?: string
          id?: string
          image?: string | null
          published_at?: string
          snippet?: string | null
          source?: string | null
          title?: string
          url?: string
        }
        Relationships: []
      }
      papers: {
        Row: {
          abstract: string
          content: string
          created_at: string
          downloads: number
          id: string
          is_published: boolean
          language: string
          pdf_url: string | null
          pdf_urls: Json
          related_slugs: string[]
          publish_at: string | null
          published_date: string
          slug: string
          tags: string[]
          title: string
          updated_at: string
          views: number
        }
        Insert: {
          abstract: string
          content?: string
          created_at?: string
          downloads?: number
          id?: string
          is_published?: boolean
          language?: string
          pdf_url?: string | null
          pdf_urls?: Json
          related_slugs?: string[]
          publish_at?: string | null
          published_date?: string
          slug: string
          tags?: string[]
          title: string
          updated_at?: string
          views?: number
        }
        Update: {
          abstract?: string
          content?: string
          created_at?: string
          downloads?: number
          id?: string
          is_published?: boolean
          language?: string
          pdf_url?: string | null
          pdf_urls?: Json
          related_slugs?: string[]
          publish_at?: string | null
          published_date?: string
          slug?: string
          tags?: string[]
          title?: string
          updated_at?: string
          views?: number
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          about_bio: string | null
          about_certifications: Json
          about_certifications_label: string | null
          about_education: Json
          about_education_label: string | null
          about_hobbies: Json
          about_hobbies_label: string | null
          about_kicker: string | null
          about_languages: Json
          about_languages_bar_color: string | null
          about_languages_bar_track_color: string
          about_languages_label: string | null
          about_logo_max_width: number
          about_panel_bg: string | null
          about_panel_fg: string | null
          about_portrait_pos_x: number
          about_portrait_pos_y: number
          about_role: string | null
          about_software: Json
          about_software_label: string | null
          about_tooltip_bg: string
          about_tooltip_border: string
          about_tooltip_fg: string
          archive_disclaimer: string
          contact_email: string | null
          favicon_original_url: string | null
          favicon_pos_x: number
          favicon_pos_y: number
          favicon_url: string | null
          featured_dashboard_ids: string[]
          featured_paper_ids: string[]
          forbes_url: string | null
          header_bg: string
          hero_intro: string
          hero_kicker: string
          hero_logo_dark_url: string | null
          hero_logo_light_url: string | null
          hero_title: string
          hero_video_url: string | null
          home_featured_label: string
          home_market_disclaimer: string
          home_market_enabled: boolean
          home_market_image_url: string | null
          home_market_label: string
          i18n_overrides: Json
          id: string
          linkedin_url: string
          market_doc_id: string
          market_last_sync_at: string | null
          market_last_sync_file: string | null
          market_sync_schedule: string
          name: string
          news_api_url: string
          news_countdown_color: string
          portrait_url: string | null
          singleton: boolean
          theme_overrides: Json
          updated_at: string
        }
        Insert: {
          about_bio?: string | null
          about_certifications?: Json
          about_certifications_label?: string | null
          about_education?: Json
          about_education_label?: string | null
          about_hobbies?: Json
          about_hobbies_label?: string | null
          about_kicker?: string | null
          about_languages?: Json
          about_languages_bar_color?: string | null
          about_languages_bar_track_color?: string
          about_languages_label?: string | null
          about_logo_max_width?: number
          about_panel_bg?: string | null
          about_panel_fg?: string | null
          about_portrait_pos_x?: number
          about_portrait_pos_y?: number
          about_role?: string | null
          about_software?: Json
          about_software_label?: string | null
          about_tooltip_bg?: string
          about_tooltip_border?: string
          about_tooltip_fg?: string
          archive_disclaimer?: string
          contact_email?: string | null
          favicon_original_url?: string | null
          favicon_pos_x?: number
          favicon_pos_y?: number
          favicon_url?: string | null
          featured_dashboard_ids?: string[]
          featured_paper_ids?: string[]
          forbes_url?: string | null
          header_bg?: string
          hero_intro?: string
          hero_kicker?: string
          hero_logo_dark_url?: string | null
          hero_logo_light_url?: string | null
          hero_title?: string
          hero_video_url?: string | null
          home_featured_label?: string
          home_market_disclaimer?: string
          home_market_enabled?: boolean
          home_market_image_url?: string | null
          home_market_label?: string
          i18n_overrides?: Json
          id?: string
          linkedin_url?: string
          market_doc_id?: string
          market_last_sync_at?: string | null
          market_last_sync_file?: string | null
          market_sync_schedule?: string
          name?: string
          news_api_url?: string
          news_countdown_color?: string
          portrait_url?: string | null
          singleton?: boolean
          theme_overrides?: Json
          updated_at?: string
        }
        Update: {
          about_bio?: string | null
          about_certifications?: Json
          about_certifications_label?: string | null
          about_education?: Json
          about_education_label?: string | null
          about_hobbies?: Json
          about_hobbies_label?: string | null
          about_kicker?: string | null
          about_languages?: Json
          about_languages_bar_color?: string | null
          about_languages_bar_track_color?: string
          about_languages_label?: string | null
          about_logo_max_width?: number
          about_panel_bg?: string | null
          about_panel_fg?: string | null
          about_portrait_pos_x?: number
          about_portrait_pos_y?: number
          about_role?: string | null
          about_software?: Json
          about_software_label?: string | null
          about_tooltip_bg?: string
          about_tooltip_border?: string
          about_tooltip_fg?: string
          archive_disclaimer?: string
          contact_email?: string | null
          favicon_original_url?: string | null
          favicon_pos_x?: number
          favicon_pos_y?: number
          favicon_url?: string | null
          featured_dashboard_ids?: string[]
          featured_paper_ids?: string[]
          forbes_url?: string | null
          header_bg?: string
          hero_intro?: string
          hero_kicker?: string
          hero_logo_dark_url?: string | null
          hero_logo_light_url?: string | null
          hero_title?: string
          hero_video_url?: string | null
          home_featured_label?: string
          home_market_disclaimer?: string
          home_market_enabled?: boolean
          home_market_image_url?: string | null
          home_market_label?: string
          i18n_overrides?: Json
          id?: string
          linkedin_url?: string
          market_doc_id?: string
          market_last_sync_at?: string | null
          market_last_sync_file?: string | null
          market_sync_schedule?: string
          name?: string
          news_api_url?: string
          news_countdown_color?: string
          portrait_url?: string | null
          singleton?: boolean
          theme_overrides?: Json
          updated_at?: string
        }
        Relationships: []
      }
      site_visits: {
        Row: {
          created_at: string
          id: string
          path: string | null
          visitor_token: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          path?: string | null
          visitor_token?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          path?: string | null
          visitor_token?: string | null
        }
        Relationships: []
      }
      translation_cache: {
        Row: {
          created_at: string
          hash: string
          target: string
          translated: string
        }
        Insert: {
          created_at?: string
          hash: string
          target: string
          translated: string
        }
        Update: {
          created_at?: string
          hash?: string
          target?: string
          translated?: string
        }
        Relationships: []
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
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_paper_downloads: { Args: { _slug: string }; Returns: undefined }
      increment_paper_views: { Args: { _slug: string }; Returns: undefined }
    }
    Enums: {
      app_role: "admin" | "user"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      app_role: ["admin", "user"],
    },
  },
} as const
