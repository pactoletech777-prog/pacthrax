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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      activation_codes: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          expires_at: string
          id: string
          note: string | null
          plan: string
          qr_token: string
          status: string
          updated_at: string
          used_at: string | null
          used_by: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          expires_at?: string
          id?: string
          note?: string | null
          plan?: string
          qr_token?: string
          status?: string
          updated_at?: string
          used_at?: string | null
          used_by?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string
          id?: string
          note?: string | null
          plan?: string
          qr_token?: string
          status?: string
          updated_at?: string
          used_at?: string | null
          used_by?: string | null
        }
        Relationships: []
      }
      activation_redeem_rate: {
        Row: {
          count: number
          user_id: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          count?: number
          user_id: string
          window_start: string
        }
        Update: {
          count?: number
          user_id?: string
          window_start?: string
        }
        Relationships: []
      }
      ads: {
        Row: {
          click_count: number
          created_at: string
          ends_at: string | null
          id: string
          is_active: boolean
          kind: Database["public"]["Enums"]["ad_kind"]
          link_url: string | null
          media_url: string
          orientation: Database["public"]["Enums"]["ad_orientation"]
          owner_id: string | null
          placement: Database["public"]["Enums"]["ad_placement"]
          priority: number
          starts_at: string | null
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          click_count?: number
          created_at?: string
          ends_at?: string | null
          id?: string
          is_active?: boolean
          kind: Database["public"]["Enums"]["ad_kind"]
          link_url?: string | null
          media_url: string
          orientation: Database["public"]["Enums"]["ad_orientation"]
          owner_id?: string | null
          placement?: Database["public"]["Enums"]["ad_placement"]
          priority?: number
          starts_at?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          click_count?: number
          created_at?: string
          ends_at?: string | null
          id?: string
          is_active?: boolean
          kind?: Database["public"]["Enums"]["ad_kind"]
          link_url?: string | null
          media_url?: string
          orientation?: Database["public"]["Enums"]["ad_orientation"]
          owner_id?: string | null
          placement?: Database["public"]["Enums"]["ad_placement"]
          priority?: number
          starts_at?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      banners: {
        Row: {
          click_count: number
          created_at: string
          ends_at: string | null
          id: string
          image_url: string
          is_active: boolean
          link_url: string | null
          starts_at: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          click_count?: number
          created_at?: string
          ends_at?: string | null
          id?: string
          image_url?: string
          is_active?: boolean
          link_url?: string | null
          starts_at?: string | null
          title?: string
          updated_at?: string
        }
        Update: {
          click_count?: number
          created_at?: string
          ends_at?: string | null
          id?: string
          image_url?: string
          is_active?: boolean
          link_url?: string | null
          starts_at?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      delivery_zones: {
        Row: {
          base_fee: number
          created_at: string
          id: string
          is_active: boolean
          max_distance_km: number
          per_km_fee: number
          seller_id: string
          updated_at: string
          zone_name: string
        }
        ComputedFields: never
        Insert: {
          base_fee?: number
          created_at?: string
          id?: string
          is_active?: boolean
          max_distance_km?: number
          per_km_fee?: number
          seller_id: string
          updated_at?: string
          zone_name: string
        }
        Update: {
          base_fee?: number
          created_at?: string
          id?: string
          is_active?: boolean
          max_distance_km?: number
          per_km_fee?: number
          seller_id?: string
          updated_at?: string
          zone_name?: string
        }
        Relationships: []
      }
      drivers: {
        Row: {
          access_token: string
          created_at: string
          id: string
          is_active: boolean
          name: string
          phone: string
          seller_id: string
          status: Database["public"]["Enums"]["driver_status"]
          total_deliveries: number
          updated_at: string
          vehicle_type: string
          zone: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          phone: string
          seller_id: string
          status?: Database["public"]["Enums"]["driver_status"]
          total_deliveries?: number
          updated_at?: string
          vehicle_type?: string
          zone?: string
        }
        Update: {
          access_token?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          phone?: string
          seller_id?: string
          status?: Database["public"]["Enums"]["driver_status"]
          total_deliveries?: number
          updated_at?: string
          vehicle_type?: string
          zone?: string
        }
        Relationships: []
      }
      error_logs: {
        Row: {
          app_version: string | null
          area: string
          created_at: string
          details: Json | null
          id: string
          message: string
          route: string | null
          severity: string
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          app_version?: string | null
          area: string
          created_at?: string
          details?: Json | null
          id?: string
          message: string
          route?: string | null
          severity?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          app_version?: string | null
          area?: string
          created_at?: string
          details?: Json | null
          id?: string
          message?: string
          route?: string | null
          severity?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      orders: {
        Row: {
          created_at: string
          customer_name: string | null
          customer_phone: string | null
          delivered_at: string | null
          delivery_address: string | null
          delivery_fee: number
          delivery_notes: string | null
          driver_id: string | null
          id: string
          product_id: string
          seller_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_name?: string | null
          customer_phone?: string | null
          delivered_at?: string | null
          delivery_address?: string | null
          delivery_fee?: number
          delivery_notes?: string | null
          driver_id?: string | null
          id?: string
          product_id: string
          seller_id: string
          status?: string
        }
        Update: {
          created_at?: string
          customer_name?: string | null
          customer_phone?: string | null
          delivered_at?: string | null
          delivery_address?: string | null
          delivery_fee?: number
          delivery_notes?: string | null
          driver_id?: string | null
          id?: string
          product_id?: string
          seller_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "orders_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "public_shops"
            referencedColumns: ["user_id"]
          },
        ]
      }
      payment_providers: {
        Row: {
          countries: string[]
          id: string
          is_enabled: boolean
          label: string
          methods: NonNullable<Json>
          mode: string
          payment_url: string | null
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          countries?: string[]
          id: string
          is_enabled?: boolean
          label: string
          methods?: NonNullable<Json>
          mode?: string
          payment_url?: string | null
          sort_order?: number
          updated_at?: string
        }
        Update: {
          countries?: string[]
          id?: string
          is_enabled?: boolean
          label?: string
          methods?: NonNullable<Json>
          mode?: string
          payment_url?: string | null
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      payment_transactions: {
        Row: {
          admin_note: string | null
          amount: number
          country: string
          created_at: string
          currency: string
          id: string
          method: string
          payer_phone: string | null
          product: string
          provider: string
          provider_response: Json | null
          reference: string | null
          status: Database["public"]["Enums"]["payment_tx_status"]
          updated_at: string
          user_id: string
          validated_at: string | null
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          amount: number
          country: string
          created_at?: string
          currency?: string
          id?: string
          method: string
          payer_phone?: string | null
          product: string
          provider: string
          provider_response?: Json | null
          reference?: string | null
          status?: Database["public"]["Enums"]["payment_tx_status"]
          updated_at?: string
          user_id: string
          validated_at?: string | null
        }
        Update: {
          admin_note?: string | null
          amount?: number
          country?: string
          created_at?: string
          currency?: string
          id?: string
          method?: string
          payer_phone?: string | null
          product?: string
          provider?: string
          provider_response?: Json | null
          reference?: string | null
          status?: Database["public"]["Enums"]["payment_tx_status"]
          updated_at?: string
          user_id?: string
          validated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_transactions_provider_fkey"
            columns: ["provider"]
            isOneToOne: false
            referencedRelation: "payment_providers"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean
          name: string
          price: number
          seller_id: string
          stock: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name: string
          price?: number
          seller_id: string
          stock?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string
          price?: number
          seller_id?: string
          stock?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "products_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "public_shops"
            referencedColumns: ["user_id"]
          },
        ]
      }
      profiles: {
        Row: {
          business_name: string
          category: string | null
          cover_url: string
          created_at: string
          description: string | null
          facebook_marketplace_url: string | null
          facebook_url: string | null
          id: string
          instagram_url: string | null
          is_premium: boolean
          logo_url: string | null
          messenger_url: string | null
          payment_admin_note: string | null
          payment_amount: number | null
          payment_operator: string | null
          payment_phone: string | null
          payment_plan: string | null
          payment_reference: string | null
          payment_status: string
          payment_submitted_at: string | null
          payment_validated_at: string | null
          phone: string
          plan: string | null
          plan_expires_at: string | null
          premium_until: string | null
          referral_code: string | null
          referral_points: number
          share_enabled_facebook: boolean
          share_enabled_facebook_marketplace: boolean
          share_enabled_instagram: boolean
          share_enabled_messenger: boolean
          share_enabled_telegram: boolean
          share_enabled_tiktok: boolean
          share_enabled_whatsapp: boolean
          share_message_template: string | null
          slug: string | null
          telegram_url: string | null
          tiktok_is_live: boolean
          tiktok_live_started_at: string | null
          tiktok_live_url: string | null
          tiktok_url: string | null
          tiktok_username: string | null
          updated_at: string
          user_id: string
          visibility_boost_until: string | null
          welcome_message: string
          whatsapp_number: string
        }
        ComputedFields: never
        Insert: {
          business_name?: string
          category?: string | null
          cover_url?: string
          created_at?: string
          description?: string | null
          facebook_marketplace_url?: string | null
          facebook_url?: string | null
          id?: string
          instagram_url?: string | null
          is_premium?: boolean
          logo_url?: string | null
          messenger_url?: string | null
          payment_admin_note?: string | null
          payment_amount?: number | null
          payment_operator?: string | null
          payment_phone?: string | null
          payment_plan?: string | null
          payment_reference?: string | null
          payment_status?: string
          payment_submitted_at?: string | null
          payment_validated_at?: string | null
          phone?: string
          plan?: string | null
          plan_expires_at?: string | null
          premium_until?: string | null
          referral_code?: string | null
          referral_points?: number
          share_enabled_facebook?: boolean
          share_enabled_facebook_marketplace?: boolean
          share_enabled_instagram?: boolean
          share_enabled_messenger?: boolean
          share_enabled_telegram?: boolean
          share_enabled_tiktok?: boolean
          share_enabled_whatsapp?: boolean
          share_message_template?: string | null
          slug?: string | null
          telegram_url?: string | null
          tiktok_is_live?: boolean
          tiktok_live_started_at?: string | null
          tiktok_live_url?: string | null
          tiktok_url?: string | null
          tiktok_username?: string | null
          updated_at?: string
          user_id: string
          visibility_boost_until?: string | null
          welcome_message?: string
          whatsapp_number?: string
        }
        Update: {
          business_name?: string
          category?: string | null
          cover_url?: string
          created_at?: string
          description?: string | null
          facebook_marketplace_url?: string | null
          facebook_url?: string | null
          id?: string
          instagram_url?: string | null
          is_premium?: boolean
          logo_url?: string | null
          messenger_url?: string | null
          payment_admin_note?: string | null
          payment_amount?: number | null
          payment_operator?: string | null
          payment_phone?: string | null
          payment_plan?: string | null
          payment_reference?: string | null
          payment_status?: string
          payment_submitted_at?: string | null
          payment_validated_at?: string | null
          phone?: string
          plan?: string | null
          plan_expires_at?: string | null
          premium_until?: string | null
          referral_code?: string | null
          referral_points?: number
          share_enabled_facebook?: boolean
          share_enabled_facebook_marketplace?: boolean
          share_enabled_instagram?: boolean
          share_enabled_messenger?: boolean
          share_enabled_telegram?: boolean
          share_enabled_tiktok?: boolean
          share_enabled_whatsapp?: boolean
          share_message_template?: string | null
          slug?: string | null
          telegram_url?: string | null
          tiktok_is_live?: boolean
          tiktok_live_started_at?: string | null
          tiktok_live_url?: string | null
          tiktok_url?: string | null
          tiktok_username?: string | null
          updated_at?: string
          user_id?: string
          visibility_boost_until?: string | null
          welcome_message?: string
          whatsapp_number?: string
        }
        Relationships: []
      }
      referral_click_rate: {
        Row: {
          count: number
          ip: unknown
          window_start: string
        }
        ComputedFields: never
        Insert: {
          count?: number
          ip: unknown
          window_start: string
        }
        Update: {
          count?: number
          ip?: unknown
          window_start?: string
        }
        Relationships: []
      }
      referral_phone_guard: {
        Row: {
          created_at: string
          phone: string
          referred_id: string
          referrer_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          phone: string
          referred_id: string
          referrer_id: string
        }
        Update: {
          created_at?: string
          phone?: string
          referred_id?: string
          referrer_id?: string
        }
        Relationships: []
      }
      referral_rewards: {
        Row: {
          amount: number
          created_at: string
          id: string
          kind: string
          points_spent: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          kind: string
          points_spent: number
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          kind?: string
          points_spent?: number
          user_id?: string
        }
        Relationships: []
      }
      referrals: {
        Row: {
          clicks: number
          code: string
          created_at: string
          id: string
          referred_id: string | null
          referrer_id: string
          rewarded_at: string | null
          signed_up_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          clicks?: number
          code: string
          created_at?: string
          id?: string
          referred_id?: string | null
          referrer_id: string
          rewarded_at?: string | null
          signed_up_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          clicks?: number
          code?: string
          created_at?: string
          id?: string
          referred_id?: string | null
          referrer_id?: string
          rewarded_at?: string | null
          signed_up_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          author_name: string
          author_phone_hash: string | null
          comment: string | null
          created_at: string
          id: string
          product_id: string
          rating: number
          shop_id: string
        }
        ComputedFields: never
        Insert: {
          author_name: string
          author_phone_hash?: string | null
          comment?: string | null
          created_at?: string
          id?: string
          product_id: string
          rating: number
          shop_id: string
        }
        Update: {
          author_name?: string
          author_phone_hash?: string | null
          comment?: string | null
          created_at?: string
          id?: string
          product_id?: string
          rating?: number
          shop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "public_shops"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      public_shops: {
        Row: {
          business_name: string | null
          category: string | null
          cover_url: string | null
          created_at: string | null
          description: string | null
          facebook_marketplace_url: string | null
          facebook_url: string | null
          id: string | null
          instagram_url: string | null
          is_premium: boolean | null
          logo_url: string | null
          messenger_url: string | null
          phone: string | null
          premium_until: string | null
          slug: string | null
          subscription_active: boolean | null
          telegram_url: string | null
          tiktok_is_live: boolean | null
          tiktok_live_started_at: string | null
          tiktok_live_url: string | null
          tiktok_url: string | null
          tiktok_username: string | null
          updated_at: string | null
          user_id: string | null
          visibility_boost_until: string | null
          welcome_message: string | null
          whatsapp_number: string | null
        }
        ComputedFields: never
        Insert: {
          business_name?: string | null
          category?: string | null
          cover_url?: string | null
          created_at?: string | null
          description?: string | null
          facebook_marketplace_url?: string | null
          facebook_url?: string | null
          id?: string | null
          instagram_url?: string | null
          is_premium?: boolean | null
          logo_url?: string | null
          messenger_url?: string | null
          phone?: string | null
          premium_until?: string | null
          slug?: string | null
          subscription_active?: never
          telegram_url?: string | null
          tiktok_is_live?: never
          tiktok_live_started_at?: string | null
          tiktok_live_url?: string | null
          tiktok_url?: string | null
          tiktok_username?: string | null
          updated_at?: string | null
          user_id?: string | null
          visibility_boost_until?: string | null
          welcome_message?: string | null
          whatsapp_number?: never
        }
        Update: {
          business_name?: string | null
          category?: string | null
          cover_url?: string | null
          created_at?: string | null
          description?: string | null
          facebook_marketplace_url?: string | null
          facebook_url?: string | null
          id?: string | null
          instagram_url?: string | null
          is_premium?: boolean | null
          logo_url?: string | null
          messenger_url?: string | null
          phone?: string | null
          premium_until?: string | null
          slug?: string | null
          subscription_active?: never
          telegram_url?: string | null
          tiktok_is_live?: never
          tiktok_live_started_at?: string | null
          tiktok_live_url?: string | null
          tiktok_url?: string | null
          tiktok_username?: string | null
          updated_at?: string | null
          user_id?: string | null
          visibility_boost_until?: string | null
          welcome_message?: string | null
          whatsapp_number?: never
        }
        Relationships: []
      }
      referral_leaderboard: {
        Row: {
          business_name: string | null
          referrals_count: number | null
          slug: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      claim_referral_reward: { Args: { _kind: string }; Returns: Json }
      create_payment_transaction: {
        Args: {
          _country: string
          _method: string
          _phone?: string
          _plan: string
          _provider: string
          _reference?: string
        }
        Returns: string
      }
      current_plan: { Args: { _user: string }; Returns: string }
      driver_get_profile: {
        Args: { _token: string }
        Returns: {
          id: string
          name: string
          status: Database["public"]["Enums"]["driver_status"]
          total_deliveries: number
          zone: string
        }[]
      }
      driver_list_orders: { Args: { _token: string }; Returns: Json }
      driver_update_order_status: {
        Args: { _order_id: string; _status: string; _token: string }
        Returns: undefined
      }
      generate_activation_codes: {
        Args: { _count: number; _days?: number; _note?: string; _plan?: string }
        Returns: {
          code: string
          created_at: string
          created_by: string | null
          expires_at: string
          id: string
          note: string | null
          plan: string
          qr_token: string
          status: string
          updated_at: string
          used_at: string | null
          used_by: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "activation_codes"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      generate_referral_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_driver_id_by_token: { Args: { _token: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      plan_duration_days: { Args: { _plan: string }; Returns: number }
      redeem_activation_code: { Args: { _code: string }; Returns: Json }
      revoke_activation_code: { Args: { _id: string }; Returns: undefined }
      seller_has_pro_entitlement: {
        Args: { _seller: string }
        Returns: boolean
      }
      set_payment_transaction_status: {
        Args: {
          _id: string
          _note?: string
          _provider_response?: Json
          _status: Database["public"]["Enums"]["payment_tx_status"]
        }
        Returns: undefined
      }
      submit_shop_payment: {
        Args: {
          _amount: number
          _operator: string
          _phone: string
          _plan?: string
          _reference: string
        }
        Returns: undefined
      }
      track_promo_click: {
        Args: { _id: string; _kind: string }
        Returns: undefined
      }
      track_referral_click: { Args: { _code: string }; Returns: undefined }
      validate_shop_payment: {
        Args: {
          _decision: string
          _note?: string
          _plan?: string
          _target_user: string
        }
        Returns: undefined
      }
    }
    Enums: {
      ad_kind: "image" | "video"
      ad_orientation: "portrait" | "landscape"
      ad_placement: "home" | "shop" | "both"
      app_role: "admin" | "user"
      driver_status: "available" | "busy" | "offline"
      payment_tx_status:
        | "PENDING"
        | "SUCCESS"
        | "FAILED"
        | "CANCELLED"
        | "EXPIRED"
        | "REFUNDED"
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
      ad_kind: ["image", "video"],
      ad_orientation: ["portrait", "landscape"],
      ad_placement: ["home", "shop", "both"],
      app_role: ["admin", "user"],
      driver_status: ["available", "busy", "offline"],
      payment_tx_status: [
        "PENDING",
        "SUCCESS",
        "FAILED",
        "CANCELLED",
        "EXPIRED",
        "REFUNDED",
      ],
    },
  },
} as const
