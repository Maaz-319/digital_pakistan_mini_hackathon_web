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
    PostgrestVersion: "17.2"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          entity: string
          entity_id: string | null
          id: number
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity: string
          entity_id?: string | null
          id?: never
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity?: string
          entity_id?: string | null
          id?: never
        }
        Relationships: []
      }
      buyer_requirements: {
        Row: {
          created_at: string
          crop_code: string
          delivery_location_code: string
          delivery_mode: Database["public"]["Enums"]["delivery_mode"]
          display_unit: Database["public"]["Enums"]["quantity_unit"]
          id: string
          is_sample: boolean
          max_distance_km: number | null
          min_grade: Database["public"]["Enums"]["quality_grade"]
          min_lot_kg: number
          needed_from: string
          notes: string | null
          offered_price_per_kg: number
          organization_id: string
          purchase_deadline: string
          quantity_committed_kg: number
          quantity_remaining_kg: number | null
          quantity_required_kg: number
          status: Database["public"]["Enums"]["requirement_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          crop_code: string
          delivery_location_code: string
          delivery_mode?: Database["public"]["Enums"]["delivery_mode"]
          display_unit?: Database["public"]["Enums"]["quantity_unit"]
          id?: string
          is_sample?: boolean
          max_distance_km?: number | null
          min_grade: Database["public"]["Enums"]["quality_grade"]
          min_lot_kg?: number
          needed_from: string
          notes?: string | null
          offered_price_per_kg: number
          organization_id: string
          purchase_deadline: string
          quantity_committed_kg?: number
          quantity_remaining_kg?: never
          quantity_required_kg: number
          status?: Database["public"]["Enums"]["requirement_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          crop_code?: string
          delivery_location_code?: string
          delivery_mode?: Database["public"]["Enums"]["delivery_mode"]
          display_unit?: Database["public"]["Enums"]["quantity_unit"]
          id?: string
          is_sample?: boolean
          max_distance_km?: number | null
          min_grade?: Database["public"]["Enums"]["quality_grade"]
          min_lot_kg?: number
          needed_from?: string
          notes?: string | null
          offered_price_per_kg?: number
          organization_id?: string
          purchase_deadline?: string
          quantity_committed_kg?: number
          quantity_remaining_kg?: never
          quantity_required_kg?: number
          status?: Database["public"]["Enums"]["requirement_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "buyer_requirements_crop_code_fkey"
            columns: ["crop_code"]
            isOneToOne: false
            referencedRelation: "crops"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "buyer_requirements_delivery_location_code_fkey"
            columns: ["delivery_location_code"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "buyer_requirements_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      crops: {
        Row: {
          code: string
          is_active: boolean
          max_days_unstored: number
          name_en: string
          name_roman: string
          name_ur: string
          preferred_storage: Database["public"]["Enums"]["storage_type"]
          storage_loss_pct_per_day: number
          transit_loss_pct_per_day: number
        }
        ComputedFields: never
        Insert: {
          code: string
          is_active?: boolean
          max_days_unstored: number
          name_en: string
          name_roman: string
          name_ur: string
          preferred_storage: Database["public"]["Enums"]["storage_type"]
          storage_loss_pct_per_day: number
          transit_loss_pct_per_day: number
        }
        Update: {
          code?: string
          is_active?: boolean
          max_days_unstored?: number
          name_en?: string
          name_roman?: string
          name_ur?: string
          preferred_storage?: Database["public"]["Enums"]["storage_type"]
          storage_loss_pct_per_day?: number
          transit_loss_pct_per_day?: number
        }
        Relationships: []
      }
      farmers: {
        Row: {
          archived_at: string | null
          created_at: string
          full_name: string
          id: string
          is_sample: boolean
          notes: string | null
          organization_id: string
          phone: string | null
          preferred_locale: Database["public"]["Enums"]["app_locale"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          created_at?: string
          full_name: string
          id?: string
          is_sample?: boolean
          notes?: string | null
          organization_id: string
          phone?: string | null
          preferred_locale?: Database["public"]["Enums"]["app_locale"]
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          full_name?: string
          id?: string
          is_sample?: boolean
          notes?: string | null
          organization_id?: string
          phone?: string | null
          preferred_locale?: Database["public"]["Enums"]["app_locale"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "farmers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      farms: {
        Row: {
          archived_at: string | null
          area_acres: number | null
          created_at: string
          farmer_id: string
          id: string
          location_code: string
          organization_id: string
          updated_at: string
          village: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          area_acres?: number | null
          created_at?: string
          farmer_id: string
          id?: string
          location_code: string
          organization_id: string
          updated_at?: string
          village?: string | null
        }
        Update: {
          archived_at?: string | null
          area_acres?: number | null
          created_at?: string
          farmer_id?: string
          id?: string
          location_code?: string
          organization_id?: string
          updated_at?: string
          village?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "farms_farmer_id_organization_id_fkey"
            columns: ["farmer_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "farmers"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "farms_location_code_fkey"
            columns: ["location_code"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["code"]
          },
        ]
      }
      harvest_lot_private: {
        Row: {
          farm_id: string
          farmer_id: string
          lot_id: string
          min_price_per_kg: number | null
          notes: string | null
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          farm_id: string
          farmer_id: string
          lot_id: string
          min_price_per_kg?: number | null
          notes?: string | null
          organization_id: string
        }
        Update: {
          farm_id?: string
          farmer_id?: string
          lot_id?: string
          min_price_per_kg?: number | null
          notes?: string | null
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "harvest_lot_private_farm_id_farmer_id_organization_id_fkey"
            columns: ["farm_id", "farmer_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "farms"
            referencedColumns: ["id", "farmer_id", "organization_id"]
          },
          {
            foreignKeyName: "harvest_lot_private_lot_id_organization_id_fkey"
            columns: ["lot_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "harvest_lots"
            referencedColumns: ["id", "organization_id"]
          },
        ]
      }
      harvest_lots: {
        Row: {
          created_at: string
          crop_code: string
          display_unit: Database["public"]["Enums"]["quantity_unit"]
          grade: Database["public"]["Enums"]["quality_grade"]
          harvest_date: string
          id: string
          is_sample: boolean
          location_code: string
          organization_id: string
          quantity_available_kg: number | null
          quantity_committed_kg: number
          quantity_total_kg: number
          status: Database["public"]["Enums"]["lot_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          crop_code: string
          display_unit?: Database["public"]["Enums"]["quantity_unit"]
          grade: Database["public"]["Enums"]["quality_grade"]
          harvest_date: string
          id?: string
          is_sample?: boolean
          location_code: string
          organization_id: string
          quantity_available_kg?: never
          quantity_committed_kg?: number
          quantity_total_kg: number
          status?: Database["public"]["Enums"]["lot_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          crop_code?: string
          display_unit?: Database["public"]["Enums"]["quantity_unit"]
          grade?: Database["public"]["Enums"]["quality_grade"]
          harvest_date?: string
          id?: string
          is_sample?: boolean
          location_code?: string
          organization_id?: string
          quantity_available_kg?: never
          quantity_committed_kg?: number
          quantity_total_kg?: number
          status?: Database["public"]["Enums"]["lot_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "harvest_lots_crop_code_fkey"
            columns: ["crop_code"]
            isOneToOne: false
            referencedRelation: "crops"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "harvest_lots_location_code_fkey"
            columns: ["location_code"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "harvest_lots_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      locations: {
        Row: {
          code: string
          is_active: boolean
          latitude: number
          longitude: number
          name_en: string
          name_roman: string
          name_ur: string
          province: string
        }
        ComputedFields: never
        Insert: {
          code: string
          is_active?: boolean
          latitude: number
          longitude: number
          name_en: string
          name_roman: string
          name_ur: string
          province?: string
        }
        Update: {
          code?: string
          is_active?: boolean
          latitude?: number
          longitude?: number
          name_en?: string
          name_roman?: string
          name_ur?: string
          province?: string
        }
        Relationships: []
      }
      match_events: {
        Row: {
          actor_id: string | null
          actor_role: Database["public"]["Enums"]["user_role"] | null
          created_at: string
          event: string
          id: number
          match_id: string
          price_per_kg: number | null
          quantity_kg: number | null
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          actor_role?: Database["public"]["Enums"]["user_role"] | null
          created_at?: string
          event: string
          id?: never
          match_id: string
          price_per_kg?: number | null
          quantity_kg?: number | null
          reason?: string | null
        }
        Update: {
          actor_id?: string | null
          actor_role?: Database["public"]["Enums"]["user_role"] | null
          created_at?: string
          event?: string
          id?: never
          match_id?: string
          price_per_kg?: number | null
          quantity_kg?: number | null
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "match_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_events_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      match_feedback: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          match_id: string
          organization_id: string
          rating: number
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          match_id: string
          organization_id: string
          rating: number
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          match_id?: string
          organization_id?: string
          rating?: number
        }
        Relationships: [
          {
            foreignKeyName: "match_feedback_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_feedback_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      match_private: {
        Row: {
          agent_org_id: string
          confirmed_other_cost: number | null
          confirmed_storage_cost: number | null
          confirmed_transport_cost: number | null
          consent_method: Database["public"]["Enums"]["consent_method"] | null
          consent_note: string | null
          consent_recorded_at: string | null
          consent_recorded_by: string | null
          engine_version: string | null
          estimate: Json | null
          match_id: string
        }
        ComputedFields: never
        Insert: {
          agent_org_id: string
          confirmed_other_cost?: number | null
          confirmed_storage_cost?: number | null
          confirmed_transport_cost?: number | null
          consent_method?: Database["public"]["Enums"]["consent_method"] | null
          consent_note?: string | null
          consent_recorded_at?: string | null
          consent_recorded_by?: string | null
          engine_version?: string | null
          estimate?: Json | null
          match_id: string
        }
        Update: {
          agent_org_id?: string
          confirmed_other_cost?: number | null
          confirmed_storage_cost?: number | null
          confirmed_transport_cost?: number | null
          consent_method?: Database["public"]["Enums"]["consent_method"] | null
          consent_note?: string | null
          consent_recorded_at?: string | null
          consent_recorded_by?: string | null
          engine_version?: string | null
          estimate?: Json | null
          match_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_private_agent_org_id_fkey"
            columns: ["agent_org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_private_consent_recorded_by_fkey"
            columns: ["consent_recorded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_private_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: true
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      matches: {
        Row: {
          agent_org_id: string
          buyer_decision: Database["public"]["Enums"]["decision"]
          buyer_org_id: string
          completed_at: string | null
          confirmed_at: string | null
          created_at: string
          delivered_kg: number | null
          farmer_decision: Database["public"]["Enums"]["decision"]
          id: string
          initiated_by: Database["public"]["Enums"]["user_role"]
          lot_id: string
          price_per_kg: number
          quantity_kg: number
          requirement_id: string
          status: Database["public"]["Enums"]["match_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agent_org_id: string
          buyer_decision?: Database["public"]["Enums"]["decision"]
          buyer_org_id: string
          completed_at?: string | null
          confirmed_at?: string | null
          created_at?: string
          delivered_kg?: number | null
          farmer_decision?: Database["public"]["Enums"]["decision"]
          id?: string
          initiated_by: Database["public"]["Enums"]["user_role"]
          lot_id: string
          price_per_kg: number
          quantity_kg: number
          requirement_id: string
          status?: Database["public"]["Enums"]["match_status"]
          updated_at?: string
        }
        Update: {
          agent_org_id?: string
          buyer_decision?: Database["public"]["Enums"]["decision"]
          buyer_org_id?: string
          completed_at?: string | null
          confirmed_at?: string | null
          created_at?: string
          delivered_kg?: number | null
          farmer_decision?: Database["public"]["Enums"]["decision"]
          id?: string
          initiated_by?: Database["public"]["Enums"]["user_role"]
          lot_id?: string
          price_per_kg?: number
          quantity_kg?: number
          requirement_id?: string
          status?: Database["public"]["Enums"]["match_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "matches_agent_org_id_fkey"
            columns: ["agent_org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_buyer_org_id_fkey"
            columns: ["buyer_org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_lot_id_fkey"
            columns: ["lot_id"]
            isOneToOne: false
            referencedRelation: "harvest_lots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_requirement_id_fkey"
            columns: ["requirement_id"]
            isOneToOne: false
            referencedRelation: "buyer_requirements"
            referencedColumns: ["id"]
          },
        ]
      }
      matching_assumptions: {
        Row: {
          average_speed_kmh: number
          commission_pct: number
          fallback_rate_per_tonne_km: number
          handling_cost_per_kg: number
          id: number
          max_loss_pct: number
          min_haul_km: number
          road_factor: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          average_speed_kmh?: number
          commission_pct?: number
          fallback_rate_per_tonne_km?: number
          handling_cost_per_kg?: number
          id?: number
          max_loss_pct?: number
          min_haul_km?: number
          road_factor?: number
          updated_at?: string
        }
        Update: {
          average_speed_kmh?: number
          commission_pct?: number
          fallback_rate_per_tonne_km?: number
          handling_cost_per_kg?: number
          id?: number
          max_loss_pct?: number
          min_haul_km?: number
          road_factor?: number
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          code: string
          created_at: string
          href: string | null
          id: string
          params: NonNullable<Json>
          read_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          href?: string | null
          id?: string
          params?: NonNullable<Json>
          read_at?: string | null
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          href?: string | null
          id?: string
          params?: NonNullable<Json>
          read_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          contact_phone: string | null
          created_at: string
          id: string
          is_sample: boolean
          kind: Database["public"]["Enums"]["user_role"]
          location_code: string | null
          name: string
          status: Database["public"]["Enums"]["org_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contact_phone?: string | null
          created_at?: string
          id?: string
          is_sample?: boolean
          kind: Database["public"]["Enums"]["user_role"]
          location_code?: string | null
          name: string
          status?: Database["public"]["Enums"]["org_status"]
          updated_at?: string
        }
        Update: {
          contact_phone?: string | null
          created_at?: string
          id?: string
          is_sample?: boolean
          kind?: Database["public"]["Enums"]["user_role"]
          location_code?: string | null
          name?: string
          status?: Database["public"]["Enums"]["org_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organizations_location_code_fkey"
            columns: ["location_code"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["code"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string
          id: string
          organization_id: string
          phone: string | null
          preferred_locale: Database["public"]["Enums"]["app_locale"]
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name: string
          id: string
          organization_id: string
          phone?: string | null
          preferred_locale?: Database["public"]["Enums"]["app_locale"]
          role: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          organization_id?: string
          phone?: string | null
          preferred_locale?: Database["public"]["Enums"]["app_locale"]
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      shipment_assignments: {
        Row: {
          assigned_by: string | null
          created_at: string
          ended_at: string | null
          ended_reason: string | null
          id: string
          is_active: boolean
          pickup_date: string
          registration_number: string
          shipment_id: string
          transport_org_id: string
          vehicle_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_by?: string | null
          created_at?: string
          ended_at?: string | null
          ended_reason?: string | null
          id?: string
          is_active?: boolean
          pickup_date: string
          registration_number: string
          shipment_id: string
          transport_org_id: string
          vehicle_id: string
        }
        Update: {
          assigned_by?: string | null
          created_at?: string
          ended_at?: string | null
          ended_reason?: string | null
          id?: string
          is_active?: boolean
          pickup_date?: string
          registration_number?: string
          shipment_id?: string
          transport_org_id?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shipment_assignments_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipment_assignments_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipment_assignments_transport_org_id_fkey"
            columns: ["transport_org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipment_assignments_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      shipment_events: {
        Row: {
          actor_id: string | null
          created_at: string
          from_status: Database["public"]["Enums"]["shipment_status"] | null
          id: number
          note: string | null
          shipment_id: string
          to_status: Database["public"]["Enums"]["shipment_status"]
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["shipment_status"] | null
          id?: never
          note?: string | null
          shipment_id: string
          to_status: Database["public"]["Enums"]["shipment_status"]
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["shipment_status"] | null
          id?: never
          note?: string | null
          shipment_id?: string
          to_status?: Database["public"]["Enums"]["shipment_status"]
        }
        Relationships: [
          {
            foreignKeyName: "shipment_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipment_events_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
        ]
      }
      shipments: {
        Row: {
          agent_org_id: string
          allocation_id: string | null
          assigned_at: string | null
          buyer_org_id: string | null
          cancelled_at: string | null
          created_at: string
          crop_code: string
          delivered_at: string | null
          delivered_kg: number | null
          departed_at: string | null
          destination_code: string
          id: string
          leg: Database["public"]["Enums"]["shipment_leg"]
          lot_id: string
          match_id: string | null
          origin_code: string
          pickup_date: string
          quantity_kg: number
          status: Database["public"]["Enums"]["shipment_status"]
          transport_org_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agent_org_id: string
          allocation_id?: string | null
          assigned_at?: string | null
          buyer_org_id?: string | null
          cancelled_at?: string | null
          created_at?: string
          crop_code: string
          delivered_at?: string | null
          delivered_kg?: number | null
          departed_at?: string | null
          destination_code: string
          id?: string
          leg?: Database["public"]["Enums"]["shipment_leg"]
          lot_id: string
          match_id?: string | null
          origin_code: string
          pickup_date: string
          quantity_kg: number
          status?: Database["public"]["Enums"]["shipment_status"]
          transport_org_id?: string | null
          updated_at?: string
        }
        Update: {
          agent_org_id?: string
          allocation_id?: string | null
          assigned_at?: string | null
          buyer_org_id?: string | null
          cancelled_at?: string | null
          created_at?: string
          crop_code?: string
          delivered_at?: string | null
          delivered_kg?: number | null
          departed_at?: string | null
          destination_code?: string
          id?: string
          leg?: Database["public"]["Enums"]["shipment_leg"]
          lot_id?: string
          match_id?: string | null
          origin_code?: string
          pickup_date?: string
          quantity_kg?: number
          status?: Database["public"]["Enums"]["shipment_status"]
          transport_org_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shipments_agent_org_id_fkey"
            columns: ["agent_org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipments_allocation_id_fkey"
            columns: ["allocation_id"]
            isOneToOne: false
            referencedRelation: "storage_allocations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipments_buyer_org_id_fkey"
            columns: ["buyer_org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipments_crop_code_fkey"
            columns: ["crop_code"]
            isOneToOne: false
            referencedRelation: "crops"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "shipments_destination_code_fkey"
            columns: ["destination_code"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "shipments_lot_id_fkey"
            columns: ["lot_id"]
            isOneToOne: false
            referencedRelation: "harvest_lots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipments_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipments_origin_code_fkey"
            columns: ["origin_code"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "shipments_transport_org_id_fkey"
            columns: ["transport_org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      storage_allocations: {
        Row: {
          agent_org_id: string
          created_at: string
          crop_code: string
          decided_at: string | null
          end_date: string
          facility_id: string
          id: string
          lot_id: string
          match_id: string | null
          quantity_kg: number
          rate_per_kg_day: number
          released_at: string | null
          start_date: string
          status: Database["public"]["Enums"]["allocation_status"]
          storage_org_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agent_org_id: string
          created_at?: string
          crop_code: string
          decided_at?: string | null
          end_date: string
          facility_id: string
          id?: string
          lot_id: string
          match_id?: string | null
          quantity_kg: number
          rate_per_kg_day: number
          released_at?: string | null
          start_date: string
          status?: Database["public"]["Enums"]["allocation_status"]
          storage_org_id: string
          updated_at?: string
        }
        Update: {
          agent_org_id?: string
          created_at?: string
          crop_code?: string
          decided_at?: string | null
          end_date?: string
          facility_id?: string
          id?: string
          lot_id?: string
          match_id?: string | null
          quantity_kg?: number
          rate_per_kg_day?: number
          released_at?: string | null
          start_date?: string
          status?: Database["public"]["Enums"]["allocation_status"]
          storage_org_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "storage_allocations_agent_org_id_fkey"
            columns: ["agent_org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "storage_allocations_crop_code_fkey"
            columns: ["crop_code"]
            isOneToOne: false
            referencedRelation: "crops"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "storage_allocations_facility_id_fkey"
            columns: ["facility_id"]
            isOneToOne: false
            referencedRelation: "storage_facilities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "storage_allocations_lot_id_fkey"
            columns: ["lot_id"]
            isOneToOne: false
            referencedRelation: "harvest_lots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "storage_allocations_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "storage_allocations_storage_org_id_fkey"
            columns: ["storage_org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      storage_facilities: {
        Row: {
          capacity_available_kg: number | null
          capacity_external_kg: number
          capacity_reserved_kg: number
          capacity_total_kg: number
          contact_phone: string | null
          created_at: string
          id: string
          is_sample: boolean
          location_code: string
          name: string
          organization_id: string
          rate_per_kg_day: number
          status: Database["public"]["Enums"]["facility_status"]
          storage_type: Database["public"]["Enums"]["storage_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          capacity_available_kg?: never
          capacity_external_kg?: number
          capacity_reserved_kg?: number
          capacity_total_kg: number
          contact_phone?: string | null
          created_at?: string
          id?: string
          is_sample?: boolean
          location_code: string
          name: string
          organization_id: string
          rate_per_kg_day: number
          status?: Database["public"]["Enums"]["facility_status"]
          storage_type: Database["public"]["Enums"]["storage_type"]
          updated_at?: string
        }
        Update: {
          capacity_available_kg?: never
          capacity_external_kg?: number
          capacity_reserved_kg?: number
          capacity_total_kg?: number
          contact_phone?: string | null
          created_at?: string
          id?: string
          is_sample?: boolean
          location_code?: string
          name?: string
          organization_id?: string
          rate_per_kg_day?: number
          status?: Database["public"]["Enums"]["facility_status"]
          storage_type?: Database["public"]["Enums"]["storage_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "storage_facilities_location_code_fkey"
            columns: ["location_code"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "storage_facilities_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      storage_facility_crops: {
        Row: {
          crop_code: string
          facility_id: string
        }
        ComputedFields: never
        Insert: {
          crop_code: string
          facility_id: string
        }
        Update: {
          crop_code?: string
          facility_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "storage_facility_crops_crop_code_fkey"
            columns: ["crop_code"]
            isOneToOne: false
            referencedRelation: "crops"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "storage_facility_crops_facility_id_fkey"
            columns: ["facility_id"]
            isOneToOne: false
            referencedRelation: "storage_facilities"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicles: {
        Row: {
          base_charge: number
          base_location_code: string
          capacity_kg: number
          created_at: string
          id: string
          is_refrigerated: boolean
          is_sample: boolean
          organization_id: string
          rate_per_km: number
          registration_number: string
          status: Database["public"]["Enums"]["vehicle_status"]
          updated_at: string
          vehicle_type: Database["public"]["Enums"]["vehicle_type"]
        }
        ComputedFields: never
        Insert: {
          base_charge?: number
          base_location_code: string
          capacity_kg: number
          created_at?: string
          id?: string
          is_refrigerated?: boolean
          is_sample?: boolean
          organization_id: string
          rate_per_km: number
          registration_number: string
          status?: Database["public"]["Enums"]["vehicle_status"]
          updated_at?: string
          vehicle_type: Database["public"]["Enums"]["vehicle_type"]
        }
        Update: {
          base_charge?: number
          base_location_code?: string
          capacity_kg?: number
          created_at?: string
          id?: string
          is_refrigerated?: boolean
          is_sample?: boolean
          organization_id?: string
          rate_per_km?: number
          registration_number?: string
          status?: Database["public"]["Enums"]["vehicle_status"]
          updated_at?: string
          vehicle_type?: Database["public"]["Enums"]["vehicle_type"]
        }
        Relationships: [
          {
            foreignKeyName: "vehicles_base_location_code_fkey"
            columns: ["base_location_code"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "vehicles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      advance_shipment: {
        Args: {
          p_delivered_kg: number
          p_note: string
          p_shipment_id: string
          p_to: Database["public"]["Enums"]["shipment_status"]
        }
        Returns: undefined
      }
      assign_vehicle: {
        Args: { p_shipment_id: string; p_vehicle_id: string }
        Returns: undefined
      }
      cancel_match: {
        Args: { p_match_id: string; p_reason: string }
        Returns: undefined
      }
      cancel_shipment: {
        Args: { p_reason: string; p_shipment_id: string }
        Returns: undefined
      }
      complete_match: {
        Args: {
          p_collected_kg: number
          p_match_id: string
          p_other_cost: number
          p_storage_cost: number
          p_transport_cost: number
        }
        Returns: undefined
      }
      counter_offer: {
        Args: {
          p_engine_version: string
          p_estimate: Json
          p_match_id: string
          p_method: Database["public"]["Enums"]["consent_method"]
          p_note: string
          p_price_per_kg: number
          p_quantity_kg: number
        }
        Returns: undefined
      }
      create_match: {
        Args: {
          p_id: string
          p_lot_id: string
          p_price_per_kg: number
          p_quantity_kg: number
          p_requirement_id: string
        }
        Returns: string
      }
      create_shipment: {
        Args: {
          p_allocation_id: string
          p_id: string
          p_leg: Database["public"]["Enums"]["shipment_leg"]
          p_match_id: string
          p_pickup_date: string
          p_quantity_kg: number
        }
        Returns: string
      }
      fail_delivery: {
        Args: { p_match_id: string; p_reason: string }
        Returns: undefined
      }
      record_buyer_decision: {
        Args: {
          p_decision: Database["public"]["Enums"]["decision"]
          p_expected_price: number
          p_expected_quantity: number
          p_match_id: string
        }
        Returns: undefined
      }
      record_farmer_decision: {
        Args: {
          p_decision: Database["public"]["Enums"]["decision"]
          p_engine_version: string
          p_estimate: Json
          p_expected_price: number
          p_expected_quantity: number
          p_match_id: string
          p_method: Database["public"]["Enums"]["consent_method"]
          p_note: string
        }
        Returns: undefined
      }
      release_storage: { Args: { p_allocation_id: string }; Returns: undefined }
      request_storage: {
        Args: {
          p_end_date: string
          p_facility_id: string
          p_id: string
          p_lot_id: string
          p_match_id: string
          p_quantity_kg: number
          p_start_date: string
        }
        Returns: string
      }
      respond_to_storage: {
        Args: {
          p_allocation_id: string
          p_decision: Database["public"]["Enums"]["decision"]
        }
        Returns: undefined
      }
      save_harvest_lot: {
        Args: {
          p_crop_code: string
          p_display_unit: Database["public"]["Enums"]["quantity_unit"]
          p_farm_id: string
          p_grade: Database["public"]["Enums"]["quality_grade"]
          p_harvest_date: string
          p_id: string
          p_min_price_per_kg: number
          p_notes: string
          p_quantity_kg: number
          p_status: Database["public"]["Enums"]["lot_status"]
        }
        Returns: string
      }
      set_organization_status: {
        Args: {
          p_org_id: string
          p_status: Database["public"]["Enums"]["org_status"]
        }
        Returns: undefined
      }
      unassign_vehicle: {
        Args: { p_reason: string; p_shipment_id: string }
        Returns: undefined
      }
    }
    Enums: {
      allocation_status:
        | "requested"
        | "approved"
        | "declined"
        | "released"
        | "cancelled"
      app_locale: "en" | "ur" | "ur-Latn"
      consent_method: "in_person" | "phone_call" | "voice_message"
      decision: "pending" | "accepted" | "declined"
      delivery_mode: "delivered" | "buyer_pickup"
      facility_status: "active" | "inactive"
      lot_status: "draft" | "available" | "withdrawn"
      match_status:
        | "proposed"
        | "confirmed"
        | "completed"
        | "declined"
        | "cancelled"
        | "delivery_failed"
      org_status: "pending" | "approved" | "suspended"
      quality_grade: "C" | "B" | "A"
      quantity_unit: "kg" | "maund" | "tonne"
      requirement_status: "open" | "paused" | "closed"
      shipment_leg: "farm_to_buyer" | "farm_to_storage" | "storage_to_buyer"
      shipment_status:
        | "pending"
        | "assigned"
        | "in_transit"
        | "delivered"
        | "cancelled"
      storage_type: "ambient" | "ventilated" | "cold"
      user_role:
        | "admin"
        | "agent"
        | "buyer"
        | "storage_provider"
        | "transport_provider"
      vehicle_status: "available" | "unavailable"
      vehicle_type:
        | "pickup"
        | "mini_truck"
        | "medium_truck"
        | "large_truck"
        | "trailer"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      allocation_status: [
        "requested",
        "approved",
        "declined",
        "released",
        "cancelled",
      ],
      app_locale: ["en", "ur", "ur-Latn"],
      consent_method: ["in_person", "phone_call", "voice_message"],
      decision: ["pending", "accepted", "declined"],
      delivery_mode: ["delivered", "buyer_pickup"],
      facility_status: ["active", "inactive"],
      lot_status: ["draft", "available", "withdrawn"],
      match_status: [
        "proposed",
        "confirmed",
        "completed",
        "declined",
        "cancelled",
        "delivery_failed",
      ],
      org_status: ["pending", "approved", "suspended"],
      quality_grade: ["C", "B", "A"],
      quantity_unit: ["kg", "maund", "tonne"],
      requirement_status: ["open", "paused", "closed"],
      shipment_leg: ["farm_to_buyer", "farm_to_storage", "storage_to_buyer"],
      shipment_status: [
        "pending",
        "assigned",
        "in_transit",
        "delivered",
        "cancelled",
      ],
      storage_type: ["ambient", "ventilated", "cold"],
      user_role: [
        "admin",
        "agent",
        "buyer",
        "storage_provider",
        "transport_provider",
      ],
      vehicle_status: ["available", "unavailable"],
      vehicle_type: [
        "pickup",
        "mini_truck",
        "medium_truck",
        "large_truck",
        "trailer",
      ],
    },
  },
} as const
