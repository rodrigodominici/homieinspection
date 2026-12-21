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
      additional_quotation_documents: {
        Row: {
          created_at: string
          created_by: string
          id: string
          kind: string
          order_id: string
          snapshot: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          kind: string
          order_id: string
          snapshot: NonNullable<Json>
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          kind?: string
          order_id?: string
          snapshot?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "additional_quotation_documents_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "additional_quotation_documents_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "additional_quotation_work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      additional_quotation_revisions: {
        Row: {
          before_snapshot: NonNullable<Json>
          created_at: string
          created_by: string
          decisions: Json | null
          id: string
          order_id: string
          proposed_snapshot: NonNullable<Json>
          reason: string
          status: string
          submitted_at: string | null
          submitter_name: string | null
          token: string
        }
        ComputedFields: never
        Insert: {
          before_snapshot: NonNullable<Json>
          created_at?: string
          created_by: string
          decisions?: Json | null
          id?: string
          order_id: string
          proposed_snapshot: NonNullable<Json>
          reason: string
          status?: string
          submitted_at?: string | null
          submitter_name?: string | null
          token?: string
        }
        Update: {
          before_snapshot?: NonNullable<Json>
          created_at?: string
          created_by?: string
          decisions?: Json | null
          id?: string
          order_id?: string
          proposed_snapshot?: NonNullable<Json>
          reason?: string
          status?: string
          submitted_at?: string | null
          submitter_name?: string | null
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "additional_quotation_revisions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "additional_quotation_revisions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "additional_quotation_work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      additional_quotation_versions: {
        Row: {
          created_at: string
          decisions: Json | null
          draft_revision: number
          id: string
          owner_token: string
          published_by: string
          quotation_id: string
          snapshot: NonNullable<Json>
          submitted_at: string | null
          submitter_name: string | null
          tenant_token: string
          version_number: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decisions?: Json | null
          draft_revision: number
          id?: string
          owner_token?: string
          published_by: string
          quotation_id: string
          snapshot: NonNullable<Json>
          submitted_at?: string | null
          submitter_name?: string | null
          tenant_token?: string
          version_number: number
        }
        Update: {
          created_at?: string
          decisions?: Json | null
          draft_revision?: number
          id?: string
          owner_token?: string
          published_by?: string
          quotation_id?: string
          snapshot?: NonNullable<Json>
          submitted_at?: string | null
          submitter_name?: string | null
          tenant_token?: string
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "additional_quotation_versions_published_by_fkey"
            columns: ["published_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "additional_quotation_versions_quotation_id_fkey"
            columns: ["quotation_id"]
            isOneToOne: false
            referencedRelation: "inspection_additional_quotations"
            referencedColumns: ["id"]
          },
        ]
      }
      additional_quotation_work_items: {
        Row: {
          actual_cost: number | null
          comment: string | null
          evidence: NonNullable<Json>
          id: string
          is_archived: boolean
          line_id: string
          order_id: string
          quotation_id: string
          snapshot: NonNullable<Json>
          status: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          actual_cost?: number | null
          comment?: string | null
          evidence?: NonNullable<Json>
          id?: string
          is_archived?: boolean
          line_id: string
          order_id: string
          quotation_id: string
          snapshot: NonNullable<Json>
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          actual_cost?: number | null
          comment?: string | null
          evidence?: NonNullable<Json>
          id?: string
          is_archived?: boolean
          line_id?: string
          order_id?: string
          quotation_id?: string
          snapshot?: NonNullable<Json>
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "additional_quotation_work_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "additional_quotation_work_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "additional_quotation_work_items_quotation_id_fkey"
            columns: ["quotation_id"]
            isOneToOne: false
            referencedRelation: "inspection_additional_quotations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "additional_quotation_work_items_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      additional_quotation_work_orders: {
        Row: {
          accepted_by: string | null
          assigned_at: string
          assigned_by: string
          contractor_id: string | null
          effective_snapshot: Json | null
          external_provider: Json | null
          id: string
          keys_note: string | null
          keys_status: string | null
          property_summary: NonNullable<Json>
          provider_name: string
          quotation_id: string
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          version_id: string
        }
        ComputedFields: never
        Insert: {
          accepted_by?: string | null
          assigned_at?: string
          assigned_by: string
          contractor_id?: string | null
          effective_snapshot?: Json | null
          external_provider?: Json | null
          id?: string
          keys_note?: string | null
          keys_status?: string | null
          property_summary: NonNullable<Json>
          provider_name: string
          quotation_id: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          version_id: string
        }
        Update: {
          accepted_by?: string | null
          assigned_at?: string
          assigned_by?: string
          contractor_id?: string | null
          effective_snapshot?: Json | null
          external_provider?: Json | null
          id?: string
          keys_note?: string | null
          keys_status?: string | null
          property_summary?: NonNullable<Json>
          provider_name?: string
          quotation_id?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "additional_quotation_work_orders_accepted_by_fkey"
            columns: ["accepted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "additional_quotation_work_orders_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "additional_quotation_work_orders_contractor_id_fkey"
            columns: ["contractor_id"]
            isOneToOne: false
            referencedRelation: "contractors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "additional_quotation_work_orders_quotation_id_fkey"
            columns: ["quotation_id"]
            isOneToOne: false
            referencedRelation: "inspection_additional_quotations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "additional_quotation_work_orders_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "additional_quotation_work_orders_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "additional_quotation_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      additional_work_effective_snapshots: {
        Row: {
          order_id: string
          snapshot: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          order_id: string
          snapshot: NonNullable<Json>
        }
        Update: {
          order_id?: string
          snapshot?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "additional_work_effective_snapshots_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "additional_quotation_work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      client_error_log: {
        Row: {
          app_version: string | null
          context: Json | null
          created_at: string
          error_kind: string
          event_kind: string | null
          id: string
          inspection_id: string | null
          message: string | null
          role: string | null
          route: string | null
          section_key: string | null
          status_code: number | null
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          app_version?: string | null
          context?: Json | null
          created_at?: string
          error_kind: string
          event_kind?: string | null
          id?: string
          inspection_id?: string | null
          message?: string | null
          role?: string | null
          route?: string | null
          section_key?: string | null
          status_code?: number | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          app_version?: string | null
          context?: Json | null
          created_at?: string
          error_kind?: string
          event_kind?: string | null
          id?: string
          inspection_id?: string | null
          message?: string | null
          role?: string | null
          route?: string | null
          section_key?: string | null
          status_code?: number | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      communication_deliveries: {
        Row: {
          channel: string
          created_at: string
          error_message: string | null
          event_name: string
          id: string
          inspection_id: string | null
          provider_key: string
          provider_message_id: string | null
          recipient_type: string
          recipient_value: string | null
          request_payload_json: Json | null
          response_payload_json: Json | null
          rule_id: string | null
          sent_at: string | null
          status: string
          template_key: string | null
        }
        ComputedFields: never
        Insert: {
          channel: string
          created_at?: string
          error_message?: string | null
          event_name: string
          id?: string
          inspection_id?: string | null
          provider_key: string
          provider_message_id?: string | null
          recipient_type: string
          recipient_value?: string | null
          request_payload_json?: Json | null
          response_payload_json?: Json | null
          rule_id?: string | null
          sent_at?: string | null
          status: string
          template_key?: string | null
        }
        Update: {
          channel?: string
          created_at?: string
          error_message?: string | null
          event_name?: string
          id?: string
          inspection_id?: string | null
          provider_key?: string
          provider_message_id?: string | null
          recipient_type?: string
          recipient_value?: string | null
          request_payload_json?: Json | null
          response_payload_json?: Json | null
          rule_id?: string | null
          sent_at?: string | null
          status?: string
          template_key?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "communication_deliveries_inspection_id_fkey"
            columns: ["inspection_id"]
            isOneToOne: false
            referencedRelation: "inspections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "communication_deliveries_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "communication_rules"
            referencedColumns: ["id"]
          },
        ]
      }
      communication_rules: {
        Row: {
          channel: string
          conditions_json: Json | null
          created_at: string
          event_name: string
          id: string
          is_active: boolean
          market: string | null
          name: string
          provider_key: string
          recipient_type: string
          template_key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          channel: string
          conditions_json?: Json | null
          created_at?: string
          event_name: string
          id?: string
          is_active?: boolean
          market?: string | null
          name: string
          provider_key: string
          recipient_type: string
          template_key: string
          updated_at?: string
        }
        Update: {
          channel?: string
          conditions_json?: Json | null
          created_at?: string
          event_name?: string
          id?: string
          is_active?: boolean
          market?: string | null
          name?: string
          provider_key?: string
          recipient_type?: string
          template_key?: string
          updated_at?: string
        }
        Relationships: []
      }
      communication_templates: {
        Row: {
          channel: string
          created_at: string
          external_template_name: string | null
          id: string
          is_active: boolean
          language: string | null
          market: string | null
          name: string
          preview_text: string | null
          provider_key: string
          template_key: string
          updated_at: string
          variables_json: Json | null
        }
        ComputedFields: never
        Insert: {
          channel: string
          created_at?: string
          external_template_name?: string | null
          id?: string
          is_active?: boolean
          language?: string | null
          market?: string | null
          name: string
          preview_text?: string | null
          provider_key: string
          template_key: string
          updated_at?: string
          variables_json?: Json | null
        }
        Update: {
          channel?: string
          created_at?: string
          external_template_name?: string | null
          id?: string
          is_active?: boolean
          language?: string | null
          market?: string | null
          name?: string
          preview_text?: string | null
          provider_key?: string
          template_key?: string
          updated_at?: string
          variables_json?: Json | null
        }
        Relationships: []
      }
      contractors: {
        Row: {
          country: string
          created_at: string
          id: string
          is_active: boolean
          name: string
        }
        ComputedFields: never
        Insert: {
          country?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
        }
        Update: {
          country?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
        }
        Relationships: []
      }
      hubspot_sync_log: {
        Row: {
          action: string
          created_at: string
          error_message: string | null
          event_time: string | null
          external_reference_id: string | null
          hubspot_object_id: string | null
          hubspot_object_type_id: string | null
          id: string
          inspection_id: string | null
          request_payload: Json | null
          response_body: Json | null
          response_status: number | null
          retried_from_log_id: string | null
          retried_to_log_id: string | null
          retry_attempts_json: NonNullable<Json>
          retry_count: number
          status: string
          triggered_by: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          error_message?: string | null
          event_time?: string | null
          external_reference_id?: string | null
          hubspot_object_id?: string | null
          hubspot_object_type_id?: string | null
          id?: string
          inspection_id?: string | null
          request_payload?: Json | null
          response_body?: Json | null
          response_status?: number | null
          retried_from_log_id?: string | null
          retried_to_log_id?: string | null
          retry_attempts_json?: NonNullable<Json>
          retry_count?: number
          status: string
          triggered_by?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          error_message?: string | null
          event_time?: string | null
          external_reference_id?: string | null
          hubspot_object_id?: string | null
          hubspot_object_type_id?: string | null
          id?: string
          inspection_id?: string | null
          request_payload?: Json | null
          response_body?: Json | null
          response_status?: number | null
          retried_from_log_id?: string | null
          retried_to_log_id?: string | null
          retry_attempts_json?: NonNullable<Json>
          retry_count?: number
          status?: string
          triggered_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hubspot_sync_log_external_reference_id_fkey"
            columns: ["external_reference_id"]
            isOneToOne: false
            referencedRelation: "inspection_external_references"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hubspot_sync_log_inspection_id_fkey"
            columns: ["inspection_id"]
            isOneToOne: false
            referencedRelation: "inspections"
            referencedColumns: ["id"]
          },
        ]
      }
      inspection_additional_quotations: {
        Row: {
          contractor_id: string | null
          created_at: string
          created_by: string
          discount_reason: string | null
          discount_type: string
          discount_value: number
          draft_revision: number
          external_provider: Json | null
          id: string
          inspection_id: string
          lines: NonNullable<Json>
          number: number
          provider_kind: string | null
          reason: string
          request_id: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contractor_id?: string | null
          created_at?: string
          created_by: string
          discount_reason?: string | null
          discount_type?: string
          discount_value?: number
          draft_revision?: number
          external_provider?: Json | null
          id?: string
          inspection_id: string
          lines?: NonNullable<Json>
          number: number
          provider_kind?: string | null
          reason: string
          request_id?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          contractor_id?: string | null
          created_at?: string
          created_by?: string
          discount_reason?: string | null
          discount_type?: string
          discount_value?: number
          draft_revision?: number
          external_provider?: Json | null
          id?: string
          inspection_id?: string
          lines?: NonNullable<Json>
          number?: number
          provider_kind?: string | null
          reason?: string
          request_id?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inspection_additional_quotations_contractor_id_fkey"
            columns: ["contractor_id"]
            isOneToOne: false
            referencedRelation: "contractors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspection_additional_quotations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspection_additional_quotations_inspection_id_fkey"
            columns: ["inspection_id"]
            isOneToOne: false
            referencedRelation: "inspections"
            referencedColumns: ["id"]
          },
        ]
      }
      inspection_audit_log: {
        Row: {
          action: string
          created_at: string
          id: string
          inspection_id: string
          new_status: string | null
          note: string | null
          performed_by: string | null
          previous_status: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          id?: string
          inspection_id: string
          new_status?: string | null
          note?: string | null
          performed_by?: string | null
          previous_status?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          inspection_id?: string
          new_status?: string | null
          note?: string | null
          performed_by?: string | null
          previous_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inspection_audit_log_inspection_id_fkey"
            columns: ["inspection_id"]
            isOneToOne: false
            referencedRelation: "inspections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspection_audit_log_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      inspection_external_references: {
        Row: {
          created_at: string
          external_object_id: string
          external_object_type: string
          external_object_type_id: string | null
          id: string
          inspection_id: string
          is_active: boolean
          metadata: Json | null
          provider: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          external_object_id: string
          external_object_type: string
          external_object_type_id?: string | null
          id?: string
          inspection_id: string
          is_active?: boolean
          metadata?: Json | null
          provider: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          external_object_id?: string
          external_object_type?: string
          external_object_type_id?: string | null
          id?: string
          inspection_id?: string
          is_active?: boolean
          metadata?: Json | null
          provider?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inspection_external_references_inspection_id_fkey"
            columns: ["inspection_id"]
            isOneToOne: false
            referencedRelation: "inspections"
            referencedColumns: ["id"]
          },
        ]
      }
      inspection_field_values: {
        Row: {
          field_key: string
          field_label: string
          field_type: string
          group_key: string | null
          id: string
          inspection_id: string
          inspection_section_id: string
          is_visible: boolean
          sort_order: number
          updated_at: string
          updated_by: string | null
          value_json: Json | null
          value_text: string | null
        }
        ComputedFields: never
        Insert: {
          field_key: string
          field_label: string
          field_type: string
          group_key?: string | null
          id?: string
          inspection_id: string
          inspection_section_id: string
          is_visible?: boolean
          sort_order?: number
          updated_at?: string
          updated_by?: string | null
          value_json?: Json | null
          value_text?: string | null
        }
        Update: {
          field_key?: string
          field_label?: string
          field_type?: string
          group_key?: string | null
          id?: string
          inspection_id?: string
          inspection_section_id?: string
          is_visible?: boolean
          sort_order?: number
          updated_at?: string
          updated_by?: string | null
          value_json?: Json | null
          value_text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inspection_field_values_inspection_id_fkey"
            columns: ["inspection_id"]
            isOneToOne: false
            referencedRelation: "inspections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspection_field_values_inspection_section_id_fkey"
            columns: ["inspection_section_id"]
            isOneToOne: false
            referencedRelation: "inspection_sections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspection_field_values_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      inspection_key_movements: {
        Row: {
          accesses: string[]
          client_id: string | null
          created_at: string
          created_by: string | null
          created_by_email: string | null
          created_by_name: string | null
          created_by_role: string | null
          detail: string | null
          holder_name: string | null
          holder_role: string | null
          id: string
          inspection_id: string
          key_sets: number | null
          location: string
          lock_code: string | null
          lock_place: string | null
          origin: string
          photo_path: string | null
          return_date: string | null
          work_order_id: string | null
        }
        ComputedFields: never
        Insert: {
          accesses?: string[]
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          created_by_email?: string | null
          created_by_name?: string | null
          created_by_role?: string | null
          detail?: string | null
          holder_name?: string | null
          holder_role?: string | null
          id?: string
          inspection_id: string
          key_sets?: number | null
          location: string
          lock_code?: string | null
          lock_place?: string | null
          origin: string
          photo_path?: string | null
          return_date?: string | null
          work_order_id?: string | null
        }
        Update: {
          accesses?: string[]
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          created_by_email?: string | null
          created_by_name?: string | null
          created_by_role?: string | null
          detail?: string | null
          holder_name?: string | null
          holder_role?: string | null
          id?: string
          inspection_id?: string
          key_sets?: number | null
          location?: string
          lock_code?: string | null
          lock_place?: string | null
          origin?: string
          photo_path?: string | null
          return_date?: string | null
          work_order_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inspection_key_movements_inspection_id_fkey"
            columns: ["inspection_id"]
            isOneToOne: false
            referencedRelation: "inspections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspection_key_movements_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "inspection_work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      inspection_owner_feedback: {
        Row: {
          comment: string | null
          decision: string
          id: string
          inspection_id: string
          repair_item_id: string
          report_version_id: string
          submitted_at: string
          submitter_name: string | null
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          decision: string
          id?: string
          inspection_id: string
          repair_item_id: string
          report_version_id: string
          submitted_at?: string
          submitter_name?: string | null
        }
        Update: {
          comment?: string | null
          decision?: string
          id?: string
          inspection_id?: string
          repair_item_id?: string
          report_version_id?: string
          submitted_at?: string
          submitter_name?: string | null
        }
        Relationships: []
      }
      inspection_owner_feedback_submissions: {
        Row: {
          all_accepted: boolean
          id: string
          inspection_id: string
          report_version_id: string
          submitted_at: string
          submitter_name: string | null
          summary_json: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          all_accepted: boolean
          id?: string
          inspection_id: string
          report_version_id: string
          submitted_at?: string
          submitter_name?: string | null
          summary_json: NonNullable<Json>
        }
        Update: {
          all_accepted?: boolean
          id?: string
          inspection_id?: string
          report_version_id?: string
          submitted_at?: string
          submitter_name?: string | null
          summary_json?: NonNullable<Json>
        }
        Relationships: []
      }
      inspection_photos: {
        Row: {
          caption: string | null
          created_at: string
          field_key: string | null
          group_key: string | null
          id: string
          inspection_id: string
          inspection_section_id: string
          photo_stage: string | null
          public_url: string | null
          sort_order: number
          storage_bucket: string
          storage_path: string
          uploaded_by: string | null
          visible_to_owner: boolean
          work_order_item_id: string | null
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          created_at?: string
          field_key?: string | null
          group_key?: string | null
          id?: string
          inspection_id: string
          inspection_section_id: string
          photo_stage?: string | null
          public_url?: string | null
          sort_order?: number
          storage_bucket?: string
          storage_path: string
          uploaded_by?: string | null
          visible_to_owner?: boolean
          work_order_item_id?: string | null
        }
        Update: {
          caption?: string | null
          created_at?: string
          field_key?: string | null
          group_key?: string | null
          id?: string
          inspection_id?: string
          inspection_section_id?: string
          photo_stage?: string | null
          public_url?: string | null
          sort_order?: number
          storage_bucket?: string
          storage_path?: string
          uploaded_by?: string | null
          visible_to_owner?: boolean
          work_order_item_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inspection_photos_inspection_id_fkey"
            columns: ["inspection_id"]
            isOneToOne: false
            referencedRelation: "inspections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspection_photos_inspection_section_id_fkey"
            columns: ["inspection_section_id"]
            isOneToOne: false
            referencedRelation: "inspection_sections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspection_photos_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspection_photos_work_order_item_id_fkey"
            columns: ["work_order_item_id"]
            isOneToOne: false
            referencedRelation: "inspection_work_order_items"
            referencedColumns: ["id"]
          },
        ]
      }
      inspection_quotation_discounts: {
        Row: {
          applied_at: string
          applied_by: string | null
          created_at: string
          discount_reason: string | null
          discount_type: string
          discount_value: number
          id: string
          inspection_id: string
          is_active: boolean
          removed_at: string | null
          removed_by: string | null
          superseded_by_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          applied_at?: string
          applied_by?: string | null
          created_at?: string
          discount_reason?: string | null
          discount_type: string
          discount_value: number
          id?: string
          inspection_id: string
          is_active?: boolean
          removed_at?: string | null
          removed_by?: string | null
          superseded_by_id?: string | null
          updated_at?: string
        }
        Update: {
          applied_at?: string
          applied_by?: string | null
          created_at?: string
          discount_reason?: string | null
          discount_type?: string
          discount_value?: number
          id?: string
          inspection_id?: string
          is_active?: boolean
          removed_at?: string | null
          removed_by?: string | null
          superseded_by_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inspection_quotation_discounts_superseded_by_id_fkey"
            columns: ["superseded_by_id"]
            isOneToOne: false
            referencedRelation: "inspection_quotation_discounts"
            referencedColumns: ["id"]
          },
        ]
      }
      inspection_repair_items: {
        Row: {
          category_snapshot: string | null
          contractor_unit_price: number
          created_at: string
          created_by: string | null
          description_snapshot: string | null
          id: string
          inspection_id: string
          inspection_section_id: string
          is_archived: boolean
          is_pending_quote: boolean
          notes: string | null
          owner_friendly_name_snapshot: string | null
          payer_role: string
          payment_nature: string
          pricing_type: string
          quantity: number
          repair_catalog_item_id: string | null
          sort_order: number
          subtotal: number | null
          title_snapshot: string
          unit: string
          unit_price: number
          updated_at: string
          updated_by: string | null
          visible_to_owner: boolean
        }
        ComputedFields: never
        Insert: {
          category_snapshot?: string | null
          contractor_unit_price?: number
          created_at?: string
          created_by?: string | null
          description_snapshot?: string | null
          id?: string
          inspection_id: string
          inspection_section_id: string
          is_archived?: boolean
          is_pending_quote?: boolean
          notes?: string | null
          owner_friendly_name_snapshot?: string | null
          payer_role?: string
          payment_nature?: string
          pricing_type?: string
          quantity?: number
          repair_catalog_item_id?: string | null
          sort_order?: number
          subtotal?: never
          title_snapshot: string
          unit?: string
          unit_price?: number
          updated_at?: string
          updated_by?: string | null
          visible_to_owner?: boolean
        }
        Update: {
          category_snapshot?: string | null
          contractor_unit_price?: number
          created_at?: string
          created_by?: string | null
          description_snapshot?: string | null
          id?: string
          inspection_id?: string
          inspection_section_id?: string
          is_archived?: boolean
          is_pending_quote?: boolean
          notes?: string | null
          owner_friendly_name_snapshot?: string | null
          payer_role?: string
          payment_nature?: string
          pricing_type?: string
          quantity?: number
          repair_catalog_item_id?: string | null
          sort_order?: number
          subtotal?: never
          title_snapshot?: string
          unit?: string
          unit_price?: number
          updated_at?: string
          updated_by?: string | null
          visible_to_owner?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "inspection_repair_items_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspection_repair_items_inspection_id_fkey"
            columns: ["inspection_id"]
            isOneToOne: false
            referencedRelation: "inspections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspection_repair_items_inspection_section_id_fkey"
            columns: ["inspection_section_id"]
            isOneToOne: false
            referencedRelation: "inspection_sections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspection_repair_items_repair_catalog_item_id_fkey"
            columns: ["repair_catalog_item_id"]
            isOneToOne: false
            referencedRelation: "repair_catalog_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspection_repair_items_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      inspection_report_files: {
        Row: {
          audience: string
          bytes: number
          created_at: string
          generated_by: string | null
          id: string
          inspection_id: string
          report_version_id: string | null
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          audience?: string
          bytes?: number
          created_at?: string
          generated_by?: string | null
          id?: string
          inspection_id: string
          report_version_id?: string | null
          storage_path: string
        }
        Update: {
          audience?: string
          bytes?: number
          created_at?: string
          generated_by?: string | null
          id?: string
          inspection_id?: string
          report_version_id?: string | null
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "inspection_report_files_generated_by_fkey"
            columns: ["generated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspection_report_files_inspection_id_fkey"
            columns: ["inspection_id"]
            isOneToOne: false
            referencedRelation: "inspections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspection_report_files_report_version_id_fkey"
            columns: ["report_version_id"]
            isOneToOne: false
            referencedRelation: "inspection_report_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      inspection_report_versions: {
        Row: {
          audience: string
          created_at: string
          id: string
          inspection_id: string
          is_latest: boolean
          normalized_payload: NonNullable<Json>
          owner_decision_summary_json: Json | null
          public_token: string | null
          published_by: string | null
          status: string
          version_number: number
        }
        ComputedFields: never
        Insert: {
          audience?: string
          created_at?: string
          id?: string
          inspection_id: string
          is_latest?: boolean
          normalized_payload: NonNullable<Json>
          owner_decision_summary_json?: Json | null
          public_token?: string | null
          published_by?: string | null
          status: string
          version_number: number
        }
        Update: {
          audience?: string
          created_at?: string
          id?: string
          inspection_id?: string
          is_latest?: boolean
          normalized_payload?: NonNullable<Json>
          owner_decision_summary_json?: Json | null
          public_token?: string | null
          published_by?: string | null
          status?: string
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "inspection_report_versions_inspection_id_fkey"
            columns: ["inspection_id"]
            isOneToOne: false
            referencedRelation: "inspections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspection_report_versions_published_by_fkey"
            columns: ["published_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      inspection_reviews: {
        Row: {
          comment: string
          comment_type: string
          created_at: string
          created_by: string | null
          id: string
          inspection_id: string
          inspection_section_id: string
        }
        ComputedFields: never
        Insert: {
          comment: string
          comment_type: string
          created_at?: string
          created_by?: string | null
          id?: string
          inspection_id: string
          inspection_section_id: string
        }
        Update: {
          comment?: string
          comment_type?: string
          created_at?: string
          created_by?: string | null
          id?: string
          inspection_id?: string
          inspection_section_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inspection_reviews_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspection_reviews_inspection_id_fkey"
            columns: ["inspection_id"]
            isOneToOne: false
            referencedRelation: "inspections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspection_reviews_inspection_section_id_fkey"
            columns: ["inspection_section_id"]
            isOneToOne: false
            referencedRelation: "inspection_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      inspection_sections: {
        Row: {
          created_at: string
          final_observation: string | null
          id: string
          inspection_id: string
          is_visible: boolean
          reviewed_at: string | null
          reviewed_by: string | null
          section_key: string
          section_title: string
          section_type: string
          sort_order: number
          status: string
          template_section_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          final_observation?: string | null
          id?: string
          inspection_id: string
          is_visible?: boolean
          reviewed_at?: string | null
          reviewed_by?: string | null
          section_key: string
          section_title: string
          section_type: string
          sort_order: number
          status?: string
          template_section_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          final_observation?: string | null
          id?: string
          inspection_id?: string
          is_visible?: boolean
          reviewed_at?: string | null
          reviewed_by?: string | null
          section_key?: string
          section_title?: string
          section_type?: string
          sort_order?: number
          status?: string
          template_section_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inspection_sections_inspection_id_fkey"
            columns: ["inspection_id"]
            isOneToOne: false
            referencedRelation: "inspections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspection_sections_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspection_sections_template_section_id_fkey"
            columns: ["template_section_id"]
            isOneToOne: false
            referencedRelation: "inspection_template_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      inspection_signatures: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          inspection_id: string
          signature_data: string | null
          signature_status: string
          signed_at: string | null
          signer_name: string | null
          signer_type: string
          skip_reason: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          inspection_id: string
          signature_data?: string | null
          signature_status?: string
          signed_at?: string | null
          signer_name?: string | null
          signer_type?: string
          skip_reason?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          inspection_id?: string
          signature_data?: string | null
          signature_status?: string
          signed_at?: string | null
          signer_name?: string | null
          signer_type?: string
          skip_reason?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inspection_signatures_inspection_id_fkey"
            columns: ["inspection_id"]
            isOneToOne: true
            referencedRelation: "inspections"
            referencedColumns: ["id"]
          },
        ]
      }
      inspection_source_events: {
        Row: {
          duplicate_attempts_json: NonNullable<Json>
          duplicate_count: number
          error_message: string | null
          event_type: string | null
          external_event_id: string | null
          external_object_id: string | null
          failure_reason: string | null
          hubspot_event_id: string | null
          hubspot_property_id: string | null
          id: string
          inspection_id: string | null
          normalized_payload_json: Json | null
          payload_json: NonNullable<Json>
          payload_version: string | null
          processed_at: string | null
          processing_duration_ms: number | null
          processing_started_at: string | null
          processing_status: string
          processing_step: string | null
          received_at: string
          recovery_count: number
          retry_attempts_json: NonNullable<Json>
          retry_count: number
          source: string
        }
        ComputedFields: never
        Insert: {
          duplicate_attempts_json?: NonNullable<Json>
          duplicate_count?: number
          error_message?: string | null
          event_type?: string | null
          external_event_id?: string | null
          external_object_id?: string | null
          failure_reason?: string | null
          hubspot_event_id?: string | null
          hubspot_property_id?: string | null
          id?: string
          inspection_id?: string | null
          normalized_payload_json?: Json | null
          payload_json: NonNullable<Json>
          payload_version?: string | null
          processed_at?: string | null
          processing_duration_ms?: number | null
          processing_started_at?: string | null
          processing_status?: string
          processing_step?: string | null
          received_at?: string
          recovery_count?: number
          retry_attempts_json?: NonNullable<Json>
          retry_count?: number
          source?: string
        }
        Update: {
          duplicate_attempts_json?: NonNullable<Json>
          duplicate_count?: number
          error_message?: string | null
          event_type?: string | null
          external_event_id?: string | null
          external_object_id?: string | null
          failure_reason?: string | null
          hubspot_event_id?: string | null
          hubspot_property_id?: string | null
          id?: string
          inspection_id?: string | null
          normalized_payload_json?: Json | null
          payload_json?: NonNullable<Json>
          payload_version?: string | null
          processed_at?: string | null
          processing_duration_ms?: number | null
          processing_started_at?: string | null
          processing_status?: string
          processing_step?: string | null
          received_at?: string
          recovery_count?: number
          retry_attempts_json?: NonNullable<Json>
          retry_count?: number
          source?: string
        }
        Relationships: []
      }
      inspection_template_fields: {
        Row: {
          created_at: string
          default_value: string | null
          field_key: string
          field_label: string
          field_type: string
          group_key: string | null
          help_text: string | null
          id: string
          options_json: Json | null
          required: boolean
          sort_order: number
          template_section_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_value?: string | null
          field_key: string
          field_label: string
          field_type: string
          group_key?: string | null
          help_text?: string | null
          id?: string
          options_json?: Json | null
          required?: boolean
          sort_order: number
          template_section_id: string
        }
        Update: {
          created_at?: string
          default_value?: string | null
          field_key?: string
          field_label?: string
          field_type?: string
          group_key?: string | null
          help_text?: string | null
          id?: string
          options_json?: Json | null
          required?: boolean
          sort_order?: number
          template_section_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inspection_template_fields_template_section_id_fkey"
            columns: ["template_section_id"]
            isOneToOne: false
            referencedRelation: "inspection_template_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      inspection_template_sections: {
        Row: {
          created_at: string
          id: string
          is_repeatable: boolean
          section_key: string
          section_title: string
          section_type: string
          sort_order: number
          template_id: string
          visibility_rules: Json | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_repeatable?: boolean
          section_key: string
          section_title: string
          section_type: string
          sort_order: number
          template_id: string
          visibility_rules?: Json | null
        }
        Update: {
          created_at?: string
          id?: string
          is_repeatable?: boolean
          section_key?: string
          section_title?: string
          section_type?: string
          sort_order?: number
          template_id?: string
          visibility_rules?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "inspection_template_sections_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "inspection_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      inspection_templates: {
        Row: {
          created_at: string
          id: string
          inspection_type: string
          is_active: boolean
          market: string
          name: string
          property_type: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          inspection_type: string
          is_active?: boolean
          market: string
          name: string
          property_type?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          inspection_type?: string
          is_active?: boolean
          market?: string
          name?: string
          property_type?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      inspection_work_order_items: {
        Row: {
          actual_cost: number | null
          comment: string | null
          completed_at: string | null
          created_at: string
          id: string
          is_archived: boolean
          not_done_reason: string | null
          quotation_paused: boolean
          repair_item_id: string
          status: string
          updated_at: string
          vacancy_type: string | null
          work_order_id: string
        }
        ComputedFields: never
        Insert: {
          actual_cost?: number | null
          comment?: string | null
          completed_at?: string | null
          created_at?: string
          id?: string
          is_archived?: boolean
          not_done_reason?: string | null
          quotation_paused?: boolean
          repair_item_id: string
          status?: string
          updated_at?: string
          vacancy_type?: string | null
          work_order_id: string
        }
        Update: {
          actual_cost?: number | null
          comment?: string | null
          completed_at?: string | null
          created_at?: string
          id?: string
          is_archived?: boolean
          not_done_reason?: string | null
          quotation_paused?: boolean
          repair_item_id?: string
          status?: string
          updated_at?: string
          vacancy_type?: string | null
          work_order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inspection_work_order_items_repair_item_id_fkey"
            columns: ["repair_item_id"]
            isOneToOne: false
            referencedRelation: "inspection_repair_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspection_work_order_items_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "inspection_work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      inspection_work_orders: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          assigned_at: string
          assigned_by: string | null
          contractor_id: string
          contractor_message: string | null
          contractor_rejection_reason: string | null
          contractor_signature_data: string | null
          contractor_signature_name: string | null
          contractor_signed_at: string | null
          created_at: string
          final_inspector_id: string | null
          id: string
          inspection_id: string
          keys_lock_code: string | null
          keys_lock_number: string | null
          keys_status: string | null
          rejected_at: string | null
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          submitted_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          assigned_at?: string
          assigned_by?: string | null
          contractor_id: string
          contractor_message?: string | null
          contractor_rejection_reason?: string | null
          contractor_signature_data?: string | null
          contractor_signature_name?: string | null
          contractor_signed_at?: string | null
          created_at?: string
          final_inspector_id?: string | null
          id?: string
          inspection_id: string
          keys_lock_code?: string | null
          keys_lock_number?: string | null
          keys_status?: string | null
          rejected_at?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string | null
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          assigned_at?: string
          assigned_by?: string | null
          contractor_id?: string
          contractor_message?: string | null
          contractor_rejection_reason?: string | null
          contractor_signature_data?: string | null
          contractor_signature_name?: string | null
          contractor_signed_at?: string | null
          created_at?: string
          final_inspector_id?: string | null
          id?: string
          inspection_id?: string
          keys_lock_code?: string | null
          keys_lock_number?: string | null
          keys_status?: string | null
          rejected_at?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inspection_work_orders_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspection_work_orders_contractor_id_fkey"
            columns: ["contractor_id"]
            isOneToOne: false
            referencedRelation: "contractors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspection_work_orders_final_inspector_id_fkey"
            columns: ["final_inspector_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspection_work_orders_inspection_id_fkey"
            columns: ["inspection_id"]
            isOneToOne: false
            referencedRelation: "inspections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspection_work_orders_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      inspections: {
        Row: {
          address: string | null
          approved_at: string | null
          approved_by: string | null
          archived_at: string | null
          archived_previous_status: string | null
          archived_reason: string | null
          archived_source: string | null
          budget_completed_at: string | null
          completed_at: string | null
          contractor_id: string | null
          created_at: string
          created_by: string | null
          current_stage: string
          customer_success_email: string | null
          customer_success_name: string | null
          customer_success_profile_id: string | null
          customer_success_synced_at: string | null
          executive_id: string | null
          fecha_devolucion_llave: string | null
          fecha_devolucion_llave_sync_status: string
          ftr_cleared_at: string | null
          ftr_cleared_reviewed_at: string | null
          ftr_cleared_reviewed_by: string | null
          generated_structure_json: Json | null
          hubspot_property_id: string | null
          id: string
          inspection_completed_at: string | null
          inspection_type: string
          inspector_id: string | null
          is_test: boolean
          last_active_at: string | null
          last_active_section_id: string | null
          market: string
          owner_feedback_last_submitted_at: string | null
          owner_feedback_status: string
          owner_url_generated_at: string | null
          property_id: string
          property_name: string | null
          property_overrides_json: Json | null
          property_snapshot_json: NonNullable<Json>
          property_type: string | null
          published_at: string | null
          quien_repara: string | null
          review_completed_at: string | null
          rm_availability_choice: string | null
          rm_available_from: string | null
          rm_reschedule_reason: string | null
          rm_rescheduled_to: string | null
          rm_visit_date: string | null
          scheduled_at: string | null
          source_event_id: string | null
          started_at: string | null
          status: string
          submitted_by: string | null
          template_id: string | null
          updated_at: string
          work_status: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          approved_at?: string | null
          approved_by?: string | null
          archived_at?: string | null
          archived_previous_status?: string | null
          archived_reason?: string | null
          archived_source?: string | null
          budget_completed_at?: string | null
          completed_at?: string | null
          contractor_id?: string | null
          created_at?: string
          created_by?: string | null
          current_stage?: string
          customer_success_email?: string | null
          customer_success_name?: string | null
          customer_success_profile_id?: string | null
          customer_success_synced_at?: string | null
          executive_id?: string | null
          fecha_devolucion_llave?: string | null
          fecha_devolucion_llave_sync_status?: string
          ftr_cleared_at?: string | null
          ftr_cleared_reviewed_at?: string | null
          ftr_cleared_reviewed_by?: string | null
          generated_structure_json?: Json | null
          hubspot_property_id?: string | null
          id?: string
          inspection_completed_at?: string | null
          inspection_type: string
          inspector_id?: string | null
          is_test?: boolean
          last_active_at?: string | null
          last_active_section_id?: string | null
          market: string
          owner_feedback_last_submitted_at?: string | null
          owner_feedback_status?: string
          owner_url_generated_at?: string | null
          property_id: string
          property_name?: string | null
          property_overrides_json?: Json | null
          property_snapshot_json: NonNullable<Json>
          property_type?: string | null
          published_at?: string | null
          quien_repara?: string | null
          review_completed_at?: string | null
          rm_availability_choice?: string | null
          rm_available_from?: string | null
          rm_reschedule_reason?: string | null
          rm_rescheduled_to?: string | null
          rm_visit_date?: string | null
          scheduled_at?: string | null
          source_event_id?: string | null
          started_at?: string | null
          status?: string
          submitted_by?: string | null
          template_id?: string | null
          updated_at?: string
          work_status?: string
        }
        Update: {
          address?: string | null
          approved_at?: string | null
          approved_by?: string | null
          archived_at?: string | null
          archived_previous_status?: string | null
          archived_reason?: string | null
          archived_source?: string | null
          budget_completed_at?: string | null
          completed_at?: string | null
          contractor_id?: string | null
          created_at?: string
          created_by?: string | null
          current_stage?: string
          customer_success_email?: string | null
          customer_success_name?: string | null
          customer_success_profile_id?: string | null
          customer_success_synced_at?: string | null
          executive_id?: string | null
          fecha_devolucion_llave?: string | null
          fecha_devolucion_llave_sync_status?: string
          ftr_cleared_at?: string | null
          ftr_cleared_reviewed_at?: string | null
          ftr_cleared_reviewed_by?: string | null
          generated_structure_json?: Json | null
          hubspot_property_id?: string | null
          id?: string
          inspection_completed_at?: string | null
          inspection_type?: string
          inspector_id?: string | null
          is_test?: boolean
          last_active_at?: string | null
          last_active_section_id?: string | null
          market?: string
          owner_feedback_last_submitted_at?: string | null
          owner_feedback_status?: string
          owner_url_generated_at?: string | null
          property_id?: string
          property_name?: string | null
          property_overrides_json?: Json | null
          property_snapshot_json?: NonNullable<Json>
          property_type?: string | null
          published_at?: string | null
          quien_repara?: string | null
          review_completed_at?: string | null
          rm_availability_choice?: string | null
          rm_available_from?: string | null
          rm_reschedule_reason?: string | null
          rm_rescheduled_to?: string | null
          rm_visit_date?: string | null
          scheduled_at?: string | null
          source_event_id?: string | null
          started_at?: string | null
          status?: string
          submitted_by?: string | null
          template_id?: string | null
          updated_at?: string
          work_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_last_active_section"
            columns: ["last_active_section_id"]
            isOneToOne: false
            referencedRelation: "inspection_sections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspections_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspections_contractor_id_fkey"
            columns: ["contractor_id"]
            isOneToOne: false
            referencedRelation: "contractors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspections_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspections_customer_success_profile_id_fkey"
            columns: ["customer_success_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspections_executive_id_fkey"
            columns: ["executive_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspections_inspector_id_fkey"
            columns: ["inspector_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspections_rm_rescheduled_to_fkey"
            columns: ["rm_rescheduled_to"]
            isOneToOne: false
            referencedRelation: "inspections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspections_source_event_id_fkey"
            columns: ["source_event_id"]
            isOneToOne: false
            referencedRelation: "inspection_source_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspections_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inspections_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "inspection_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      market_realty_api_settings: {
        Row: {
          base_url: string
          business_unit: string | null
          is_active: boolean
          market: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          base_url: string
          business_unit?: string | null
          is_active?: boolean
          market: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          base_url?: string
          business_unit?: string | null
          is_active?: boolean
          market?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      market_tax_settings: {
        Row: {
          currency: string
          market: string
          updated_at: string
          updated_by: string | null
          vat_enabled: boolean
          vat_label: string
          vat_percentage: number
        }
        ComputedFields: never
        Insert: {
          currency?: string
          market: string
          updated_at?: string
          updated_by?: string | null
          vat_enabled?: boolean
          vat_label?: string
          vat_percentage?: number
        }
        Update: {
          currency?: string
          market?: string
          updated_at?: string
          updated_by?: string | null
          vat_enabled?: boolean
          vat_label?: string
          vat_percentage?: number
        }
        Relationships: []
      }
      marketing_photo_notifications: {
        Row: {
          claimed_at: string
          error_message: string | null
          inspection_id: string
          message_ts: string | null
          sent_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string
          error_message?: string | null
          inspection_id: string
          message_ts?: string | null
          sent_at?: string | null
          status: string
        }
        Update: {
          claimed_at?: string
          error_message?: string | null
          inspection_id?: string
          message_ts?: string | null
          sent_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_photo_notifications_inspection_id_fkey"
            columns: ["inspection_id"]
            isOneToOne: true
            referencedRelation: "inspections"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          approval_status: string
          contractor_id: string | null
          country_code: string | null
          created_at: string
          email: string
          full_name: string
          id: string
          is_active: boolean
          market: string | null
          markets: string[]
          phone: string | null
          role: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approval_status?: string
          contractor_id?: string | null
          country_code?: string | null
          created_at?: string
          email: string
          full_name: string
          id: string
          is_active?: boolean
          market?: string | null
          markets?: string[]
          phone?: string | null
          role: string
          updated_at?: string
        }
        Update: {
          approval_status?: string
          contractor_id?: string | null
          country_code?: string | null
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          is_active?: boolean
          market?: string | null
          markets?: string[]
          phone?: string | null
          role?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_contractor_id_fkey"
            columns: ["contractor_id"]
            isOneToOne: false
            referencedRelation: "contractors"
            referencedColumns: ["id"]
          },
        ]
      }
      quotation_final_settlements: {
        Row: {
          approved_subtotal: number
          created_at: string
          created_by: string | null
          currency: string
          final_subtotal: number
          final_total: number
          id: string
          inspection_id: string
          lines_json: NonNullable<Json>
          note: string | null
          vat_percentage: number
          version_number: number
          work_order_id: string
        }
        ComputedFields: never
        Insert: {
          approved_subtotal: number
          created_at?: string
          created_by?: string | null
          currency: string
          final_subtotal: number
          final_total: number
          id?: string
          inspection_id: string
          lines_json: NonNullable<Json>
          note?: string | null
          vat_percentage?: number
          version_number: number
          work_order_id: string
        }
        Update: {
          approved_subtotal?: number
          created_at?: string
          created_by?: string | null
          currency?: string
          final_subtotal?: number
          final_total?: number
          id?: string
          inspection_id?: string
          lines_json?: NonNullable<Json>
          note?: string | null
          vat_percentage?: number
          version_number?: number
          work_order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quotation_final_settlements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotation_final_settlements_inspection_id_fkey"
            columns: ["inspection_id"]
            isOneToOne: false
            referencedRelation: "inspections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotation_final_settlements_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "inspection_work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      quotation_work_order_changes: {
        Row: {
          after_json: Json | null
          applied_at: string | null
          before_json: Json | null
          comment: string | null
          decided_at: string | null
          decision: string | null
          id: string
          kind: string
          repair_item_id: string
          revision_id: string
        }
        ComputedFields: never
        Insert: {
          after_json?: Json | null
          applied_at?: string | null
          before_json?: Json | null
          comment?: string | null
          decided_at?: string | null
          decision?: string | null
          id?: string
          kind: string
          repair_item_id: string
          revision_id: string
        }
        Update: {
          after_json?: Json | null
          applied_at?: string | null
          before_json?: Json | null
          comment?: string | null
          decided_at?: string | null
          decision?: string | null
          id?: string
          kind?: string
          repair_item_id?: string
          revision_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quotation_work_order_changes_revision_id_fkey"
            columns: ["revision_id"]
            isOneToOne: false
            referencedRelation: "quotation_work_order_revisions"
            referencedColumns: ["id"]
          },
        ]
      }
      quotation_work_order_revisions: {
        Row: {
          created_at: string
          created_by: string
          id: string
          inspection_id: string
          original_feedback_status: string | null
          original_inspection_status: string | null
          reason: string
          report_version_id: string | null
          resolved_at: string | null
          status: string
          submitted_at: string | null
          submitter_name: string | null
          updated_at: string
          work_order_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          inspection_id: string
          original_feedback_status?: string | null
          original_inspection_status?: string | null
          reason?: string
          report_version_id?: string | null
          resolved_at?: string | null
          status?: string
          submitted_at?: string | null
          submitter_name?: string | null
          updated_at?: string
          work_order_id: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          inspection_id?: string
          original_feedback_status?: string | null
          original_inspection_status?: string | null
          reason?: string
          report_version_id?: string | null
          resolved_at?: string | null
          status?: string
          submitted_at?: string | null
          submitter_name?: string | null
          updated_at?: string
          work_order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quotation_work_order_revisions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotation_work_order_revisions_inspection_id_fkey"
            columns: ["inspection_id"]
            isOneToOne: false
            referencedRelation: "inspections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotation_work_order_revisions_report_version_id_fkey"
            columns: ["report_version_id"]
            isOneToOne: false
            referencedRelation: "inspection_report_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotation_work_order_revisions_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "inspection_work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      rent_manager_availability_history: {
        Row: {
          available_from: string
          changed_by: string | null
          created_at: string
          id: string
          inspection_id: string
          previous_date: string | null
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          available_from: string
          changed_by?: string | null
          created_at?: string
          id?: string
          inspection_id: string
          previous_date?: string | null
          reason?: string | null
        }
        Update: {
          available_from?: string
          changed_by?: string | null
          created_at?: string
          id?: string
          inspection_id?: string
          previous_date?: string | null
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rent_manager_availability_history_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rent_manager_availability_history_inspection_id_fkey"
            columns: ["inspection_id"]
            isOneToOne: false
            referencedRelation: "inspections"
            referencedColumns: ["id"]
          },
        ]
      }
      rent_manager_dispatch_config: {
        Row: {
          endpoint: string
          id: boolean
        }
        ComputedFields: never
        Insert: {
          endpoint: string
          id?: boolean
        }
        Update: {
          endpoint?: string
          id?: boolean
        }
        Relationships: []
      }
      rent_manager_dispatch_wakes: {
        Row: {
          expires_at: string
          id: string
        }
        ComputedFields: never
        Insert: {
          expires_at?: string
          id?: string
        }
        Update: {
          expires_at?: string
          id?: string
        }
        Relationships: []
      }
      rent_manager_outbox: {
        Row: {
          attempts: number
          claim_id: string | null
          created_at: string
          event_id: string
          event_type: string
          external_object_id: string
          id: string
          inspection_id: string
          last_error: string | null
          next_attempt_at: string | null
          payload: NonNullable<Json>
          photo_objects: NonNullable<Json>
          report_tokens: NonNullable<Json>
          response_body: Json | null
          response_status: number | null
          rm_inspection_id: string
          sending_at: string | null
          sent_at: string | null
          simulated_at: string | null
          simulated_attempts: number
          simulated_claim_id: string | null
          simulated_last_error: string | null
          simulated_next_attempt_at: string | null
          simulated_payload: Json | null
          simulated_response: Json | null
          simulated_response_status: number | null
          simulated_sending_at: string | null
          simulated_status: string
          status: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          claim_id?: string | null
          created_at?: string
          event_id?: string
          event_type: string
          external_object_id: string
          id?: string
          inspection_id: string
          last_error?: string | null
          next_attempt_at?: string | null
          payload: NonNullable<Json>
          photo_objects?: NonNullable<Json>
          report_tokens?: NonNullable<Json>
          response_body?: Json | null
          response_status?: number | null
          rm_inspection_id: string
          sending_at?: string | null
          sent_at?: string | null
          simulated_at?: string | null
          simulated_attempts?: number
          simulated_claim_id?: string | null
          simulated_last_error?: string | null
          simulated_next_attempt_at?: string | null
          simulated_payload?: Json | null
          simulated_response?: Json | null
          simulated_response_status?: number | null
          simulated_sending_at?: string | null
          simulated_status?: string
          status?: string
        }
        Update: {
          attempts?: number
          claim_id?: string | null
          created_at?: string
          event_id?: string
          event_type?: string
          external_object_id?: string
          id?: string
          inspection_id?: string
          last_error?: string | null
          next_attempt_at?: string | null
          payload?: NonNullable<Json>
          photo_objects?: NonNullable<Json>
          report_tokens?: NonNullable<Json>
          response_body?: Json | null
          response_status?: number | null
          rm_inspection_id?: string
          sending_at?: string | null
          sent_at?: string | null
          simulated_at?: string | null
          simulated_attempts?: number
          simulated_claim_id?: string | null
          simulated_last_error?: string | null
          simulated_next_attempt_at?: string | null
          simulated_payload?: Json | null
          simulated_response?: Json | null
          simulated_response_status?: number | null
          simulated_sending_at?: string | null
          simulated_status?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "rent_manager_outbox_inspection_id_fkey"
            columns: ["inspection_id"]
            isOneToOne: false
            referencedRelation: "inspections"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_catalog_categories: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      repair_catalog_item_contractor_prices: {
        Row: {
          contractor_id: string
          created_at: string
          currency: string
          id: string
          price: number
          repair_catalog_item_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contractor_id: string
          created_at?: string
          currency?: string
          id?: string
          price?: number
          repair_catalog_item_id: string
          updated_at?: string
        }
        Update: {
          contractor_id?: string
          created_at?: string
          currency?: string
          id?: string
          price?: number
          repair_catalog_item_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "repair_catalog_item_contractor_pric_repair_catalog_item_id_fkey"
            columns: ["repair_catalog_item_id"]
            isOneToOne: false
            referencedRelation: "repair_catalog_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_catalog_item_contractor_prices_contractor_id_fkey"
            columns: ["contractor_id"]
            isOneToOne: false
            referencedRelation: "contractors"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_catalog_items: {
        Row: {
          base_price: number
          category_id: string
          created_at: string
          created_by: string | null
          currency: string
          description: string | null
          id: string
          internal_notes: string | null
          is_active: boolean
          market: string | null
          name: string
          owner_friendly_name: string | null
          pricing_type: string
          unit: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          base_price?: number
          category_id: string
          created_at?: string
          created_by?: string | null
          currency?: string
          description?: string | null
          id?: string
          internal_notes?: string | null
          is_active?: boolean
          market?: string | null
          name: string
          owner_friendly_name?: string | null
          pricing_type?: string
          unit?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          base_price?: number
          category_id?: string
          created_at?: string
          created_by?: string | null
          currency?: string
          description?: string | null
          id?: string
          internal_notes?: string | null
          is_active?: boolean
          market?: string | null
          name?: string
          owner_friendly_name?: string | null
          pricing_type?: string
          unit?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "repair_catalog_items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "repair_catalog_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_catalog_items_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_catalog_items_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      slack_notifications_log: {
        Row: {
          error_message: string | null
          event_type: string
          id: string
          inspection_id: string
          recipient_email: string | null
          recipient_slack_user_id: string | null
          sent_at: string
          slack_channel: string | null
          slack_message_ts: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          error_message?: string | null
          event_type: string
          id?: string
          inspection_id: string
          recipient_email?: string | null
          recipient_slack_user_id?: string | null
          sent_at?: string
          slack_channel?: string | null
          slack_message_ts?: string | null
          status?: string
        }
        Update: {
          error_message?: string | null
          event_type?: string
          id?: string
          inspection_id?: string
          recipient_email?: string | null
          recipient_slack_user_id?: string | null
          sent_at?: string
          slack_channel?: string | null
          slack_message_ts?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "slack_notifications_log_inspection_id_fkey"
            columns: ["inspection_id"]
            isOneToOne: false
            referencedRelation: "inspections"
            referencedColumns: ["id"]
          },
        ]
      }
      system_health_state: {
        Row: {
          detail: string | null
          id: string
          last_checked_at: string
          last_notified_at: string | null
          since: string
          status: string
        }
        ComputedFields: never
        Insert: {
          detail?: string | null
          id?: string
          last_checked_at?: string
          last_notified_at?: string | null
          since?: string
          status?: string
        }
        Update: {
          detail?: string | null
          id?: string
          last_checked_at?: string
          last_notified_at?: string | null
          since?: string
          status?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: string
          user_id: string
        }
        Update: {
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      work_order_execution_reports: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          inspection_id: string
          note: string | null
          payload_json: NonNullable<Json>
          version_number: number
          work_order_id: string
          work_order_status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          inspection_id: string
          note?: string | null
          payload_json: NonNullable<Json>
          version_number: number
          work_order_id: string
          work_order_status: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          inspection_id?: string
          note?: string | null
          payload_json?: NonNullable<Json>
          version_number?: number
          work_order_id?: string
          work_order_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_order_execution_reports_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_order_execution_reports_inspection_id_fkey"
            columns: ["inspection_id"]
            isOneToOne: false
            referencedRelation: "inspections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_order_execution_reports_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "inspection_work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      work_order_final_checks: {
        Row: {
          checked_by: string | null
          comment: string | null
          created_at: string
          id: string
          inspection_id: string
          photo_path: string | null
          result: string
          work_order_id: string
          work_order_item_id: string
        }
        ComputedFields: never
        Insert: {
          checked_by?: string | null
          comment?: string | null
          created_at?: string
          id?: string
          inspection_id: string
          photo_path?: string | null
          result: string
          work_order_id: string
          work_order_item_id: string
        }
        Update: {
          checked_by?: string | null
          comment?: string | null
          created_at?: string
          id?: string
          inspection_id?: string
          photo_path?: string | null
          result?: string
          work_order_id?: string
          work_order_item_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_order_final_checks_inspection_id_fkey"
            columns: ["inspection_id"]
            isOneToOne: false
            referencedRelation: "inspections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_order_final_checks_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "inspection_work_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_order_final_checks_work_order_item_id_fkey"
            columns: ["work_order_item_id"]
            isOneToOne: false
            referencedRelation: "inspection_work_order_items"
            referencedColumns: ["id"]
          },
        ]
      }
      work_order_proposals: {
        Row: {
          comment: string | null
          created_at: string
          created_by: string | null
          decided_at: string | null
          decided_by: string | null
          decision_note: string | null
          id: string
          inspection_id: string
          inspection_section_id: string | null
          photo_path: string | null
          proposed_cost: number
          repair_item_id: string | null
          status: string
          title: string
          work_order_id: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          id?: string
          inspection_id: string
          inspection_section_id?: string | null
          photo_path?: string | null
          proposed_cost?: number
          repair_item_id?: string | null
          status?: string
          title: string
          work_order_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          id?: string
          inspection_id?: string
          inspection_section_id?: string | null
          photo_path?: string | null
          proposed_cost?: number
          repair_item_id?: string | null
          status?: string
          title?: string
          work_order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_order_proposals_inspection_id_fkey"
            columns: ["inspection_id"]
            isOneToOne: false
            referencedRelation: "inspections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_order_proposals_inspection_section_id_fkey"
            columns: ["inspection_section_id"]
            isOneToOne: false
            referencedRelation: "inspection_sections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_order_proposals_repair_item_id_fkey"
            columns: ["repair_item_id"]
            isOneToOne: false
            referencedRelation: "inspection_repair_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_order_proposals_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "inspection_work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_work_order: { Args: { p_work_order_id: string }; Returns: Json }
      ack_ftr_cleared: { Args: { p_id: string }; Returns: undefined }
      advisor_can_read_marketing_object: {
        Args: { p_bucket: string; p_path: string }
        Returns: boolean
      }
      advisor_can_read_marketing_photo: {
        Args: { p_inspection_id: string }
        Returns: boolean
      }
      aq_assign: {
        Args: {
          p_contractor_id?: string
          p_external?: Json
          p_id: string
          p_lines: string[]
        }
        Returns: string
      }
      aq_can_manage: { Args: { p_inspection_id: string }; Returns: boolean }
      aq_can_work: { Args: { p_order_id: string }; Returns: boolean }
      aq_cancel: {
        Args: { p_id: string; p_reason: string }
        Returns: undefined
      }
      aq_decide: {
        Args: {
          p_decisions: Json
          p_name: string
          p_property_id: string
          p_token: string
        }
        Returns: Json
      }
      aq_decide_original: {
        Args: {
          p_decisions: Json
          p_name: string
          p_property_id: string
          p_token: string
        }
        Returns: Json
      }
      aq_document: {
        Args: { p_kind: string; p_order_id: string }
        Returns: string
      }
      aq_evidence_access: {
        Args: { p_path: string; p_write: boolean }
        Returns: boolean
      }
      aq_order_action: {
        Args: { p_action: string; p_data?: Json; p_order_id: string }
        Returns: undefined
      }
      aq_public: {
        Args: { p_property_id: string; p_token: string }
        Returns: Json
      }
      aq_public_original: {
        Args: { p_property_id: string; p_token: string }
        Returns: Json
      }
      aq_publish: { Args: { p_id: string }; Returns: string }
      aq_reassign: {
        Args: {
          p_contractor_id: string
          p_external: Json
          p_item_ids: string[]
          p_order_id: string
          p_reason: string
        }
        Returns: string
      }
      aq_revise: {
        Args: {
          p_item_id: string
          p_order_id: string
          p_reason: string
          p_values: Json
        }
        Returns: string
      }
      aq_revision_decide: {
        Args: {
          p_decisions: Json
          p_name: string
          p_property_id: string
          p_token: string
        }
        Returns: Json
      }
      aq_revision_public: {
        Args: { p_property_id: string; p_token: string }
        Returns: Json
      }
      aq_save: {
        Args: { p_data: Json; p_id: string; p_inspection_id: string }
        Returns: string
      }
      aq_save_once: {
        Args: {
          p_data: Json
          p_id: string
          p_inspection_id: string
          p_request_id: string
        }
        Returns: string
      }
      assign_additional_work_order: {
        Args: {
          p_contractor_id: string
          p_inspection_id: string
          p_repair_item_ids: string[]
        }
        Returns: string
      }
      assign_work_order: {
        Args: { p_contractor_id: string; p_inspection_id: string }
        Returns: string
      }
      authorize_quotation_revision: {
        Args: { p_inspection_id: string }
        Returns: undefined
      }
      can_read_key_movements: {
        Args: { p_inspection_id: string }
        Returns: boolean
      }
      claim_marketing_photo_notification: {
        Args: { p_inspection_id: string }
        Returns: boolean
      }
      contractor_can_read_work_evidence: {
        Args: { p_inspection_id: string }
        Returns: boolean
      }
      contractor_inspection_summaries: {
        Args: { p_ids: string[] }
        Returns: {
          address: string
          id: string
          inspection_type: string
          market: string
          property_id: string
          property_name: string
        }[]
      }
      contractor_published_findings_report: {
        Args: { p_work_order_id: string }
        Returns: Json
      }
      contractor_reject_work_order: {
        Args: { p_reason: string; p_work_order_id: string }
        Returns: Json
      }
      create_execution_report_version: {
        Args: { p_note?: string; p_work_order_id: string }
        Returns: string
      }
      create_final_settlement: {
        Args: { p_lines: Json; p_note?: string; p_work_order_id: string }
        Returns: string
      }
      create_inspection_from_event: {
        Args: { p_event_id: string }
        Returns: {
          error_detail: string
          failure_reason: string
          inspection_id: string
        }[]
      }
      current_contractor_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      decide_work_order_proposal: {
        Args: {
          p_approve: boolean
          p_note?: string
          p_owner_price?: number
          p_proposal_id: string
        }
        Returns: string
      }
      discard_quotation_revision: {
        Args: { p_change_id?: string; p_revision_id: string }
        Returns: undefined
      }
      executive_force_close_owner_feedback: {
        Args: { p_inspection_id: string; p_note?: string; p_reason: string }
        Returns: Json
      }
      finalize_inspection: {
        Args: { p_force?: boolean; p_inspection_id: string; p_note?: string }
        Returns: Json
      }
      ftr_archive_checkout: {
        Args: { p_inspection_id: string }
        Returns: string
      }
      ftr_restore_checkout: {
        Args: { p_date: string; p_inspection_id: string }
        Returns: string
      }
      get_advisor_performance: {
        Args: { p_market?: string }
        Returns: {
          assigned: number
          avg_active_minutes: number
          completed: number
          fields_filled: number
          in_progress: number
          inspector_id: string
          inspector_name: string
          last_activity_at: string
          median_active_minutes: number
          median_hours_to_submit: number
          photos: number
          photos_per_inspection: number
        }[]
      }
      get_assigned_marketing_photos: {
        Args: { p_checkin_id: string }
        Returns: Json
      }
      get_executive_performance:
        | {
            Args: Record<PropertyKey, never>
            Returns: {
              assigned: number
              client_amount: number
              contractor_cost: number
              executive_id: string
              executive_name: string
              inspections_with_items: number
              inspections_with_versions: number
              items_per_inspection: number
              margin_pct: number
              median_days_owner_response: number
              median_hours_to_publish: number
              median_hours_to_review: number
              owner_accepted: number
              owner_no_response: number
              owner_responded: number
              published: number
              repair_items: number
              report_versions: number
              versions_per_report: number
            }[]
          }
        | {
            Args: { p_market?: string }
            Returns: {
              assigned: number
              client_amount: number
              contractor_cost: number
              executive_id: string
              executive_name: string
              inspections_with_items: number
              inspections_with_versions: number
              items_per_inspection: number
              margin_pct: number
              median_days_owner_response: number
              median_hours_to_publish: number
              median_hours_to_review: number
              owner_accepted: number
              owner_no_response: number
              owner_responded: number
              published: number
              repair_items: number
              report_versions: number
              versions_per_report: number
            }[]
          }
      get_hunter_captaciones: {
        Args: { p_market?: string; p_offset?: number; p_search?: string }
        Returns: Json
      }
      get_hunter_marketing_photos: {
        Args: { p_captacion_id: string }
        Returns: Json
      }
      get_inspection_hubspot_deal_url: {
        Args: { p_inspection_id: string }
        Returns: string
      }
      get_inspector_performance:
        | {
            Args: Record<PropertyKey, never>
            Returns: {
              assigned: number
              avg_active_minutes: number
              completed: number
              fields_filled: number
              in_progress: number
              inspector_id: string
              inspector_name: string
              last_activity_at: string
              median_active_minutes: number
              median_hours_to_submit: number
              photos: number
              photos_per_inspection: number
            }[]
          }
        | {
            Args: { p_market?: string }
            Returns: {
              assigned: number
              avg_active_minutes: number
              completed: number
              fields_filled: number
              in_progress: number
              inspector_id: string
              inspector_name: string
              last_activity_at: string
              median_active_minutes: number
              median_hours_to_submit: number
              photos: number
              photos_per_inspection: number
            }[]
          }
      get_published_report: {
        Args: { p_property_id: string; p_token: string }
        Returns: Json
      }
      get_quotation_revision_public: {
        Args: { p_property_id: string; p_token: string }
        Returns: Json
      }
      get_user_role: { Args: { _user_id: string }; Returns: string }
      has_role: { Args: { _role: string; _user_id: string }; Returns: boolean }
      hunter_can_read_marketing_object: {
        Args: { p_bucket: string; p_path: string }
        Returns: boolean
      }
      is_comercial: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_hunter: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_visible_checkout_for_comercial: {
        Args: { _inspection_id: string }
        Returns: boolean
      }
      key_movement_error: {
        Args: { p: Json; p_today: string }
        Returns: string
      }
      key_movement_insert: {
        Args: {
          p_client_id?: string
          p_data: Json
          p_inspection_id: string
          p_origin: string
          p_work_order_id?: string
        }
        Returns: string
      }
      my_final_check_assignments: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      publish_quotation_version: {
        Args: { p_inspection_id: string; p_payload: Json }
        Returns: Json
      }
      purge_inspections: { Args: { p_ids: string[] }; Returns: number }
      quotation_revision_effective_payload: {
        Args: { p_payload: Json; p_revision_id: string }
        Returns: Json
      }
      reassign_work_order: {
        Args: { p_contractor_id: string; p_work_order_id: string }
        Returns: Json
      }
      receiver_type_allowed: {
        Args: { _inspection_type: string }
        Returns: boolean
      }
      recompute_inspection_work_status: {
        Args: { p_inspection_id: string }
        Returns: string
      }
      record_final_check:
        | {
            Args: { p_comment: string; p_complies: boolean; p_item_id: string }
            Returns: Json
          }
        | {
            Args: {
              p_comment: string
              p_complies: boolean
              p_item_id: string
              p_photo_path: string
            }
            Returns: Json
          }
      record_key_movement: {
        Args: {
          p_client_id?: string
          p_data: Json
          p_inspection_id: string
          p_origin: string
        }
        Returns: string
      }
      repair_item_ready_for_work: {
        Args: { p_repair_item_id: string }
        Returns: boolean
      }
      review_work_order: {
        Args: { p_approve: boolean; p_note?: string; p_work_order_id: string }
        Returns: Json
      }
      rm_claim_outbox: {
        Args: { p_limit?: number }
        Returns: {
          attempts: number
          claim_id: string | null
          created_at: string
          event_id: string
          event_type: string
          external_object_id: string
          id: string
          inspection_id: string
          last_error: string | null
          next_attempt_at: string | null
          payload: NonNullable<Json>
          photo_objects: NonNullable<Json>
          report_tokens: NonNullable<Json>
          response_body: Json | null
          response_status: number | null
          rm_inspection_id: string
          sending_at: string | null
          sent_at: string | null
          simulated_at: string | null
          simulated_attempts: number
          simulated_claim_id: string | null
          simulated_last_error: string | null
          simulated_next_attempt_at: string | null
          simulated_payload: Json | null
          simulated_response: Json | null
          simulated_response_status: number | null
          simulated_sending_at: string | null
          simulated_status: string
          status: string
        }[]
        SetofOptions: {
          from: "*"
          to: "rent_manager_outbox"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      rm_claim_simulated: {
        Args: { p_limit?: number }
        Returns: {
          attempts: number
          claim_id: string | null
          created_at: string
          event_id: string
          event_type: string
          external_object_id: string
          id: string
          inspection_id: string
          last_error: string | null
          next_attempt_at: string | null
          payload: NonNullable<Json>
          photo_objects: NonNullable<Json>
          report_tokens: NonNullable<Json>
          response_body: Json | null
          response_status: number | null
          rm_inspection_id: string
          sending_at: string | null
          sent_at: string | null
          simulated_at: string | null
          simulated_attempts: number
          simulated_claim_id: string | null
          simulated_last_error: string | null
          simulated_next_attempt_at: string | null
          simulated_payload: Json | null
          simulated_response: Json | null
          simulated_response_status: number | null
          simulated_sending_at: string | null
          simulated_status: string
          status: string
        }[]
        SetofOptions: {
          from: "*"
          to: "rent_manager_outbox"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      rm_commercial_ready: {
        Args: { p_inspection_id: string }
        Returns: undefined
      }
      rm_configure_dispatch: { Args: { p_url: string }; Returns: undefined }
      rm_consume_wake: { Args: { p_id: string }; Returns: boolean }
      rm_enqueue: {
        Args: {
          p_data?: Json
          p_event_type: string
          p_inspection_id: string
          p_photos?: Json
        }
        Returns: string
      }
      rm_move_availability: {
        Args: { p_date: string; p_id: string; p_reason?: string }
        Returns: undefined
      }
      rm_require_actor: {
        Args: { p_id: string; p_kind: string }
        Returns: undefined
      }
      rm_reschedule_inspection: {
        Args: { p_date: string; p_id: string; p_reason: string }
        Returns: string
      }
      rm_retry_outbox: {
        Args: { p_id?: string; p_stalled?: boolean }
        Returns: number
      }
      rm_save_visit_availability: {
        Args: { p_choice: string; p_id: string; p_visit_date: string }
        Returns: undefined
      }
      rm_sync_dispatch_schedule: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      rm_test_advance: {
        Args: {
          p_contractor?: string
          p_date?: string
          p_executive?: string
          p_id: string
          p_inspector?: string
          p_step: string
        }
        Returns: Json
      }
      rm_test_replace_final_photos: {
        Args: { p_inspection_id: string; p_paths: string[] }
        Returns: Json
      }
      rm_visit_enabled: { Args: { p_id: string }; Returns: boolean }
      rm_wake_dispatch: { Args: Record<PropertyKey, never>; Returns: undefined }
      save_quotation_revision_change: {
        Args: {
          p_kind: string
          p_reason: string
          p_repair_item_id: string
          p_revision_id: string
          p_values: Json
        }
        Returns: string
      }
      set_internal_user_role: {
        Args: { p_approve?: boolean; p_role: string; p_user_id: string }
        Returns: undefined
      }
      set_work_item_vacancy_type: {
        Args: { p_item_id: string; p_type: string }
        Returns: undefined
      }
      set_work_order_final_inspector: {
        Args: { p_profile_id: string; p_work_order_id: string }
        Returns: undefined
      }
      set_work_order_message: {
        Args: { p_message: string; p_work_order_id: string }
        Returns: undefined
      }
      start_quotation_revision: {
        Args: { p_inspection_id: string }
        Returns: string
      }
      submit_owner_feedback: {
        Args: {
          p_decisions: Json
          p_property_id: string
          p_submitter_name: string
          p_token: string
        }
        Returns: Json
      }
      submit_quotation_revision: {
        Args: { p_reason: string; p_revision_id: string }
        Returns: Json
      }
      submit_quotation_revision_decisions: {
        Args: {
          p_decisions: Json
          p_property_id: string
          p_submitter_name: string
          p_token: string
        }
        Returns: Json
      }
      submit_work_order: {
        Args: {
          p_keys_lock_code?: string
          p_keys_lock_number?: string
          p_keys_status?: string
          p_signature_data: string
          p_signer_name: string
          p_work_order_id: string
        }
        Returns: Json
      }
      submit_work_order_with_keys: {
        Args: {
          p_keys: Json
          p_signature_data: string
          p_signer_name: string
          p_work_order_id: string
        }
        Returns: Json
      }
      user_has_market: {
        Args: { _market: string; _user_id: string }
        Returns: boolean
      }
      user_markets: { Args: { _user_id: string }; Returns: string[] }
      with_unit_in_address: {
        Args: { _text: string; _unit: string }
        Returns: string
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
