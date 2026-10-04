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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      blocked_slots: {
        Row: {
          block_date: string
          created_at: string
          end_time: string | null
          id: string
          notes: string | null
          reason: string
          start_time: string | null
          station_index: number | null
          station_type: string | null
        }
        Insert: {
          block_date: string
          created_at?: string
          end_time?: string | null
          id?: string
          notes?: string | null
          reason?: string
          start_time?: string | null
          station_index?: number | null
          station_type?: string | null
        }
        Update: {
          block_date?: string
          created_at?: string
          end_time?: string | null
          id?: string
          notes?: string | null
          reason?: string
          start_time?: string | null
          station_index?: number | null
          station_type?: string | null
        }
        Relationships: []
      }
      bookings: {
        Row: {
          checkout_id: string | null
          coupon_id: string | null
          created_at: string
          discount_amount_ils: number
          gift_card_id: string | null
          guest_email: string | null
          guest_name: string | null
          guest_phone: string | null
          id: string
          notes: string | null
          package_purchase_id: string | null
          payment_status: string
          price_ils: number
          session_date: string
          session_time: string
          station_index: number
          station_type: string
          status: string
          stripe_session_id: string | null
          user_id: string | null
        }
        Insert: {
          checkout_id?: string | null
          coupon_id?: string | null
          created_at?: string
          discount_amount_ils?: number
          gift_card_id?: string | null
          guest_email?: string | null
          guest_name?: string | null
          guest_phone?: string | null
          id?: string
          notes?: string | null
          package_purchase_id?: string | null
          payment_status?: string
          price_ils?: number
          session_date: string
          session_time: string
          station_index?: number
          station_type?: string
          status?: string
          stripe_session_id?: string | null
          user_id?: string | null
        }
        Update: {
          checkout_id?: string | null
          coupon_id?: string | null
          created_at?: string
          discount_amount_ils?: number
          gift_card_id?: string | null
          guest_email?: string | null
          guest_name?: string | null
          guest_phone?: string | null
          id?: string
          notes?: string | null
          package_purchase_id?: string | null
          payment_status?: string
          price_ils?: number
          session_date?: string
          session_time?: string
          station_index?: number
          station_type?: string
          status?: string
          stripe_session_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bookings_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_gift_card_id_fkey"
            columns: ["gift_card_id"]
            isOneToOne: false
            referencedRelation: "gift_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_package_purchase_id_fkey"
            columns: ["package_purchase_id"]
            isOneToOne: false
            referencedRelation: "package_purchases"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_conversations: {
        Row: {
          created_at: string
          id: string
          session_id: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          session_id: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          session_id?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          role: string
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          role: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "chat_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      coupon_redemptions: {
        Row: {
          checkout_id: string | null
          coupon_id: string
          customer_email: string | null
          customer_phone: string | null
          id: string
          redeemed_at: string
          user_id: string | null
        }
        Insert: {
          checkout_id?: string | null
          coupon_id: string
          customer_email?: string | null
          customer_phone?: string | null
          id?: string
          redeemed_at?: string
          user_id?: string | null
        }
        Update: {
          checkout_id?: string | null
          coupon_id?: string
          customer_email?: string | null
          customer_phone?: string | null
          id?: string
          redeemed_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "coupon_redemptions_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
        ]
      }
      coupons: {
        Row: {
          active: boolean
          code: string
          created_at: string
          discount_percent: number
          expires_at: string | null
          id: string
          max_uses: number | null
          one_per_customer: boolean
          updated_at: string
          used_count: number
        }
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          discount_percent: number
          expires_at?: string | null
          id?: string
          max_uses?: number | null
          one_per_customer?: boolean
          updated_at?: string
          used_count?: number
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          discount_percent?: number
          expires_at?: string | null
          id?: string
          max_uses?: number | null
          one_per_customer?: boolean
          updated_at?: string
          used_count?: number
        }
        Relationships: []
      }
      gift_card_redemptions: {
        Row: {
          gift_card_id: string
          id: string
          package_purchase_id: string | null
          recipient_email: string | null
          recipient_name: string | null
          recipient_phone: string | null
          redeemed_at: string
          user_id: string | null
        }
        Insert: {
          gift_card_id: string
          id?: string
          package_purchase_id?: string | null
          recipient_email?: string | null
          recipient_name?: string | null
          recipient_phone?: string | null
          redeemed_at?: string
          user_id?: string | null
        }
        Update: {
          gift_card_id?: string
          id?: string
          package_purchase_id?: string | null
          recipient_email?: string | null
          recipient_name?: string | null
          recipient_phone?: string | null
          redeemed_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gift_card_redemptions_gift_card_id_fkey"
            columns: ["gift_card_id"]
            isOneToOne: false
            referencedRelation: "gift_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gift_card_redemptions_package_purchase_id_fkey"
            columns: ["package_purchase_id"]
            isOneToOne: false
            referencedRelation: "package_purchases"
            referencedColumns: ["id"]
          },
        ]
      }
      gift_cards: {
        Row: {
          amount_paid_ils: number
          buyer_email: string | null
          buyer_name: string
          buyer_phone: string | null
          buyer_user_id: string | null
          checkout_id: string | null
          code: string
          created_at: string
          expires_at: string | null
          id: string
          package_id: string | null
          package_snapshot: Json
          payment_status: string
          personal_message: string | null
          recipient_email: string | null
          recipient_name: string | null
          recipient_phone: string | null
          redeemed_at: string | null
          redeemed_by_user_id: string | null
          redeemed_into_package_purchase_id: string | null
          sessions_remaining: number
          sessions_total: number
          status: string
          updated_at: string
        }
        Insert: {
          amount_paid_ils: number
          buyer_email?: string | null
          buyer_name: string
          buyer_phone?: string | null
          buyer_user_id?: string | null
          checkout_id?: string | null
          code: string
          created_at?: string
          expires_at?: string | null
          id?: string
          package_id?: string | null
          package_snapshot: Json
          payment_status?: string
          personal_message?: string | null
          recipient_email?: string | null
          recipient_name?: string | null
          recipient_phone?: string | null
          redeemed_at?: string | null
          redeemed_by_user_id?: string | null
          redeemed_into_package_purchase_id?: string | null
          sessions_remaining: number
          sessions_total: number
          status?: string
          updated_at?: string
        }
        Update: {
          amount_paid_ils?: number
          buyer_email?: string | null
          buyer_name?: string
          buyer_phone?: string | null
          buyer_user_id?: string | null
          checkout_id?: string | null
          code?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          package_id?: string | null
          package_snapshot?: Json
          payment_status?: string
          personal_message?: string | null
          recipient_email?: string | null
          recipient_name?: string | null
          recipient_phone?: string | null
          redeemed_at?: string | null
          redeemed_by_user_id?: string | null
          redeemed_into_package_purchase_id?: string | null
          sessions_remaining?: number
          sessions_total?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gift_cards_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gift_cards_redeemed_into_package_purchase_id_fkey"
            columns: ["redeemed_into_package_purchase_id"]
            isOneToOne: false
            referencedRelation: "package_purchases"
            referencedColumns: ["id"]
          },
        ]
      }
      newsletter_campaigns: {
        Row: {
          body_html: string
          body_text: string | null
          created_at: string
          id: string
          recipients_failed: number
          recipients_sent: number
          recipients_total: number
          scheduled_for: string | null
          sent_at: string | null
          status: string
          subject: string
          updated_at: string
        }
        Insert: {
          body_html: string
          body_text?: string | null
          created_at?: string
          id?: string
          recipients_failed?: number
          recipients_sent?: number
          recipients_total?: number
          scheduled_for?: string | null
          sent_at?: string | null
          status?: string
          subject: string
          updated_at?: string
        }
        Update: {
          body_html?: string
          body_text?: string | null
          created_at?: string
          id?: string
          recipients_failed?: number
          recipients_sent?: number
          recipients_total?: number
          scheduled_for?: string | null
          sent_at?: string | null
          status?: string
          subject?: string
          updated_at?: string
        }
        Relationships: []
      }
      newsletter_subscribers: {
        Row: {
          created_at: string
          email: string
          full_name: string | null
          id: string
          source: string | null
          status: string
          subscribed_at: string
          unsubscribed_at: string | null
        }
        Insert: {
          created_at?: string
          email: string
          full_name?: string | null
          id?: string
          source?: string | null
          status?: string
          subscribed_at?: string
          unsubscribed_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          source?: string | null
          status?: string
          subscribed_at?: string
          unsubscribed_at?: string | null
        }
        Relationships: []
      }
      package_purchases: {
        Row: {
          amount_paid_ils: number
          checkout_id: string | null
          created_at: string
          customer_email: string | null
          customer_name: string | null
          customer_phone: string | null
          id: string
          package_id: string
          sessions_total: number
          sessions_used: number
          status: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          amount_paid_ils: number
          checkout_id?: string | null
          created_at?: string
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          id?: string
          package_id: string
          sessions_total: number
          sessions_used?: number
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          amount_paid_ils?: number
          checkout_id?: string | null
          created_at?: string
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          id?: string
          package_id?: string
          sessions_total?: number
          sessions_used?: number
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "package_purchases_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
        ]
      }
      packages: {
        Row: {
          active: boolean
          created_at: string
          description: string | null
          display_order: number
          id: string
          name: string
          price_ils: number
          sessions_count: number
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          name: string
          price_ils: number
          sessions_count: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          name?: string
          price_ils?: number
          sessions_count?: number
          updated_at?: string
        }
        Relationships: []
      }
      pending_checkouts: {
        Row: {
          amount_ils: number
          checkout_id: string
          coupon_id: string | null
          created_at: string
          discount_amount_ils: number
          expires_at: string
          gift_card_discount_ils: number
          gift_card_id: string | null
          gift_card_sessions_used: number
          guest_email: string | null
          guest_name: string | null
          guest_phone: string | null
          id: string
          items: Json
          notes: string | null
          status: string
          user_id: string | null
        }
        Insert: {
          amount_ils: number
          checkout_id: string
          coupon_id?: string | null
          created_at?: string
          discount_amount_ils?: number
          expires_at?: string
          gift_card_discount_ils?: number
          gift_card_id?: string | null
          gift_card_sessions_used?: number
          guest_email?: string | null
          guest_name?: string | null
          guest_phone?: string | null
          id?: string
          items: Json
          notes?: string | null
          status?: string
          user_id?: string | null
        }
        Update: {
          amount_ils?: number
          checkout_id?: string
          coupon_id?: string | null
          created_at?: string
          discount_amount_ils?: number
          expires_at?: string
          gift_card_discount_ils?: number
          gift_card_id?: string | null
          gift_card_sessions_used?: number
          guest_email?: string | null
          guest_name?: string | null
          guest_phone?: string | null
          id?: string
          items?: Json
          notes?: string | null
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pending_checkouts_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pending_checkouts_gift_card_id_fkey"
            columns: ["gift_card_id"]
            isOneToOne: false
            referencedRelation: "gift_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          key: string
          updated_at: string
          value: Json
        }
        Insert: {
          key: string
          updated_at?: string
          value: Json
        }
        Update: {
          key?: string
          updated_at?: string
          value?: Json
        }
        Relationships: []
      }
    }
    Views: {
      booked_slots_public: {
        Row: {
          id: string | null
          payment_status: string | null
          session_date: string | null
          session_time: string | null
          station_index: number | null
          station_type: string | null
          status: string | null
        }
        Insert: {
          id?: string | null
          payment_status?: string | null
          session_date?: string | null
          session_time?: string | null
          station_index?: number | null
          station_type?: string | null
          status?: string | null
        }
        Update: {
          id?: string | null
          payment_status?: string | null
          session_date?: string | null
          session_time?: string | null
          station_index?: number | null
          station_type?: string | null
          status?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      get_booked_slots: {
        Args: { p_date: string }
        Returns: {
          payment_status: string
          session_date: string
          session_time: string
          station_index: number
          station_type: string
          status: string
        }[]
      }
      get_chat_messages_by_session: {
        Args: { p_session_id: string }
        Returns: {
          content: string
          created_at: string
          id: string
          role: string
        }[]
      }
      get_payment_status: {
        Args: { p_checkout_id: string }
        Returns: {
          paid: boolean
        }[]
      }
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
    Enums: {},
  },
} as const
