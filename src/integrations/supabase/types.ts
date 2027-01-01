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
      accepted_terms_log: {
        Row: {
          accepted_at: string
          created_at: string | null
          id: string
          partner_id: string
          partner_name: string
          request_id: string
          terms_pdf_path: string | null
          terms_type: string
          terms_version: string
        }
        Insert: {
          accepted_at: string
          created_at?: string | null
          id?: string
          partner_id: string
          partner_name: string
          request_id: string
          terms_pdf_path?: string | null
          terms_type: string
          terms_version: string
        }
        Update: {
          accepted_at?: string
          created_at?: string | null
          id?: string
          partner_id?: string
          partner_name?: string
          request_id?: string
          terms_pdf_path?: string | null
          terms_type?: string
          terms_version?: string
        }
        Relationships: [
          {
            foreignKeyName: "accepted_terms_log_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "program_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      accommodation_quote_extras: {
        Row: {
          category: string | null
          commission_percentage: number | null
          created_at: string | null
          description: string | null
          id: string
          name: string
          notes: string | null
          price_includes_vat: boolean | null
          pricing_type: string
          quantity: number
          quote_id: string
          service_date: string | null
          service_time: string | null
          sort_order: number | null
          source: string | null
          source_invoice_id: string | null
          unit_price: number
          updated_at: string | null
          vat_rate: number | null
        }
        Insert: {
          category?: string | null
          commission_percentage?: number | null
          created_at?: string | null
          description?: string | null
          id?: string
          name: string
          notes?: string | null
          price_includes_vat?: boolean | null
          pricing_type?: string
          quantity?: number
          quote_id: string
          service_date?: string | null
          service_time?: string | null
          sort_order?: number | null
          source?: string | null
          source_invoice_id?: string | null
          unit_price: number
          updated_at?: string | null
          vat_rate?: number | null
        }
        Update: {
          category?: string | null
          commission_percentage?: number | null
          created_at?: string | null
          description?: string | null
          id?: string
          name?: string
          notes?: string | null
          price_includes_vat?: boolean | null
          pricing_type?: string
          quantity?: number
          quote_id?: string
          service_date?: string | null
          service_time?: string | null
          sort_order?: number | null
          source?: string | null
          source_invoice_id?: string | null
          unit_price?: number
          updated_at?: string | null
          vat_rate?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "accommodation_quote_extras_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "accommodation_quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      accommodation_quote_history: {
        Row: {
          conditions: string | null
          created_at: string
          description: string | null
          forwarded_at: string | null
          id: string
          includes: Json | null
          number_of_guests: number | null
          price_per_person_per_night: number | null
          price_total: number | null
          quote_attachment_filename: string | null
          quote_attachment_path: string | null
          quote_id: string
          room_configuration: Json | null
          selected_at: string | null
          submitted_at: string | null
          version: number
        }
        Insert: {
          conditions?: string | null
          created_at?: string
          description?: string | null
          forwarded_at?: string | null
          id?: string
          includes?: Json | null
          number_of_guests?: number | null
          price_per_person_per_night?: number | null
          price_total?: number | null
          quote_attachment_filename?: string | null
          quote_attachment_path?: string | null
          quote_id: string
          room_configuration?: Json | null
          selected_at?: string | null
          submitted_at?: string | null
          version?: number
        }
        Update: {
          conditions?: string | null
          created_at?: string
          description?: string | null
          forwarded_at?: string | null
          id?: string
          includes?: Json | null
          number_of_guests?: number | null
          price_per_person_per_night?: number | null
          price_total?: number | null
          quote_attachment_filename?: string | null
          quote_attachment_path?: string | null
          quote_id?: string
          room_configuration?: Json | null
          selected_at?: string | null
          submitted_at?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "accommodation_quote_history_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "accommodation_quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      accommodation_quotes: {
        Row: {
          accommodation_name: string
          actual_invoiced_excl_vat: number | null
          auto_closed_reason: string | null
          board_notes: string | null
          board_type: string | null
          commission_amount: number | null
          commission_exempt: boolean
          commission_exempt_at: string | null
          commission_exempt_by: string | null
          commission_exempt_reason: string | null
          commission_invoice_id: string | null
          commission_invoiced_at: string | null
          commission_percentage: number | null
          commission_status: string | null
          fb_base_excl_vat: number | null
          fb_base_note: string | null
          fb_base_source: string | null
          conditions: string | null
          created_at: string
          customer_signature_name: string | null
          customer_terms_accepted_at: string | null
          customer_terms_ip: string | null
          description: string | null
          deviation_reason: string | null
          forwarded_at: string | null
          headcount_change_requested_at: string | null
          headcount_confirmed_at: string | null
          headcount_proposal: Json | null
          id: string
          images: Json
          includes: Json | null
          invoiced_amount: number | null
          invoiced_date: string | null
          invoiced_file_path: string | null
          invoiced_billed_to: string
          invoiced_number: string | null
          partner_id: string
          partner_notes: string | null
          price_includes_vat: boolean | null
          price_per_person_per_night: number | null
          price_total: number
          priced_for_guests: number | null
          proforma_amount_excl_vat: number | null
          proforma_commission: number | null
          proforma_deadline: string | null
          proforma_sent_at: string | null
          proposed_arrival_date: string | null
          proposed_departure_date: string | null
          purchase_invoice_id: string | null
          purchase_room_cost_incl_vat: number | null
          quote_attachment_filename: string | null
          quote_attachment_path: string | null
          quote_external_url: string | null
          request_id: string
          reset_reason: string | null
          room_configuration: Json | null
          selected_at: string | null
          status: string
          submitted_at: string | null
          updated_at: string
          valid_until: string
          vat_rate: number | null
        }
        Insert: {
          accommodation_name: string
          actual_invoiced_excl_vat?: number | null
          auto_closed_reason?: string | null
          board_notes?: string | null
          board_type?: string | null
          commission_amount?: number | null
          commission_exempt?: boolean
          commission_exempt_at?: string | null
          commission_exempt_by?: string | null
          commission_exempt_reason?: string | null
          commission_invoice_id?: string | null
          commission_invoiced_at?: string | null
          commission_percentage?: number | null
          commission_status?: string | null
          fb_base_excl_vat?: number | null
          fb_base_note?: string | null
          fb_base_source?: string | null
          conditions?: string | null
          created_at?: string
          customer_signature_name?: string | null
          customer_terms_accepted_at?: string | null
          customer_terms_ip?: string | null
          description?: string | null
          deviation_reason?: string | null
          forwarded_at?: string | null
          headcount_change_requested_at?: string | null
          headcount_confirmed_at?: string | null
          headcount_proposal?: Json | null
          id?: string
          images?: Json
          includes?: Json | null
          invoiced_amount?: number | null
          invoiced_date?: string | null
          invoiced_file_path?: string | null
          invoiced_billed_to?: string
          invoiced_number?: string | null
          partner_id: string
          partner_notes?: string | null
          price_includes_vat?: boolean | null
          price_per_person_per_night?: number | null
          price_total: number
          priced_for_guests?: number | null
          proforma_amount_excl_vat?: number | null
          proforma_commission?: number | null
          proforma_deadline?: string | null
          proforma_sent_at?: string | null
          proposed_arrival_date?: string | null
          proposed_departure_date?: string | null
          purchase_invoice_id?: string | null
          purchase_room_cost_incl_vat?: number | null
          quote_attachment_filename?: string | null
          quote_attachment_path?: string | null
          quote_external_url?: string | null
          request_id: string
          reset_reason?: string | null
          room_configuration?: Json | null
          selected_at?: string | null
          status?: string
          submitted_at?: string | null
          updated_at?: string
          valid_until: string
          vat_rate?: number | null
        }
        Update: {
          accommodation_name?: string
          actual_invoiced_excl_vat?: number | null
          auto_closed_reason?: string | null
          board_notes?: string | null
          board_type?: string | null
          commission_amount?: number | null
          commission_exempt?: boolean
          commission_exempt_at?: string | null
          commission_exempt_by?: string | null
          commission_exempt_reason?: string | null
          commission_invoice_id?: string | null
          commission_invoiced_at?: string | null
          commission_percentage?: number | null
          commission_status?: string | null
          fb_base_excl_vat?: number | null
          fb_base_note?: string | null
          fb_base_source?: string | null
          conditions?: string | null
          created_at?: string
          customer_signature_name?: string | null
          customer_terms_accepted_at?: string | null
          customer_terms_ip?: string | null
          description?: string | null
          deviation_reason?: string | null
          forwarded_at?: string | null
          headcount_change_requested_at?: string | null
          headcount_confirmed_at?: string | null
          headcount_proposal?: Json | null
          id?: string
          images?: Json
          includes?: Json | null
          invoiced_amount?: number | null
          invoiced_date?: string | null
          invoiced_file_path?: string | null
          invoiced_billed_to?: string
          invoiced_number?: string | null
          partner_id?: string
          partner_notes?: string | null
          price_includes_vat?: boolean | null
          price_per_person_per_night?: number | null
          price_total?: number
          priced_for_guests?: number | null
          proforma_amount_excl_vat?: number | null
          proforma_commission?: number | null
          proforma_deadline?: string | null
          proforma_sent_at?: string | null
          proposed_arrival_date?: string | null
          proposed_departure_date?: string | null
          purchase_invoice_id?: string | null
          purchase_room_cost_incl_vat?: number | null
          quote_attachment_filename?: string | null
          quote_attachment_path?: string | null
          quote_external_url?: string | null
          request_id?: string
          reset_reason?: string | null
          room_configuration?: Json | null
          selected_at?: string | null
          status?: string
          submitted_at?: string | null
          updated_at?: string
          valid_until?: string
          vat_rate?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "accommodation_quotes_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accommodation_quotes_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accommodation_quotes_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "accommodation_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accommodation_quotes_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "partner_accommodation_requests_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      accommodation_requests: {
        Row: {
          accommodation_type: string
          admin_notes: string | null
          archived_at: string | null
          arrival_date: string | null
          attribution: Json | null
          board_preference: string | null
          budget_range: string | null
          completed_at: string | null
          completed_by: string | null
          completion_status: string | null
          created_at: string
          customer_company: string | null
          customer_email: string
          customer_name: string
          customer_phone: string | null
          customer_token: string
          departure_date: string | null
          dietary_notes: string | null
          expires_at: string
          facilities_required: Json | null
          guest_details_updated_at: string | null
          guest_names: string | null
          id: string
          linked_program_id: string | null
          location_preference: Json | null
          nights_requested: number | null
          number_of_guests: number
          period_text: string | null
          quotes_declined_count: number
          quotes_requested_count: number
          reference_number: string | null
          reopened_reason: string | null
          room_assignment: string | null
          room_count: number | null
          room_occupancy: string | null
          room_types: Json | null
          special_requests: string | null
          status: string
          updated_at: string
          wants_activities: boolean | null
        }
        Insert: {
          accommodation_type?: string
          admin_notes?: string | null
          archived_at?: string | null
          arrival_date?: string | null
          attribution?: Json | null
          board_preference?: string | null
          budget_range?: string | null
          completed_at?: string | null
          completed_by?: string | null
          completion_status?: string | null
          created_at?: string
          customer_company?: string | null
          customer_email: string
          customer_name: string
          customer_phone?: string | null
          customer_token?: string
          departure_date?: string | null
          dietary_notes?: string | null
          expires_at?: string
          facilities_required?: Json | null
          guest_details_updated_at?: string | null
          guest_names?: string | null
          id?: string
          linked_program_id?: string | null
          location_preference?: Json | null
          nights_requested?: number | null
          number_of_guests: number
          period_text?: string | null
          quotes_declined_count?: number
          quotes_requested_count?: number
          reference_number?: string | null
          reopened_reason?: string | null
          room_assignment?: string | null
          room_count?: number | null
          room_occupancy?: string | null
          room_types?: Json | null
          special_requests?: string | null
          status?: string
          updated_at?: string
          wants_activities?: boolean | null
        }
        Update: {
          accommodation_type?: string
          admin_notes?: string | null
          archived_at?: string | null
          arrival_date?: string | null
          attribution?: Json | null
          board_preference?: string | null
          budget_range?: string | null
          completed_at?: string | null
          completed_by?: string | null
          completion_status?: string | null
          created_at?: string
          customer_company?: string | null
          customer_email?: string
          customer_name?: string
          customer_phone?: string | null
          customer_token?: string
          departure_date?: string | null
          dietary_notes?: string | null
          expires_at?: string
          facilities_required?: Json | null
          guest_details_updated_at?: string | null
          guest_names?: string | null
          id?: string
          linked_program_id?: string | null
          location_preference?: Json | null
          nights_requested?: number | null
          number_of_guests?: number
          period_text?: string | null
          quotes_declined_count?: number
          quotes_requested_count?: number
          reference_number?: string | null
          reopened_reason?: string | null
          room_assignment?: string | null
          room_count?: number | null
          room_occupancy?: string | null
          room_types?: Json | null
          special_requests?: string | null
          status?: string
          updated_at?: string
          wants_activities?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "accommodation_requests_linked_program_id_fkey"
            columns: ["linked_program_id"]
            isOneToOne: false
            referencedRelation: "program_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_activity_log: {
        Row: {
          action: string
          created_at: string
          details: Json | null
          entity_id: string | null
          entity_type: string
          id: string
          ip_address: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type: string
          id?: string
          ip_address?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type?: string
          id?: string
          ip_address?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      admin_todos: {
        Row: {
          assigned_to: string | null
          auto_entity_id: string | null
          auto_type: string | null
          completed_at: string | null
          completion_reason: string | null
          created_at: string
          created_by: string | null
          description: string | null
          due_date: string | null
          id: string
          priority: string
          related_partner_id: string | null
          related_request_id: string | null
          snoozed_until: string | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          assigned_to?: string | null
          auto_entity_id?: string | null
          auto_type?: string | null
          completed_at?: string | null
          completion_reason?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: string
          related_partner_id?: string | null
          related_request_id?: string | null
          snoozed_until?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          auto_entity_id?: string | null
          auto_type?: string | null
          completed_at?: string | null
          completion_reason?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: string
          related_partner_id?: string | null
          related_request_id?: string | null
          snoozed_until?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_todos_related_partner_id_fkey"
            columns: ["related_partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_todos_related_partner_id_fkey"
            columns: ["related_partner_id"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_todos_related_request_id_fkey"
            columns: ["related_request_id"]
            isOneToOne: false
            referencedRelation: "program_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_chat_conversations: {
        Row: {
          admin_user_id: string
          created_at: string
          id: string
          last_message_at: string
          title: string | null
        }
        Insert: {
          admin_user_id: string
          created_at?: string
          id?: string
          last_message_at?: string
          title?: string | null
        }
        Update: {
          admin_user_id?: string
          created_at?: string
          id?: string
          last_message_at?: string
          title?: string | null
        }
        Relationships: []
      }
      ai_chat_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          role: string
          tool_calls: Json | null
        }
        Insert: {
          content?: string
          conversation_id: string
          created_at?: string
          id?: string
          role: string
          tool_calls?: Json | null
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          role?: string
          tool_calls?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_chat_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ai_chat_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      app_settings: {
        Row: {
          category: string
          description: string | null
          id: string
          is_public: boolean
          label: string
          updated_at: string
          updated_by: string | null
          value: Json
          value_type: string
        }
        Insert: {
          category: string
          description?: string | null
          id: string
          is_public?: boolean
          label: string
          updated_at?: string
          updated_by?: string | null
          value: Json
          value_type?: string
        }
        Update: {
          category?: string
          description?: string | null
          id?: string
          is_public?: boolean
          label?: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
          value_type?: string
        }
        Relationships: []
      }
      auto_close_run_log: {
        Row: {
          alerted_at: string | null
          created_at: string
          dry_run: boolean
          error_message: string | null
          finished_at: string | null
          id: string
          result: Json | null
          started_at: string
          status: string
          triggered_by: string | null
        }
        Insert: {
          alerted_at?: string | null
          created_at?: string
          dry_run?: boolean
          error_message?: string | null
          finished_at?: string | null
          id?: string
          result?: Json | null
          started_at?: string
          status?: string
          triggered_by?: string | null
        }
        Update: {
          alerted_at?: string | null
          created_at?: string
          dry_run?: boolean
          error_message?: string | null
          finished_at?: string | null
          id?: string
          result?: Json | null
          started_at?: string
          status?: string
          triggered_by?: string | null
        }
        Relationships: []
      }
      bank_statement_lines: {
        Row: {
          amount: number
          booking_date: string | null
          confidence: number | null
          confirmed_at: string | null
          confirmed_by: string | null
          counterparty_iban: string | null
          counterparty_name: string | null
          created_at: string
          currency: string | null
          description: string | null
          direction: string
          end_to_end_id: string | null
          id: string
          matched_invoice_id: string | null
          matched_invoice_type: string | null
          notes: string | null
          remittance_info: string | null
          statement_id: string
          status: string
          suggestions: Json | null
          updated_at: string
          value_date: string | null
        }
        Insert: {
          amount: number
          booking_date?: string | null
          confidence?: number | null
          confirmed_at?: string | null
          confirmed_by?: string | null
          counterparty_iban?: string | null
          counterparty_name?: string | null
          created_at?: string
          currency?: string | null
          description?: string | null
          direction: string
          end_to_end_id?: string | null
          id?: string
          matched_invoice_id?: string | null
          matched_invoice_type?: string | null
          notes?: string | null
          remittance_info?: string | null
          statement_id: string
          status?: string
          suggestions?: Json | null
          updated_at?: string
          value_date?: string | null
        }
        Update: {
          amount?: number
          booking_date?: string | null
          confidence?: number | null
          confirmed_at?: string | null
          confirmed_by?: string | null
          counterparty_iban?: string | null
          counterparty_name?: string | null
          created_at?: string
          currency?: string | null
          description?: string | null
          direction?: string
          end_to_end_id?: string | null
          id?: string
          matched_invoice_id?: string | null
          matched_invoice_type?: string | null
          notes?: string | null
          remittance_info?: string | null
          statement_id?: string
          status?: string
          suggestions?: Json | null
          updated_at?: string
          value_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bank_statement_lines_statement_id_fkey"
            columns: ["statement_id"]
            isOneToOne: false
            referencedRelation: "bank_statements"
            referencedColumns: ["id"]
          },
        ]
      }
      bank_statements: {
        Row: {
          account_name: string | null
          closing_balance: number | null
          created_at: string
          currency: string | null
          file_name: string | null
          file_path: string
          iban: string | null
          id: string
          line_count: number | null
          matched_count: number | null
          opening_balance: number | null
          raw_message_id: string | null
          statement_date: string | null
          updated_at: string
          uploaded_by: string | null
        }
        Insert: {
          account_name?: string | null
          closing_balance?: number | null
          created_at?: string
          currency?: string | null
          file_name?: string | null
          file_path: string
          iban?: string | null
          id?: string
          line_count?: number | null
          matched_count?: number | null
          opening_balance?: number | null
          raw_message_id?: string | null
          statement_date?: string | null
          updated_at?: string
          uploaded_by?: string | null
        }
        Update: {
          account_name?: string | null
          closing_balance?: number | null
          created_at?: string
          currency?: string | null
          file_name?: string | null
          file_path?: string
          iban?: string | null
          id?: string
          line_count?: number | null
          matched_count?: number | null
          opening_balance?: number | null
          raw_message_id?: string | null
          statement_date?: string | null
          updated_at?: string
          uploaded_by?: string | null
        }
        Relationships: []
      }
      booking_events: {
        Row: {
          booking_id: number | null
          created_at: string
          id: string
          note: string | null
          payment_id: string | null
          status: string
          tenant_slug: string
        }
        Insert: {
          booking_id?: number | null
          created_at?: string
          id?: string
          note?: string | null
          payment_id?: string | null
          status: string
          tenant_slug: string
        }
        Update: {
          booking_id?: number | null
          created_at?: string
          id?: string
          note?: string | null
          payment_id?: string | null
          status?: string
          tenant_slug?: string
        }
        Relationships: []
      }
      building_block_components: {
        Row: {
          child_block_id: string
          created_at: string
          id: string
          is_required: boolean
          notes: string | null
          parent_block_id: string
          quantity_mode: string
          quantity_value: number
          sort_order: number
          updated_at: string
        }
        Insert: {
          child_block_id: string
          created_at?: string
          id?: string
          is_required?: boolean
          notes?: string | null
          parent_block_id: string
          quantity_mode?: string
          quantity_value?: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          child_block_id?: string
          created_at?: string
          id?: string
          is_required?: boolean
          notes?: string | null
          parent_block_id?: string
          quantity_mode?: string
          quantity_value?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "building_block_components_child_block_id_fkey"
            columns: ["child_block_id"]
            isOneToOne: false
            referencedRelation: "building_blocks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "building_block_components_parent_block_id_fkey"
            columns: ["parent_block_id"]
            isOneToOne: false
            referencedRelation: "building_blocks"
            referencedColumns: ["id"]
          },
        ]
      }
      building_blocks: {
        Row: {
          block_type: Database["public"]["Enums"]["building_block_type"]
          category: Database["public"]["Enums"]["building_block_category"]
          catering_role: string | null
          catering_type: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          duration: string | null
          external_url: string | null
          id: string
          image_asset: string | null
          image_url: string | null
          is_active: boolean | null
          is_from_price: boolean | null
          is_published: boolean | null
          location_address: string | null
          location_lat: number | null
          location_lng: number | null
          map_activity_type_id: number | null
          map_sync_price: boolean
          map_synced_at: string | null
          map_sync_error: string | null
          max_people: number | null
          min_people: number | null
          name: string
          price_adult: number | null
          price_adult_note: string | null
          price_child: number | null
          price_child_max_age: number | null
          price_child_min_age: number | null
          price_child_note: string | null
          price_display_override: string | null
          price_extras: Json | null
          price_includes_vat: boolean | null
          price_pet: number | null
          price_pet_note: string | null
          price_type:
            | Database["public"]["Enums"]["building_block_price_type"]
            | null
          provider_id: string | null
          required_with: Json
          scaling_rules: Json
          seasonal_notes: string | null
          short_description: string | null
          slug: string | null
          sort_order: number | null
          status: string
          suggested_addons: Json
          tags: string[] | null
          updated_at: string | null
          vat_rate: number | null
        }
        Insert: {
          block_type?: Database["public"]["Enums"]["building_block_type"]
          category: Database["public"]["Enums"]["building_block_category"]
          catering_role?: string | null
          catering_type?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          duration?: string | null
          external_url?: string | null
          id: string
          image_asset?: string | null
          image_url?: string | null
          is_active?: boolean | null
          is_from_price?: boolean | null
          is_published?: boolean | null
          location_address?: string | null
          location_lat?: number | null
          location_lng?: number | null
          map_activity_type_id?: number | null
          map_sync_price?: boolean
          map_synced_at?: string | null
          map_sync_error?: string | null
          max_people?: number | null
          min_people?: number | null
          name: string
          price_adult?: number | null
          price_adult_note?: string | null
          price_child?: number | null
          price_child_max_age?: number | null
          price_child_min_age?: number | null
          price_child_note?: string | null
          price_display_override?: string | null
          price_extras?: Json | null
          price_includes_vat?: boolean | null
          price_pet?: number | null
          price_pet_note?: string | null
          price_type?:
            | Database["public"]["Enums"]["building_block_price_type"]
            | null
          provider_id?: string | null
          required_with?: Json
          scaling_rules?: Json
          seasonal_notes?: string | null
          short_description?: string | null
          slug?: string | null
          sort_order?: number | null
          status?: string
          suggested_addons?: Json
          tags?: string[] | null
          updated_at?: string | null
          vat_rate?: number | null
        }
        Update: {
          block_type?: Database["public"]["Enums"]["building_block_type"]
          category?: Database["public"]["Enums"]["building_block_category"]
          catering_role?: string | null
          catering_type?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          duration?: string | null
          external_url?: string | null
          id?: string
          image_asset?: string | null
          image_url?: string | null
          is_active?: boolean | null
          is_from_price?: boolean | null
          is_published?: boolean | null
          location_address?: string | null
          location_lat?: number | null
          location_lng?: number | null
          map_activity_type_id?: number | null
          map_sync_price?: boolean
          map_synced_at?: string | null
          map_sync_error?: string | null
          max_people?: number | null
          min_people?: number | null
          name?: string
          price_adult?: number | null
          price_adult_note?: string | null
          price_child?: number | null
          price_child_max_age?: number | null
          price_child_min_age?: number | null
          price_child_note?: string | null
          price_display_override?: string | null
          price_extras?: Json | null
          price_includes_vat?: boolean | null
          price_pet?: number | null
          price_pet_note?: string | null
          price_type?:
            | Database["public"]["Enums"]["building_block_price_type"]
            | null
          provider_id?: string | null
          required_with?: Json
          scaling_rules?: Json
          seasonal_notes?: string | null
          short_description?: string | null
          slug?: string | null
          sort_order?: number | null
          status?: string
          suggested_addons?: Json
          tags?: string[] | null
          updated_at?: string | null
          vat_rate?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "building_blocks_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "building_blocks_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
        ]
      }
      bureau_invoice_lines: {
        Row: {
          amount_excl_vat: number
          amount_incl_vat: number
          created_at: string
          description: string
          id: string
          invoice_id: string
          item_id: string | null
          kind: string
          quantity: number
          quantity_label: string | null
          section: string
          sort_order: number
          sub_description: string | null
          unit_price_excl_vat: number
          unit_suffix: string
          vat_amount: number
          vat_rate: number
        }
        Insert: {
          amount_excl_vat?: number
          amount_incl_vat?: number
          created_at?: string
          description?: string
          id?: string
          invoice_id: string
          item_id?: string | null
          kind?: string
          quantity?: number
          quantity_label?: string | null
          section?: string
          sort_order?: number
          sub_description?: string | null
          unit_price_excl_vat?: number
          unit_suffix?: string
          vat_amount?: number
          vat_rate?: number
        }
        Update: {
          amount_excl_vat?: number
          amount_incl_vat?: number
          created_at?: string
          description?: string
          id?: string
          invoice_id?: string
          item_id?: string | null
          kind?: string
          quantity?: number
          quantity_label?: string | null
          section?: string
          sort_order?: number
          sub_description?: string | null
          unit_price_excl_vat?: number
          unit_suffix?: string
          vat_amount?: number
          vat_rate?: number
        }
        Relationships: [
          {
            foreignKeyName: "bureau_invoice_lines_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "bureau_invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bureau_invoice_lines_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "program_request_items"
            referencedColumns: ["id"]
          },
        ]
      }
      bureau_invoices: {
        Row: {
          amount_excl_vat: number
          amount_incl_vat: number | null
          bank_line_id: string | null
          bestelling_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          forwarded_by: string | null
          forwarded_to_accounting_at: string | null
          id: string
          invoice_date: string
          invoice_number: string
          invoice_type: string
          pdf_path: string | null
          request_id: string
          status: string
          updated_at: string
          vat_amount: number
        }
        Insert: {
          bestelling_id?: string | null
          amount_excl_vat: number
          amount_incl_vat?: number | null
          bank_line_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          forwarded_by?: string | null
          forwarded_to_accounting_at?: string | null
          id?: string
          invoice_date: string
          invoice_number: string
          invoice_type?: string
          pdf_path?: string | null
          request_id: string
          status?: string
          updated_at?: string
          vat_amount: number
        }
        Update: {
          bestelling_id?: string | null
          amount_excl_vat?: number
          amount_incl_vat?: number | null
          bank_line_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          forwarded_by?: string | null
          forwarded_to_accounting_at?: string | null
          id?: string
          invoice_date?: string
          invoice_number?: string
          invoice_type?: string
          pdf_path?: string | null
          request_id?: string
          status?: string
          updated_at?: string
          vat_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "bureau_invoices_bank_line_id_fkey"
            columns: ["bank_line_id"]
            isOneToOne: false
            referencedRelation: "bank_statement_lines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bureau_invoices_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "program_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_admin_presence: {
        Row: {
          id: string
          is_online: boolean
          last_seen_at: string
          user_id: string
        }
        Insert: {
          id?: string
          is_online?: boolean
          last_seen_at?: string
          user_id: string
        }
        Update: {
          id?: string
          is_online?: boolean
          last_seen_at?: string
          user_id?: string
        }
        Relationships: []
      }
      chat_conversations: {
        Row: {
          accommodation_id: string | null
          accommodation_request_id: string | null
          archived_at: string | null
          created_at: string
          id: string
          last_email_notified_at: string | null
          last_message_at: string | null
          phone_number: string | null
          quote_id: string | null
          request_id: string | null
          source: string
          source_partner_id: string | null
          source_token: string | null
          status: string
          updated_at: string
          visitor_email: string
          visitor_name: string
          whatsapp_contact_id: string | null
        }
        Insert: {
          accommodation_id?: string | null
          accommodation_request_id?: string | null
          archived_at?: string | null
          created_at?: string
          id?: string
          last_email_notified_at?: string | null
          last_message_at?: string | null
          phone_number?: string | null
          quote_id?: string | null
          request_id?: string | null
          source: string
          source_partner_id?: string | null
          source_token?: string | null
          status?: string
          updated_at?: string
          visitor_email?: string
          visitor_name?: string
          whatsapp_contact_id?: string | null
        }
        Update: {
          accommodation_id?: string | null
          accommodation_request_id?: string | null
          archived_at?: string | null
          created_at?: string
          id?: string
          last_email_notified_at?: string | null
          last_message_at?: string | null
          phone_number?: string | null
          quote_id?: string | null
          request_id?: string | null
          source?: string
          source_partner_id?: string | null
          source_token?: string | null
          status?: string
          updated_at?: string
          visitor_email?: string
          visitor_name?: string
          whatsapp_contact_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_conversations_accommodation_id_fkey"
            columns: ["accommodation_id"]
            isOneToOne: false
            referencedRelation: "accommodation_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_conversations_accommodation_id_fkey"
            columns: ["accommodation_id"]
            isOneToOne: false
            referencedRelation: "partner_accommodation_requests_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_conversations_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "accommodation_quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_conversations_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "program_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_conversations_whatsapp_contact_id_fkey"
            columns: ["whatsapp_contact_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          read_at: string | null
          sender_name: string
          sender_type: string
          twilio_message_sid: string | null
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_name?: string
          sender_type: string
          twilio_message_sid?: string | null
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_name?: string
          sender_type?: string
          twilio_message_sid?: string | null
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
      commission_invoice_lines: {
        Row: {
          block_name: string
          commission_amount: number
          commission_basis: string | null
          commission_percentage: number
          created_at: string
          customer_label: string | null
          description: string | null
          event_date: string | null
          id: string
          invoice_id: string
          invoiced_amount_excl_vat: number
          item_id: string | null
          item_type: string
          purchase_invoice_id: string | null
          quote_id: string | null
          wedding_referral_id: string | null
          reference_number: string | null
          sort_order: number
        }
        Insert: {
          block_name: string
          commission_amount?: number
          commission_basis?: string | null
          commission_percentage?: number
          created_at?: string
          customer_label?: string | null
          description?: string | null
          event_date?: string | null
          id?: string
          invoice_id: string
          invoiced_amount_excl_vat?: number
          item_id?: string | null
          item_type: string
          purchase_invoice_id?: string | null
          quote_id?: string | null
          wedding_referral_id?: string | null
          reference_number?: string | null
          sort_order?: number
        }
        Update: {
          block_name?: string
          commission_amount?: number
          commission_basis?: string | null
          commission_percentage?: number
          created_at?: string
          customer_label?: string | null
          description?: string | null
          event_date?: string | null
          id?: string
          invoice_id?: string
          invoiced_amount_excl_vat?: number
          item_id?: string | null
          item_type?: string
          purchase_invoice_id?: string | null
          quote_id?: string | null
          wedding_referral_id?: string | null
          reference_number?: string | null
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "commission_invoice_lines_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "commission_invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commission_invoice_lines_purchase_invoice_id_fkey"
            columns: ["purchase_invoice_id"]
            isOneToOne: false
            referencedRelation: "partner_purchase_invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commission_invoice_lines_wedding_referral_id_fkey"
            columns: ["wedding_referral_id"]
            isOneToOne: false
            referencedRelation: "wedding_referrals"
            referencedColumns: ["id"]
          },
        ]
      }
      commission_invoices: {
        Row: {
          amount_excl_vat: number
          amount_incl_vat: number
          bank_line_id: string | null
          created_at: string
          created_by: string | null
          due_date: string | null
          forwarded_by: string | null
          forwarded_to_accounting_at: string | null
          id: string
          invoice_date: string
          credit_reason: string | null
          credited_at: string | null
          credited_by: string | null
          credits_invoice_id: string | null
          finalized_at: string | null
          finalized_by: string | null
          invoice_number: string | null
          notes: string | null
          paid_at: string | null
          paid_by: string | null
          partner_id: string
          pdf_path: string | null
          recipient_address_city: string | null
          recipient_address_postal: string | null
          recipient_address_street: string | null
          recipient_email: string | null
          recipient_kvk_number: string | null
          recipient_name: string
          sent_at: string | null
          sent_by: string | null
          status: string
          updated_at: string
          vat_amount: number
          vat_rate: number
        }
        Insert: {
          amount_excl_vat?: number
          amount_incl_vat?: number
          bank_line_id?: string | null
          created_at?: string
          created_by?: string | null
          due_date?: string | null
          forwarded_by?: string | null
          forwarded_to_accounting_at?: string | null
          id?: string
          invoice_date?: string
          credit_reason?: string | null
          credited_at?: string | null
          credited_by?: string | null
          credits_invoice_id?: string | null
          finalized_at?: string | null
          finalized_by?: string | null
          invoice_number?: string | null
          notes?: string | null
          paid_at?: string | null
          paid_by?: string | null
          partner_id: string
          pdf_path?: string | null
          recipient_address_city?: string | null
          recipient_address_postal?: string | null
          recipient_address_street?: string | null
          recipient_email?: string | null
          recipient_kvk_number?: string | null
          recipient_name: string
          sent_at?: string | null
          sent_by?: string | null
          status?: string
          updated_at?: string
          vat_amount?: number
          vat_rate?: number
        }
        Update: {
          amount_excl_vat?: number
          amount_incl_vat?: number
          bank_line_id?: string | null
          created_at?: string
          created_by?: string | null
          due_date?: string | null
          forwarded_by?: string | null
          forwarded_to_accounting_at?: string | null
          id?: string
          invoice_date?: string
          credit_reason?: string | null
          credited_at?: string | null
          credited_by?: string | null
          credits_invoice_id?: string | null
          finalized_at?: string | null
          finalized_by?: string | null
          invoice_number?: string | null
          notes?: string | null
          paid_at?: string | null
          paid_by?: string | null
          partner_id?: string
          pdf_path?: string | null
          recipient_address_city?: string | null
          recipient_address_postal?: string | null
          recipient_address_street?: string | null
          recipient_email?: string | null
          recipient_kvk_number?: string | null
          recipient_name?: string
          sent_at?: string | null
          sent_by?: string | null
          status?: string
          updated_at?: string
          vat_amount?: number
          vat_rate?: number
        }
        Relationships: [
          {
            foreignKeyName: "commission_invoices_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commission_invoices_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
        ]
      }
      cron_dispatch_log: {
        Row: {
          dispatched_at: string
          http_status: number | null
          id: string
          jobname: string
          request_id: number | null
          resolved_at: string | null
          response_error: string | null
        }
        Insert: {
          dispatched_at?: string
          http_status?: number | null
          id?: string
          jobname: string
          request_id?: number | null
          resolved_at?: string | null
          response_error?: string | null
        }
        Update: {
          dispatched_at?: string
          http_status?: number | null
          id?: string
          jobname?: string
          request_id?: number | null
          resolved_at?: string | null
          response_error?: string | null
        }
        Relationships: []
      }
      cron_job_first_seen: {
        Row: {
          first_seen_at: string
          jobname: string
        }
        Insert: {
          first_seen_at?: string
          jobname: string
        }
        Update: {
          first_seen_at?: string
          jobname?: string
        }
        Relationships: []
      }
      customer_reviews: {
        Row: {
          author_name: string
          author_role: string
          company: string
          consent_at: string | null
          consent_ip: string | null
          consent_publish: boolean
          consent_reference: boolean
          consent_version: string
          created_at: string
          google_clicked_at: string | null
          id: string
          quote: string | null
          rating: number | null
          reminder_sent_at: string | null
          reminder_skipped_at: string | null
          request_id: string | null
          source: string
          status: string
          tags: string[]
          text_improve: string
          text_positive: string
          updated_at: string
        }
        Insert: {
          author_name?: string
          author_role?: string
          company?: string
          consent_at?: string | null
          consent_ip?: string | null
          consent_publish?: boolean
          consent_reference?: boolean
          consent_version?: string
          created_at?: string
          google_clicked_at?: string | null
          id?: string
          quote?: string | null
          rating?: number | null
          reminder_sent_at?: string | null
          reminder_skipped_at?: string | null
          request_id?: string | null
          source?: string
          status?: string
          tags?: string[]
          text_improve?: string
          text_positive?: string
          updated_at?: string
        }
        Update: {
          author_name?: string
          author_role?: string
          company?: string
          consent_at?: string | null
          consent_ip?: string | null
          consent_publish?: boolean
          consent_reference?: boolean
          consent_version?: string
          created_at?: string
          google_clicked_at?: string | null
          id?: string
          quote?: string | null
          rating?: number | null
          reminder_sent_at?: string | null
          reminder_skipped_at?: string | null
          request_id?: string | null
          source?: string
          status?: string
          tags?: string[]
          text_improve?: string
          text_positive?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_reviews_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "program_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      email_log: {
        Row: {
          blocked_at: string | null
          bounced_at: string | null
          click_count: number
          clicked_at: string | null
          created_at: string
          delivered_at: string | null
          email_type: string
          error_message: string | null
          from_email: string | null
          html_body: string | null
          id: string
          idempotency_key: string | null
          mailjet_events: Json
          mailjet_message_id: string | null
          metadata: Json | null
          open_count: number
          opened_at: string | null
          recipient_email: string
          recipient_name: string | null
          related_accommodation_id: string | null
          related_item_id: string | null
          related_partner_id: string | null
          related_request_id: string | null
          reply_to: string | null
          sent_at: string | null
          sent_by: string | null
          spam_at: string | null
          status: string
          subject: string
          text_body: string | null
          unsub_at: string | null
        }
        Insert: {
          blocked_at?: string | null
          bounced_at?: string | null
          click_count?: number
          clicked_at?: string | null
          created_at?: string
          delivered_at?: string | null
          email_type: string
          error_message?: string | null
          from_email?: string | null
          html_body?: string | null
          id?: string
          idempotency_key?: string | null
          mailjet_events?: Json
          mailjet_message_id?: string | null
          metadata?: Json | null
          open_count?: number
          opened_at?: string | null
          recipient_email: string
          recipient_name?: string | null
          related_accommodation_id?: string | null
          related_item_id?: string | null
          related_partner_id?: string | null
          related_request_id?: string | null
          reply_to?: string | null
          sent_at?: string | null
          sent_by?: string | null
          spam_at?: string | null
          status?: string
          subject: string
          text_body?: string | null
          unsub_at?: string | null
        }
        Update: {
          blocked_at?: string | null
          bounced_at?: string | null
          click_count?: number
          clicked_at?: string | null
          created_at?: string
          delivered_at?: string | null
          email_type?: string
          error_message?: string | null
          from_email?: string | null
          html_body?: string | null
          id?: string
          idempotency_key?: string | null
          mailjet_events?: Json
          mailjet_message_id?: string | null
          metadata?: Json | null
          open_count?: number
          opened_at?: string | null
          recipient_email?: string
          recipient_name?: string | null
          related_accommodation_id?: string | null
          related_item_id?: string | null
          related_partner_id?: string | null
          related_request_id?: string | null
          reply_to?: string | null
          sent_at?: string | null
          sent_by?: string | null
          spam_at?: string | null
          status?: string
          subject?: string
          text_body?: string | null
          unsub_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_log_related_accommodation_id_fkey"
            columns: ["related_accommodation_id"]
            isOneToOne: false
            referencedRelation: "accommodation_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_log_related_accommodation_id_fkey"
            columns: ["related_accommodation_id"]
            isOneToOne: false
            referencedRelation: "partner_accommodation_requests_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_log_related_item_id_fkey"
            columns: ["related_item_id"]
            isOneToOne: false
            referencedRelation: "program_request_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_log_related_request_id_fkey"
            columns: ["related_request_id"]
            isOneToOne: false
            referencedRelation: "program_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      email_suppressions: {
        Row: {
          created_at: string
          created_by: string | null
          email: string
          id: string
          notes: string | null
          reason: string
          source: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          email: string
          id?: string
          notes?: string | null
          reason: string
          source?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          email?: string
          id?: string
          notes?: string | null
          reason?: string
          source?: string | null
        }
        Relationships: []
      }
      email_templates: {
        Row: {
          body_html: string
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          subject: string
          updated_at: string | null
          variables: Json | null
        }
        Insert: {
          body_html: string
          created_at?: string | null
          description?: string | null
          id: string
          is_active?: boolean | null
          name: string
          subject: string
          updated_at?: string | null
          variables?: Json | null
        }
        Update: {
          body_html?: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          subject?: string
          updated_at?: string | null
          variables?: Json | null
        }
        Relationships: []
      }
      email_webhook_attempts: {
        Row: {
          authorized: boolean
          event_count: number
          id: string
          reason: string
          received_at: string
          source_ip: string | null
          user_agent: string | null
        }
        Insert: {
          authorized: boolean
          event_count?: number
          id?: string
          reason: string
          received_at?: string
          source_ip?: string | null
          user_agent?: string | null
        }
        Update: {
          authorized?: boolean
          event_count?: number
          id?: string
          reason?: string
          received_at?: string
          source_ip?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      email_webhook_events: {
        Row: {
          event_time: string | null
          event_type: string
          id: string
          match_reason: string
          matched: boolean
          matched_row_count: number
          message_id: string | null
          payload: Json | null
          received_at: string
          recipient_email: string | null
        }
        Insert: {
          event_time?: string | null
          event_type: string
          id?: string
          match_reason: string
          matched?: boolean
          matched_row_count?: number
          message_id?: string | null
          payload?: Json | null
          received_at?: string
          recipient_email?: string | null
        }
        Update: {
          event_time?: string | null
          event_type?: string
          id?: string
          match_reason?: string
          matched?: boolean
          matched_row_count?: number
          message_id?: string | null
          payload?: Json | null
          received_at?: string
          recipient_email?: string | null
        }
        Relationships: []
      }
      google_reviews_cache: {
        Row: {
          fetched_at: string
          id: string
          last_error: string | null
          place_id: string | null
          place_url: string | null
          rating: number | null
          review_count: number
          reviews: Json
          updated_at: string
        }
        Insert: {
          fetched_at?: string
          id?: string
          last_error?: string | null
          place_id?: string | null
          place_url?: string | null
          rating?: number | null
          review_count?: number
          reviews?: Json
          updated_at?: string
        }
        Update: {
          fetched_at?: string
          id?: string
          last_error?: string | null
          place_id?: string | null
          place_url?: string | null
          rating?: number | null
          review_count?: number
          reviews?: Json
          updated_at?: string
        }
        Relationships: []
      }
      map_bookings: {
        Row: {
          activity_name: string
          booking_status: string
          commission_amount: number
          commission_percentage: number
          created_at: string
          customer_email: string
          customer_name: string
          customer_phone: string | null
          departure: string
          id: string
          map_activity_id: string
          map_booking_id: string | null
          map_tenant_slug: string
          notes: string | null
          number_of_adults: number
          number_of_children: number
          partner_id: string
          total_price: number
          updated_at: string
        }
        Insert: {
          activity_name: string
          booking_status?: string
          commission_amount?: number
          commission_percentage?: number
          created_at?: string
          customer_email: string
          customer_name: string
          customer_phone?: string | null
          departure: string
          id?: string
          map_activity_id: string
          map_booking_id?: string | null
          map_tenant_slug: string
          notes?: string | null
          number_of_adults?: number
          number_of_children?: number
          partner_id: string
          total_price?: number
          updated_at?: string
        }
        Update: {
          activity_name?: string
          booking_status?: string
          commission_amount?: number
          commission_percentage?: number
          created_at?: string
          customer_email?: string
          customer_name?: string
          customer_phone?: string | null
          departure?: string
          id?: string
          map_activity_id?: string
          map_booking_id?: string | null
          map_tenant_slug?: string
          notes?: string | null
          number_of_adults?: number
          number_of_children?: number
          partner_id?: string
          total_price?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "map_bookings_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "map_bookings_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_agreement_acceptances: {
        Row: {
          accepted_at: string
          accepted_by: string | null
          accepted_by_email: string
          agreement_id: string
          body_snapshot: string
          created_at: string
          id: string
          partner_id: string
          title_snapshot: string
          user_agent: string
          version: number
        }
        Insert: {
          accepted_at?: string
          accepted_by?: string | null
          accepted_by_email?: string
          agreement_id: string
          body_snapshot?: string
          created_at?: string
          id?: string
          partner_id: string
          title_snapshot?: string
          user_agent?: string
          version?: number
        }
        Update: {
          accepted_at?: string
          accepted_by?: string | null
          accepted_by_email?: string
          agreement_id?: string
          body_snapshot?: string
          created_at?: string
          id?: string
          partner_id?: string
          title_snapshot?: string
          user_agent?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "partner_agreement_acceptances_agreement_id_fkey"
            columns: ["agreement_id"]
            isOneToOne: false
            referencedRelation: "partner_agreements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_agreement_acceptances_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_agreements: {
        Row: {
          applies_to: string
          body_markdown: string
          commission_terms: Json | null
          created_at: string
          created_by: string | null
          effective_from: string
          id: string
          key: string
          published_at: string | null
          status: string
          summary: string
          title: string
          updated_at: string
          version: number
        }
        Insert: {
          applies_to?: string
          body_markdown: string
          commission_terms?: Json | null
          created_at?: string
          created_by?: string | null
          effective_from: string
          id?: string
          key: string
          published_at?: string | null
          status?: string
          summary?: string
          title: string
          updated_at?: string
          version: number
        }
        Update: {
          applies_to?: string
          body_markdown?: string
          commission_terms?: Json | null
          created_at?: string
          created_by?: string | null
          effective_from?: string
          id?: string
          key?: string
          published_at?: string | null
          status?: string
          summary?: string
          title?: string
          updated_at?: string
          version?: number
        }
        Relationships: []
      }
      partner_extra_presets: {
        Row: {
          category: string | null
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          partner_id: string
          price_includes_vat: boolean | null
          pricing_type: string
          sort_order: number | null
          unit_price: number
          updated_at: string | null
          vat_rate: number | null
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          partner_id: string
          price_includes_vat?: boolean | null
          pricing_type?: string
          sort_order?: number | null
          unit_price: number
          updated_at?: string | null
          vat_rate?: number | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          partner_id?: string
          price_includes_vat?: boolean | null
          pricing_type?: string
          sort_order?: number | null
          unit_price?: number
          updated_at?: string | null
          vat_rate?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "partner_extra_presets_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_extra_presets_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_post_charges: {
        Row: {
          accommodation_request_id: string | null
          amount_incl_vat: number
          created_at: string
          description: string
          id: string
          notes: string | null
          partner_id: string
          processed_at: string | null
          processed_by: string | null
          processed_item_id: string | null
          reject_reason: string | null
          related_item_id: string | null
          request_id: string | null
          service_date: string | null
          status: string
          updated_at: string
          vat_rate: number
        }
        Insert: {
          accommodation_request_id?: string | null
          amount_incl_vat: number
          created_at?: string
          description: string
          id?: string
          notes?: string | null
          partner_id: string
          processed_at?: string | null
          processed_by?: string | null
          processed_item_id?: string | null
          reject_reason?: string | null
          related_item_id?: string | null
          request_id?: string | null
          service_date?: string | null
          status?: string
          updated_at?: string
          vat_rate?: number
        }
        Update: {
          accommodation_request_id?: string | null
          amount_incl_vat?: number
          created_at?: string
          description?: string
          id?: string
          notes?: string | null
          partner_id?: string
          processed_at?: string | null
          processed_by?: string | null
          processed_item_id?: string | null
          reject_reason?: string | null
          related_item_id?: string | null
          request_id?: string | null
          service_date?: string | null
          status?: string
          updated_at?: string
          vat_rate?: number
        }
        Relationships: []
      }
      partner_purchase_invoice_allocations: {
        Row: {
          amount_excl_vat: number
          amount_incl_vat: number
          created_at: string
          id: string
          invoice_id: string
          item_id: string
          notes: string | null
          sort_order: number
          updated_at: string
          vat_amount: number
          vat_rate: number
        }
        Insert: {
          amount_excl_vat?: number
          amount_incl_vat?: number
          created_at?: string
          id?: string
          invoice_id: string
          item_id: string
          notes?: string | null
          sort_order?: number
          updated_at?: string
          vat_amount?: number
          vat_rate?: number
        }
        Update: {
          amount_excl_vat?: number
          amount_incl_vat?: number
          created_at?: string
          id?: string
          invoice_id?: string
          item_id?: string
          notes?: string | null
          sort_order?: number
          updated_at?: string
          vat_amount?: number
          vat_rate?: number
        }
        Relationships: [
          {
            foreignKeyName: "partner_purchase_invoice_allocations_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "partner_purchase_invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_purchase_invoice_allocations_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "program_request_items"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_purchase_invoices: {
        Row: {
          amount_excl_vat: number
          amount_incl_vat: number
          amount_mismatch_reason: string | null
          approved_at: string | null
          bank_line_id: string | null
          billed_to: string
          commission_exempt: boolean
          commission_exempt_at: string | null
          commission_exempt_by: string | null
          commission_exempt_reason: string | null
          commission_invoice_id: string | null
          commission_invoiced_at: string | null
          created_at: string
          description: string | null
          file_path: string | null
          forwarded_by: string | null
          forwarded_to_accounting_at: string | null
          id: string
          invoice_date: string
          invoice_number: string
          invoice_number_normalized: string | null
          is_collective: boolean
          item_id: string | null
          paid_at: string | null
          partner_id: string
          payment_batch_id: string | null
          pdf_total_incl_vat: number | null
          refund_pending_at: string | null
          refund_reason: string | null
          registered_by: string
          request_id: string | null
          status: string
          supplier_commission_excl_vat: number | null
          supplier_commission_vat: number | null
          updated_at: string
          vat_amount: number
          vat_rate: number
        }
        Insert: {
          amount_excl_vat: number
          amount_incl_vat: number
          amount_mismatch_reason?: string | null
          approved_at?: string | null
          bank_line_id?: string | null
          billed_to?: string
          commission_exempt?: boolean
          commission_exempt_at?: string | null
          commission_exempt_by?: string | null
          commission_exempt_reason?: string | null
          commission_invoice_id?: string | null
          commission_invoiced_at?: string | null
          created_at?: string
          description?: string | null
          file_path?: string | null
          forwarded_by?: string | null
          forwarded_to_accounting_at?: string | null
          id?: string
          invoice_date: string
          invoice_number: string
          invoice_number_normalized?: string | null
          is_collective?: boolean
          item_id?: string | null
          paid_at?: string | null
          partner_id: string
          payment_batch_id?: string | null
          pdf_total_incl_vat?: number | null
          refund_pending_at?: string | null
          refund_reason?: string | null
          registered_by?: string
          request_id?: string | null
          status?: string
          supplier_commission_excl_vat?: number | null
          supplier_commission_vat?: number | null
          updated_at?: string
          vat_amount: number
          vat_rate?: number
        }
        Update: {
          amount_excl_vat?: number
          amount_incl_vat?: number
          amount_mismatch_reason?: string | null
          approved_at?: string | null
          bank_line_id?: string | null
          billed_to?: string
          commission_exempt?: boolean
          commission_exempt_at?: string | null
          commission_exempt_by?: string | null
          commission_exempt_reason?: string | null
          commission_invoice_id?: string | null
          commission_invoiced_at?: string | null
          created_at?: string
          description?: string | null
          file_path?: string | null
          forwarded_by?: string | null
          forwarded_to_accounting_at?: string | null
          id?: string
          invoice_date?: string
          invoice_number?: string
          invoice_number_normalized?: string | null
          is_collective?: boolean
          item_id?: string | null
          paid_at?: string | null
          partner_id?: string
          payment_batch_id?: string | null
          pdf_total_incl_vat?: number | null
          refund_pending_at?: string | null
          refund_reason?: string | null
          registered_by?: string
          request_id?: string | null
          status?: string
          supplier_commission_excl_vat?: number | null
          supplier_commission_vat?: number | null
          updated_at?: string
          vat_amount?: number
          vat_rate?: number
        }
        Relationships: [
          {
            foreignKeyName: "partner_purchase_invoices_bank_line_id_fkey"
            columns: ["bank_line_id"]
            isOneToOne: false
            referencedRelation: "bank_statement_lines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_purchase_invoices_commission_invoice_id_fkey"
            columns: ["commission_invoice_id"]
            isOneToOne: false
            referencedRelation: "commission_invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_purchase_invoices_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "program_request_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_purchase_invoices_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_purchase_invoices_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_purchase_invoices_payment_batch_fk"
            columns: ["payment_batch_id"]
            isOneToOne: false
            referencedRelation: "payment_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_purchase_invoices_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "program_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_room_types: {
        Row: {
          bed_configuration: string | null
          created_at: string | null
          description: string | null
          facilities: string[] | null
          id: string
          images: Json | null
          is_active: boolean | null
          max_occupancy: number | null
          name: string
          partner_id: string
          price_includes_vat: boolean | null
          price_per_night: number | null
          size_sqm: number | null
          sort_order: number | null
          updated_at: string | null
          vat_rate: number | null
        }
        Insert: {
          bed_configuration?: string | null
          created_at?: string | null
          description?: string | null
          facilities?: string[] | null
          id?: string
          images?: Json | null
          is_active?: boolean | null
          max_occupancy?: number | null
          name: string
          partner_id: string
          price_includes_vat?: boolean | null
          price_per_night?: number | null
          size_sqm?: number | null
          sort_order?: number | null
          updated_at?: string | null
          vat_rate?: number | null
        }
        Update: {
          bed_configuration?: string | null
          created_at?: string | null
          description?: string | null
          facilities?: string[] | null
          id?: string
          images?: Json | null
          is_active?: boolean | null
          max_occupancy?: number | null
          name?: string
          partner_id?: string
          price_includes_vat?: boolean | null
          price_per_night?: number | null
          size_sqm?: number | null
          sort_order?: number | null
          updated_at?: string | null
          vat_rate?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "partner_room_types_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_room_types_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_unavailability: {
        Row: {
          created_at: string
          end_date: string
          id: string
          partner_id: string
          reason: string | null
          start_date: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          end_date: string
          id?: string
          partner_id: string
          reason?: string | null
          start_date: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          end_date?: string
          id?: string
          partner_id?: string
          reason?: string | null
          start_date?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_unavailability_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_unavailability_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
        ]
      }
      partners: {
        Row: {
          about_text: string | null
          accommodation_commission_percentage: number | null
          accommodation_description: string | null
          accommodation_types: Json | null
          address_city: string | null
          address_postal: string | null
          address_street: string | null
          agreed_commission_agreement_id: string | null
          agreed_commission_at: string | null
          agreed_commission_terms: Json | null
          agreements_deferred_until: string | null
          auth_user_id: string | null
          availability_notes: string | null
          bank_account_name: string | null
          bank_iban: string | null
          bic: string | null
          booking_contact_name: string | null
          booking_contact_phone: string | null
          commission_percentage: number | null
          contact_email: string | null
          created_at: string
          email: string
          extras_commission_percentage: number | null
          fb_commission_percentage: number | null
          standard_commission_percentage: number | null
          facilities: string[]
          check_in_time: string | null
          check_out_time: string | null
          gallery_images: Json | null
          highlight_features: Json | null
          iban: string | null
          id: string
          image_url: string | null
          invited_at: string | null
          is_active: boolean
          is_public: boolean
          kvk_number: string | null
          last_dashboard_seen_at: string | null
          last_login_at: string | null
          location_description: string | null
          location_lat: number | null
          location_lng: number | null
          map_api_key: string | null
          map_return_origin: string | null
          map_tenant_slug: string | null
          name: string
          partner_token: string
          partner_type: string | null
          password_set_at: string | null
          extra_ibans: string[]
          pays_by_direct_debit: boolean
          snelstart_iban: string | null
          snelstart_relatiecode: number | null
          phone: string | null
          receives_wedding_referrals: boolean
          reference_number: string | null
          terms_pdf_path: string | null
          terms_uploaded_at: string | null
          updated_at: string
          uses_default_terms: boolean | null
          website_url: string | null
          wedding_referral_email: string | null
          display_name: string
          trade_name: string | null
        }
        Insert: {
          about_text?: string | null
          accommodation_commission_percentage?: number | null
          accommodation_description?: string | null
          accommodation_types?: Json | null
          address_city?: string | null
          address_postal?: string | null
          address_street?: string | null
          agreed_commission_agreement_id?: string | null
          agreed_commission_at?: string | null
          agreed_commission_terms?: Json | null
          agreements_deferred_until?: string | null
          auth_user_id?: string | null
          availability_notes?: string | null
          bank_account_name?: string | null
          bank_iban?: string | null
          bic?: string | null
          booking_contact_name?: string | null
          booking_contact_phone?: string | null
          commission_percentage?: number | null
          contact_email?: string | null
          created_at?: string
          email: string
          extras_commission_percentage?: number | null
          fb_commission_percentage?: number | null
          standard_commission_percentage?: number | null
          facilities?: string[]
          check_in_time?: string | null
          check_out_time?: string | null
          gallery_images?: Json | null
          highlight_features?: Json | null
          iban?: string | null
          id: string
          image_url?: string | null
          invited_at?: string | null
          is_active?: boolean
          is_public?: boolean
          kvk_number?: string | null
          last_dashboard_seen_at?: string | null
          last_login_at?: string | null
          location_description?: string | null
          location_lat?: number | null
          location_lng?: number | null
          map_api_key?: string | null
          map_return_origin?: string | null
          map_tenant_slug?: string | null
          name: string
          partner_token?: string
          partner_type?: string | null
          password_set_at?: string | null
          extra_ibans?: string[]
          pays_by_direct_debit?: boolean
          snelstart_iban?: string | null
          snelstart_relatiecode?: number | null
          phone?: string | null
          receives_wedding_referrals?: boolean
          reference_number?: string | null
          terms_pdf_path?: string | null
          terms_uploaded_at?: string | null
          updated_at?: string
          uses_default_terms?: boolean | null
          website_url?: string | null
          wedding_referral_email?: string | null
          trade_name?: string | null
        }
        Update: {
          about_text?: string | null
          accommodation_commission_percentage?: number | null
          accommodation_description?: string | null
          accommodation_types?: Json | null
          address_city?: string | null
          address_postal?: string | null
          address_street?: string | null
          agreed_commission_agreement_id?: string | null
          agreed_commission_at?: string | null
          agreed_commission_terms?: Json | null
          agreements_deferred_until?: string | null
          auth_user_id?: string | null
          availability_notes?: string | null
          bank_account_name?: string | null
          bank_iban?: string | null
          bic?: string | null
          booking_contact_name?: string | null
          booking_contact_phone?: string | null
          commission_percentage?: number | null
          contact_email?: string | null
          created_at?: string
          email?: string
          extras_commission_percentage?: number | null
          fb_commission_percentage?: number | null
          standard_commission_percentage?: number | null
          facilities?: string[]
          check_in_time?: string | null
          check_out_time?: string | null
          gallery_images?: Json | null
          highlight_features?: Json | null
          iban?: string | null
          id?: string
          image_url?: string | null
          invited_at?: string | null
          is_active?: boolean
          is_public?: boolean
          kvk_number?: string | null
          last_dashboard_seen_at?: string | null
          last_login_at?: string | null
          location_description?: string | null
          location_lat?: number | null
          location_lng?: number | null
          map_api_key?: string | null
          map_return_origin?: string | null
          map_tenant_slug?: string | null
          name?: string
          partner_token?: string
          partner_type?: string | null
          password_set_at?: string | null
          extra_ibans?: string[]
          pays_by_direct_debit?: boolean
          snelstart_iban?: string | null
          snelstart_relatiecode?: number | null
          phone?: string | null
          receives_wedding_referrals?: boolean
          reference_number?: string | null
          terms_pdf_path?: string | null
          terms_uploaded_at?: string | null
          updated_at?: string
          uses_default_terms?: boolean | null
          website_url?: string | null
          wedding_referral_email?: string | null
          trade_name?: string | null
        }
        Relationships: []
      }
      payment_batches: {
        Row: {
          bank_line_id: string | null
          batch_reference: string
          created_at: string
          created_by: string | null
          id: string
          notes: string | null
          requested_execution_date: string
          status: string
          total_amount: number
          transaction_count: number
          xml_file_path: string | null
        }
        Insert: {
          bank_line_id?: string | null
          batch_reference: string
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          requested_execution_date: string
          status?: string
          total_amount?: number
          transaction_count?: number
          xml_file_path?: string | null
        }
        Update: {
          bank_line_id?: string | null
          batch_reference?: string
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          requested_execution_date?: string
          status?: string
          total_amount?: number
          transaction_count?: number
          xml_file_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_batches_bank_line_id_fkey"
            columns: ["bank_line_id"]
            isOneToOne: false
            referencedRelation: "bank_statement_lines"
            referencedColumns: ["id"]
          },
        ]
      }
      pricing_structures: {
        Row: {
          created_at: string
          effective_from: string
          id: string
          key: string
          label: string
          updated_at: string
          updated_by: string | null
          value: Json
        }
        Insert: {
          created_at?: string
          effective_from?: string
          id?: string
          key: string
          label: string
          updated_at?: string
          updated_by?: string | null
          value: Json
        }
        Update: {
          created_at?: string
          effective_from?: string
          id?: string
          key?: string
          label?: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Relationships: []
      }
      program_change_log: {
        Row: {
          admin_note: string | null
          changed_at: string
          changed_by: string | null
          field: string
          id: string
          item_id: string | null
          new_value: Json | null
          notified_emails: string[]
          old_value: Json | null
          published_at: string | null
          request_id: string
        }
        Insert: {
          admin_note?: string | null
          changed_at?: string
          changed_by?: string | null
          field: string
          id?: string
          item_id?: string | null
          new_value?: Json | null
          notified_emails?: string[]
          old_value?: Json | null
          published_at?: string | null
          request_id: string
        }
        Update: {
          admin_note?: string | null
          changed_at?: string
          changed_by?: string | null
          field?: string
          id?: string
          item_id?: string | null
          new_value?: Json | null
          notified_emails?: string[]
          old_value?: Json | null
          published_at?: string | null
          request_id?: string
        }
        Relationships: []
      }
      program_drafts: {
        Row: {
          created_at: string
          email: string
          email_send_count: number
          expires_at: string
          id: string
          last_email_sent_at: string | null
          payload: Json
          recovered_at: string | null
          source: string | null
          token: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          email: string
          email_send_count?: number
          expires_at?: string
          id?: string
          last_email_sent_at?: string | null
          payload: Json
          recovered_at?: string | null
          source?: string | null
          token: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          email_send_count?: number
          expires_at?: string
          id?: string
          last_email_sent_at?: string | null
          payload?: Json
          recovered_at?: string | null
          source?: string | null
          token?: string
          updated_at?: string
        }
        Relationships: []
      }
      program_request_history: {
        Row: {
          action: string
          actor: string
          actor_name: string | null
          created_at: string
          id: string
          item_id: string | null
          new_value: Json | null
          notes: string | null
          old_value: Json | null
          request_id: string
        }
        Insert: {
          action: string
          actor: string
          actor_name?: string | null
          created_at?: string
          id?: string
          item_id?: string | null
          new_value?: Json | null
          notes?: string | null
          old_value?: Json | null
          request_id: string
        }
        Update: {
          action?: string
          actor?: string
          actor_name?: string | null
          created_at?: string
          id?: string
          item_id?: string | null
          new_value?: Json | null
          notes?: string | null
          old_value?: Json | null
          request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "program_request_history_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "program_request_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "program_request_history_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "program_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      program_request_item_quote_lines: {
        Row: {
          created_at: string
          created_by_partner_id: string | null
          description: string
          id: string
          item_id: string
          quantity: number
          sort_order: number
          unit: string | null
          unit_price_incl_vat: number
          updated_at: string
          vat_rate: number
        }
        Insert: {
          created_at?: string
          created_by_partner_id?: string | null
          description: string
          id?: string
          item_id: string
          quantity?: number
          sort_order?: number
          unit?: string | null
          unit_price_incl_vat?: number
          updated_at?: string
          vat_rate?: number
        }
        Update: {
          created_at?: string
          created_by_partner_id?: string | null
          description?: string
          id?: string
          item_id?: string
          quantity?: number
          sort_order?: number
          unit?: string | null
          unit_price_incl_vat?: number
          updated_at?: string
          vat_rate?: number
        }
        Relationships: [
          {
            foreignKeyName: "program_request_item_quote_lines_created_by_partner_id_fkey"
            columns: ["created_by_partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "program_request_item_quote_lines_created_by_partner_id_fkey"
            columns: ["created_by_partner_id"]
            isOneToOne: false
            referencedRelation: "partners_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "program_request_item_quote_lines_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "program_request_items"
            referencedColumns: ["id"]
          },
        ]
      }
      program_participants: {
        Row: {
          bestelling_id: string | null
          created_at: string
          id: string
          name: string | null
          participant_token: string
          phone_number: string
          request_id: string
          updated_at: string
          whatsapp_opt_in: boolean
        }
        Insert: {
          bestelling_id?: string | null
          created_at?: string
          id?: string
          name?: string | null
          participant_token: string
          phone_number: string
          request_id: string
          updated_at?: string
          whatsapp_opt_in?: boolean
        }
        Update: {
          bestelling_id?: string | null
          created_at?: string
          id?: string
          name?: string | null
          participant_token?: string
          phone_number?: string
          request_id?: string
          updated_at?: string
          whatsapp_opt_in?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "program_participants_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "program_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      program_request_items: {
        Row: {
          actual_invoiced_excl_vat: number | null
          admin_price_notes: string | null
          admin_price_override: number | null
          admin_price_override_updated_at: string | null
          admin_status_override_reason: string | null
          auto_closed_reason: string | null
          awaiting_customer_for_partner_send: boolean
          billing_route: string
          block_category: string
          block_id: string | null
          block_name: string
          block_type: string
          booking_document_path: string | null
          booking_group_id: string | null
          booking_reference: string | null
          bureau_arranged_at: string | null
          bureau_arranged_notes: string | null
          bureau_guide_contact: string | null
          bureau_guide_name: string | null
          child_max_age: number | null
          child_min_age: number | null
          child_unit_price: number | null
          commission_amount: number | null
          commission_basis: string
          commission_basis_reason: string | null
          commission_exempt: boolean
          commission_exempt_at: string | null
          commission_exempt_by: string | null
          commission_exempt_reason: string | null
          commission_invoice_id: string | null
          commission_invoiced_at: string | null
          commission_notes: string | null
          commission_percentage: number | null
          commission_status: string | null
          confirmed_time: string | null
          created_at: string
          custom_briefing: string | null
          customer_accepted_at: string | null
          customer_approved_at: string | null
          customer_counter_at: string | null
          customer_counter_note: string | null
          customer_counter_time: string | null
          customer_notes: string | null
          day_index: number
          deviation_reason: string | null
          duration: string | null
          executed_at: string | null
          external_url: string | null
          id: string
          invoiced_amount: number | null
          invoiced_date: string | null
          invoiced_file_path: string | null
          invoiced_number: string | null
          is_custom_quote: boolean
          item_quote_status: string | null
          location_address: string | null
          location_lat: number | null
          location_lng: number | null
          override_children: number | null
          override_people: number | null
          parent_item_id: string | null
          partner_dismissed_at: string | null
          partner_dismissed_reason: string | null
          partner_handling: string
          partner_instructions: string | null
          partner_price_change_acknowledged_at: string | null
          partner_purchase_price: number | null
          pending_added: boolean
          pending_admin_price_notes: string | null
          pending_admin_price_override: number | null
          pending_baseline: Json | null
          pending_block_name: string | null
          pending_block_type: string | null
          pending_changed_at: string | null
          pending_changed_by: string | null
          pending_child_unit_price: number | null
          pending_customer_notes: string | null
          pending_day_index: number | null
          pending_location_address: string | null
          pending_location_lat: number | null
          pending_location_lng: number | null
          pending_marked_for_removal: boolean
          pending_override_children: number | null
          pending_override_people: number | null
          pending_partner_instructions: string | null
          pending_preferred_time: string | null
          pending_price_type: string | null
          pending_provider_email: string | null
          pending_provider_id: string | null
          pending_provider_name: string | null
          preferred_time: string | null
          price_indication: string | null
          price_type: string | null
          proforma_amount_excl_vat: number | null
          proforma_commission: number | null
          proforma_deadline: string | null
          proforma_sent_at: string | null
          proposed_date: string | null
          proposed_time: string | null
          provider_email: string | null
          provider_id: string
          provider_name: string
          purchase_invoice_id: string | null
          purchase_invoice_matched_at: string | null
          quoted_at: string | null
          quoted_notes: string | null
          quoted_price: number | null
          request_id: string
          skip_partner_notification: boolean | null
          status: string
          status_note: string | null
          status_updated_at: string | null
          status_updated_by: string | null
          ticket_last_emailed_at: string | null
          updated_at: string
          vat_rate: number | null
          version: number
        }
        Insert: {
          actual_invoiced_excl_vat?: number | null
          admin_price_notes?: string | null
          admin_price_override?: number | null
          admin_price_override_updated_at?: string | null
          admin_status_override_reason?: string | null
          auto_closed_reason?: string | null
          awaiting_customer_for_partner_send?: boolean
          billing_route?: string
          block_category: string
          block_id?: string | null
          block_name: string
          block_type: string
          booking_document_path?: string | null
          booking_group_id?: string | null
          booking_reference?: string | null
          bureau_arranged_at?: string | null
          bureau_arranged_notes?: string | null
          bureau_guide_contact?: string | null
          bureau_guide_name?: string | null
          child_max_age?: number | null
          child_min_age?: number | null
          child_unit_price?: number | null
          commission_amount?: number | null
          commission_basis?: string
          commission_basis_reason?: string | null
          commission_exempt?: boolean
          commission_exempt_at?: string | null
          commission_exempt_by?: string | null
          commission_exempt_reason?: string | null
          commission_invoice_id?: string | null
          commission_invoiced_at?: string | null
          commission_notes?: string | null
          commission_percentage?: number | null
          commission_status?: string | null
          confirmed_time?: string | null
          created_at?: string
          custom_briefing?: string | null
          customer_accepted_at?: string | null
          customer_approved_at?: string | null
          customer_counter_at?: string | null
          customer_counter_note?: string | null
          customer_counter_time?: string | null
          customer_notes?: string | null
          day_index?: number
          deviation_reason?: string | null
          duration?: string | null
          executed_at?: string | null
          external_url?: string | null
          id?: string
          invoiced_amount?: number | null
          invoiced_date?: string | null
          invoiced_file_path?: string | null
          invoiced_number?: string | null
          is_custom_quote?: boolean
          item_quote_status?: string | null
          location_address?: string | null
          location_lat?: number | null
          location_lng?: number | null
          override_children?: number | null
          override_people?: number | null
          parent_item_id?: string | null
          partner_dismissed_at?: string | null
          partner_dismissed_reason?: string | null
          partner_handling?: string
          partner_instructions?: string | null
          partner_price_change_acknowledged_at?: string | null
          partner_purchase_price?: number | null
          pending_added?: boolean
          pending_admin_price_notes?: string | null
          pending_admin_price_override?: number | null
          pending_baseline?: Json | null
          pending_block_name?: string | null
          pending_block_type?: string | null
          pending_changed_at?: string | null
          pending_changed_by?: string | null
          pending_child_unit_price?: number | null
          pending_customer_notes?: string | null
          pending_day_index?: number | null
          pending_location_address?: string | null
          pending_location_lat?: number | null
          pending_location_lng?: number | null
          pending_marked_for_removal?: boolean
          pending_override_children?: number | null
          pending_override_people?: number | null
          pending_partner_instructions?: string | null
          pending_preferred_time?: string | null
          pending_price_type?: string | null
          pending_provider_email?: string | null
          pending_provider_id?: string | null
          pending_provider_name?: string | null
          preferred_time?: string | null
          price_indication?: string | null
          price_type?: string | null
          proforma_amount_excl_vat?: number | null
          proforma_commission?: number | null
          proforma_deadline?: string | null
          proforma_sent_at?: string | null
          proposed_date?: string | null
          proposed_time?: string | null
          provider_email?: string | null
          provider_id: string
          provider_name: string
          purchase_invoice_id?: string | null
          purchase_invoice_matched_at?: string | null
          quoted_at?: string | null
          quoted_notes?: string | null
          quoted_price?: number | null
          request_id: string
          skip_partner_notification?: boolean | null
          status?: string
          status_note?: string | null
          status_updated_at?: string | null
          status_updated_by?: string | null
          ticket_last_emailed_at?: string | null
          updated_at?: string
          vat_rate?: number | null
          version?: number
        }
        Update: {
          actual_invoiced_excl_vat?: number | null
          admin_price_notes?: string | null
          admin_price_override?: number | null
          admin_price_override_updated_at?: string | null
          admin_status_override_reason?: string | null
          auto_closed_reason?: string | null
          awaiting_customer_for_partner_send?: boolean
          billing_route?: string
          block_category?: string
          block_id?: string | null
          block_name?: string
          block_type?: string
          booking_document_path?: string | null
          booking_group_id?: string | null
          booking_reference?: string | null
          bureau_arranged_at?: string | null
          bureau_arranged_notes?: string | null
          bureau_guide_contact?: string | null
          bureau_guide_name?: string | null
          child_max_age?: number | null
          child_min_age?: number | null
          child_unit_price?: number | null
          commission_amount?: number | null
          commission_basis?: string
          commission_basis_reason?: string | null
          commission_exempt?: boolean
          commission_exempt_at?: string | null
          commission_exempt_by?: string | null
          commission_exempt_reason?: string | null
          commission_invoice_id?: string | null
          commission_invoiced_at?: string | null
          commission_notes?: string | null
          commission_percentage?: number | null
          commission_status?: string | null
          confirmed_time?: string | null
          created_at?: string
          custom_briefing?: string | null
          customer_accepted_at?: string | null
          customer_approved_at?: string | null
          customer_counter_at?: string | null
          customer_counter_note?: string | null
          customer_counter_time?: string | null
          customer_notes?: string | null
          day_index?: number
          deviation_reason?: string | null
          duration?: string | null
          executed_at?: string | null
          external_url?: string | null
          id?: string
          invoiced_amount?: number | null
          invoiced_date?: string | null
          invoiced_file_path?: string | null
          invoiced_number?: string | null
          is_custom_quote?: boolean
          item_quote_status?: string | null
          location_address?: string | null
          location_lat?: number | null
          location_lng?: number | null
          override_children?: number | null
          override_people?: number | null
          parent_item_id?: string | null
          partner_dismissed_at?: string | null
          partner_dismissed_reason?: string | null
          partner_handling?: string
          partner_instructions?: string | null
          partner_price_change_acknowledged_at?: string | null
          partner_purchase_price?: number | null
          pending_added?: boolean
          pending_admin_price_notes?: string | null
          pending_admin_price_override?: number | null
          pending_baseline?: Json | null
          pending_block_name?: string | null
          pending_block_type?: string | null
          pending_changed_at?: string | null
          pending_changed_by?: string | null
          pending_child_unit_price?: number | null
          pending_customer_notes?: string | null
          pending_day_index?: number | null
          pending_location_address?: string | null
          pending_location_lat?: number | null
          pending_location_lng?: number | null
          pending_marked_for_removal?: boolean
          pending_override_children?: number | null
          pending_override_people?: number | null
          pending_partner_instructions?: string | null
          pending_preferred_time?: string | null
          pending_price_type?: string | null
          pending_provider_email?: string | null
          pending_provider_id?: string | null
          pending_provider_name?: string | null
          preferred_time?: string | null
          price_indication?: string | null
          price_type?: string | null
          proforma_amount_excl_vat?: number | null
          proforma_commission?: number | null
          proforma_deadline?: string | null
          proforma_sent_at?: string | null
          proposed_date?: string | null
          proposed_time?: string | null
          provider_email?: string | null
          provider_id?: string
          provider_name?: string
          purchase_invoice_id?: string | null
          purchase_invoice_matched_at?: string | null
          quoted_at?: string | null
          quoted_notes?: string | null
          quoted_price?: number | null
          request_id?: string
          skip_partner_notification?: boolean | null
          status?: string
          status_note?: string | null
          status_updated_at?: string | null
          status_updated_by?: string | null
          ticket_last_emailed_at?: string | null
          updated_at?: string
          vat_rate?: number | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "program_request_items_parent_item_id_fkey"
            columns: ["parent_item_id"]
            isOneToOne: false
            referencedRelation: "program_request_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "program_request_items_purchase_invoice_id_fkey"
            columns: ["purchase_invoice_id"]
            isOneToOne: false
            referencedRelation: "partner_purchase_invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "program_request_items_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "program_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      program_requests: {
        Row: {
          admin_created_by: string | null
          aftersales_sent_at: string | null
          archived_at: string | null
          attribution: Json | null
          billing_address_city: string | null
          billing_address_postal: string | null
          billing_address_street: string | null
          billing_company_name: string | null
          billing_contact_email: string | null
          billing_country: string
          billing_contact_name: string | null
          billing_kvk_number: string | null
          billing_reference: string | null
          billing_vat_number: string | null
          cancellation_reason: string | null
          cancelled_at: string | null
          catering_location_text: string | null
          catering_start_time: string | null
          completed_at: string | null
          completed_by: string | null
          completion_manually_overridden: boolean
          completion_override_outstanding: number | null
          completion_override_reason: string | null
          completion_status: string | null
          created_at: string
          customer_company: string | null
          customer_email: string
          customer_name: string
          customer_phone: string
          customer_token: string
          review_token: string
          participant_token: string
          dietary_notes: string | null
          excluded_fees: string[]
          expires_at: string
          fee_snapshot: Json | null
          general_notes: string | null
          guest_details_updated_at: string | null
          group_situation: string | null
          crossing_choice: string | null
          bike_choice: string | null
          start_location: string | null
          arrival_time: string | null
          departure_time: string | null
          guest_names: string | null
          has_horeca_on_site: boolean | null
          id: string
          invoice_spec_total_incl_vat: number | null
          invoice_spec_updated_at: string | null
          invoicing_mode: string
          last_published_at: string | null
          linked_accommodation_id: string | null
          number_of_people: number
          origin: string
          program_description: string | null
          program_published_at: string | null
          quote_pdf_path: string | null
          quote_personal_message: string | null
          quote_sent_at: string | null
          quote_sent_by: string | null
          quote_status: string | null
          quote_valid_until: string | null
          reference_number: string | null
          reopened_reason: string | null
          selected_dates: Json
          signature_id: string | null
          signature_ip: string | null
          signature_name: string | null
          signature_user_agent: string | null
          snoozed_at: string | null
          snoozed_by: string | null
          snoozed_reason: string | null
          snoozed_until: string | null
          status: string
          terms_accepted_at: string | null
          terms_version: string | null
          updated_at: string
        }
        Insert: {
          admin_created_by?: string | null
          aftersales_sent_at?: string | null
          archived_at?: string | null
          attribution?: Json | null
          billing_address_city?: string | null
          billing_address_postal?: string | null
          billing_address_street?: string | null
          billing_company_name?: string | null
          billing_contact_email?: string | null
          billing_country?: string
          billing_contact_name?: string | null
          billing_kvk_number?: string | null
          billing_reference?: string | null
          billing_vat_number?: string | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          catering_location_text?: string | null
          catering_start_time?: string | null
          completed_at?: string | null
          completed_by?: string | null
          completion_manually_overridden?: boolean
          completion_override_outstanding?: number | null
          completion_override_reason?: string | null
          completion_status?: string | null
          created_at?: string
          customer_company?: string | null
          customer_email: string
          customer_name: string
          customer_phone: string
          customer_token: string
          review_token?: string
          participant_token?: string
          dietary_notes?: string | null
          excluded_fees?: string[]
          expires_at?: string
          fee_snapshot?: Json | null
          general_notes?: string | null
          guest_details_updated_at?: string | null
          group_situation?: string | null
          crossing_choice?: string | null
          bike_choice?: string | null
          start_location?: string | null
          arrival_time?: string | null
          departure_time?: string | null
          guest_names?: string | null
          has_horeca_on_site?: boolean | null
          id?: string
          invoice_spec_total_incl_vat?: number | null
          invoice_spec_updated_at?: string | null
          invoicing_mode?: string
          last_published_at?: string | null
          linked_accommodation_id?: string | null
          number_of_people?: number
          origin?: string
          program_description?: string | null
          program_published_at?: string | null
          quote_pdf_path?: string | null
          quote_personal_message?: string | null
          quote_sent_at?: string | null
          quote_sent_by?: string | null
          quote_status?: string | null
          quote_valid_until?: string | null
          reference_number?: string | null
          reopened_reason?: string | null
          selected_dates?: Json
          signature_id?: string | null
          signature_ip?: string | null
          signature_name?: string | null
          signature_user_agent?: string | null
          snoozed_at?: string | null
          snoozed_by?: string | null
          snoozed_reason?: string | null
          snoozed_until?: string | null
          status?: string
          terms_accepted_at?: string | null
          terms_version?: string | null
          updated_at?: string
        }
        Update: {
          admin_created_by?: string | null
          aftersales_sent_at?: string | null
          archived_at?: string | null
          attribution?: Json | null
          billing_address_city?: string | null
          billing_address_postal?: string | null
          billing_address_street?: string | null
          billing_company_name?: string | null
          billing_contact_email?: string | null
          billing_country?: string
          billing_contact_name?: string | null
          billing_kvk_number?: string | null
          billing_reference?: string | null
          billing_vat_number?: string | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          catering_location_text?: string | null
          catering_start_time?: string | null
          completed_at?: string | null
          completed_by?: string | null
          completion_manually_overridden?: boolean
          completion_override_outstanding?: number | null
          completion_override_reason?: string | null
          completion_status?: string | null
          created_at?: string
          customer_company?: string | null
          customer_email?: string
          customer_name?: string
          customer_phone?: string
          customer_token?: string
          review_token?: string
          participant_token?: string
          dietary_notes?: string | null
          excluded_fees?: string[]
          expires_at?: string
          fee_snapshot?: Json | null
          general_notes?: string | null
          guest_details_updated_at?: string | null
          group_situation?: string | null
          crossing_choice?: string | null
          bike_choice?: string | null
          start_location?: string | null
          arrival_time?: string | null
          departure_time?: string | null
          guest_names?: string | null
          has_horeca_on_site?: boolean | null
          id?: string
          invoice_spec_total_incl_vat?: number | null
          invoice_spec_updated_at?: string | null
          invoicing_mode?: string
          last_published_at?: string | null
          linked_accommodation_id?: string | null
          number_of_people?: number
          origin?: string
          program_description?: string | null
          program_published_at?: string | null
          quote_pdf_path?: string | null
          quote_personal_message?: string | null
          quote_sent_at?: string | null
          quote_sent_by?: string | null
          quote_status?: string | null
          quote_valid_until?: string | null
          reference_number?: string | null
          reopened_reason?: string | null
          selected_dates?: Json
          signature_id?: string | null
          signature_ip?: string | null
          signature_name?: string | null
          signature_user_agent?: string | null
          snoozed_at?: string | null
          snoozed_by?: string | null
          snoozed_reason?: string | null
          snoozed_until?: string | null
          status?: string
          terms_accepted_at?: string | null
          terms_version?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "program_requests_linked_accommodation_id_fkey"
            columns: ["linked_accommodation_id"]
            isOneToOne: true
            referencedRelation: "accommodation_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "program_requests_linked_accommodation_id_fkey"
            columns: ["linked_accommodation_id"]
            isOneToOne: true
            referencedRelation: "partner_accommodation_requests_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      project_proforma_lines: {
        Row: {
          accepted_amount_incl_vat: number | null
          accommodation_quote_id: string | null
          amount_excl_vat: number
          amount_incl_vat: number
          created_at: string
          description: string
          fee_key: string | null
          hidden_reason: string | null
          id: string
          item_id: string | null
          kind: string
          line_key: string | null
          line_status: string
          origin: string
          proforma_id: string
          purchase_invoice_id: string | null
          purchase_invoice_line_id: string | null
          quantity: number
          quantity_label: string | null
          quote_amount_incl_vat: number | null
          replaces_line_id: string | null
          section: string
          sort_order: number
          sub_description: string | null
          unit_price_excl_vat: number
          unit_suffix: string
          updated_at: string
          vat_amount: number
          vat_rate: number
        }
        Insert: {
          accepted_amount_incl_vat?: number | null
          accommodation_quote_id?: string | null
          amount_excl_vat?: number
          amount_incl_vat?: number
          created_at?: string
          description?: string
          fee_key?: string | null
          hidden_reason?: string | null
          id?: string
          item_id?: string | null
          kind?: string
          line_key?: string | null
          line_status?: string
          origin?: string
          proforma_id: string
          purchase_invoice_id?: string | null
          purchase_invoice_line_id?: string | null
          quantity?: number
          quantity_label?: string | null
          quote_amount_incl_vat?: number | null
          replaces_line_id?: string | null
          section?: string
          sort_order?: number
          sub_description?: string | null
          unit_price_excl_vat?: number
          unit_suffix?: string
          updated_at?: string
          vat_amount?: number
          vat_rate?: number
        }
        Update: {
          accepted_amount_incl_vat?: number | null
          accommodation_quote_id?: string | null
          amount_excl_vat?: number
          amount_incl_vat?: number
          created_at?: string
          description?: string
          fee_key?: string | null
          hidden_reason?: string | null
          id?: string
          item_id?: string | null
          kind?: string
          line_key?: string | null
          line_status?: string
          origin?: string
          proforma_id?: string
          purchase_invoice_id?: string | null
          purchase_invoice_line_id?: string | null
          quantity?: number
          quantity_label?: string | null
          quote_amount_incl_vat?: number | null
          replaces_line_id?: string | null
          section?: string
          sort_order?: number
          sub_description?: string | null
          unit_price_excl_vat?: number
          unit_suffix?: string
          updated_at?: string
          vat_amount?: number
          vat_rate?: number
        }
        Relationships: [
          {
            foreignKeyName: "project_proforma_lines_accommodation_quote_id_fkey"
            columns: ["accommodation_quote_id"]
            isOneToOne: false
            referencedRelation: "accommodation_quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_proforma_lines_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "program_request_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_proforma_lines_proforma_id_fkey"
            columns: ["proforma_id"]
            isOneToOne: false
            referencedRelation: "project_proformas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_proforma_lines_purchase_invoice_id_fkey"
            columns: ["purchase_invoice_id"]
            isOneToOne: false
            referencedRelation: "partner_purchase_invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_proforma_lines_purchase_invoice_line_id_fkey"
            columns: ["purchase_invoice_line_id"]
            isOneToOne: false
            referencedRelation: "purchase_invoice_lines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_proforma_lines_replaces_line_id_fkey"
            columns: ["replaces_line_id"]
            isOneToOne: false
            referencedRelation: "project_proforma_lines"
            referencedColumns: ["id"]
          },
        ]
      }
      project_proformas: {
        Row: {
          accepted_at: string
          created_at: string
          created_by: string | null
          id: string
          registered_invoice_id: string | null
          request_id: string
          status: string
          updated_at: string
        }
        Insert: {
          accepted_at?: string
          created_at?: string
          created_by?: string | null
          id?: string
          registered_invoice_id?: string | null
          request_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          accepted_at?: string
          created_at?: string
          created_by?: string | null
          id?: string
          registered_invoice_id?: string | null
          request_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_proformas_registered_invoice_id_fkey"
            columns: ["registered_invoice_id"]
            isOneToOne: false
            referencedRelation: "bureau_invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_proformas_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "program_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      program_revision_charges: {
        Row: {
          amount: number
          billable: boolean
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          published_at: string
          request_id: string
          round: number
          updated_at: string
        }
        Insert: {
          amount?: number
          billable?: boolean
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          published_at?: string
          request_id: string
          round: number
          updated_at?: string
        }
        Update: {
          amount?: number
          billable?: boolean
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          published_at?: string
          request_id?: string
          round?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "program_revision_charges_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "program_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      program_template_items: {
        Row: {
          block_id: string
          created_at: string | null
          day_index: number
          id: string
          notes: string | null
          preferred_time: string | null
          sort_order: number | null
          template_id: string
        }
        Insert: {
          block_id: string
          created_at?: string | null
          day_index?: number
          id?: string
          notes?: string | null
          preferred_time?: string | null
          sort_order?: number | null
          template_id: string
        }
        Update: {
          block_id?: string
          created_at?: string | null
          day_index?: number
          id?: string
          notes?: string | null
          preferred_time?: string | null
          sort_order?: number | null
          template_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "program_template_items_block_id_fkey"
            columns: ["block_id"]
            isOneToOne: false
            referencedRelation: "building_blocks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "program_template_items_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "program_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      program_templates: {
        Row: {
          created_at: string | null
          description: string | null
          duration_days: number
          id: string
          image_url: string | null
          indicative_price_pp: number | null
          is_published: boolean | null
          name: string
          short_description: string | null
          sort_order: number | null
          target_group: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          duration_days: number
          id: string
          image_url?: string | null
          indicative_price_pp?: number | null
          is_published?: boolean | null
          name: string
          short_description?: string | null
          sort_order?: number | null
          target_group?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          duration_days?: number
          id?: string
          image_url?: string | null
          indicative_price_pp?: number | null
          is_published?: boolean | null
          name?: string
          short_description?: string | null
          sort_order?: number | null
          target_group?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      project_communications: {
        Row: {
          accommodation_id: string | null
          answered_at: string | null
          answered_by: string | null
          archived_at: string | null
          audience: string
          communication_date: string | null
          communication_type: string
          contact_email: string | null
          contact_name: string | null
          content: string
          created_at: string | null
          direction: string
          html_body: string | null
          id: string
          logged_at: string | null
          logged_by: string | null
          metadata: Json | null
          request_id: string | null
          subject: string | null
          updated_at: string | null
        }
        Insert: {
          accommodation_id?: string | null
          answered_at?: string | null
          answered_by?: string | null
          archived_at?: string | null
          audience?: string
          communication_date?: string | null
          communication_type?: string
          contact_email?: string | null
          contact_name?: string | null
          content: string
          created_at?: string | null
          direction?: string
          html_body?: string | null
          id?: string
          logged_at?: string | null
          logged_by?: string | null
          metadata?: Json | null
          request_id?: string | null
          subject?: string | null
          updated_at?: string | null
        }
        Update: {
          accommodation_id?: string | null
          answered_at?: string | null
          answered_by?: string | null
          archived_at?: string | null
          audience?: string
          communication_date?: string | null
          communication_type?: string
          contact_email?: string | null
          contact_name?: string | null
          content?: string
          created_at?: string | null
          direction?: string
          html_body?: string | null
          id?: string
          logged_at?: string | null
          logged_by?: string | null
          metadata?: Json | null
          request_id?: string | null
          subject?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_communications_accommodation_id_fkey"
            columns: ["accommodation_id"]
            isOneToOne: false
            referencedRelation: "accommodation_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_communications_accommodation_id_fkey"
            columns: ["accommodation_id"]
            isOneToOne: false
            referencedRelation: "partner_accommodation_requests_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_communications_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "program_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      project_documents: {
        Row: {
          accommodation_request_id: string | null
          created_at: string
          description: string | null
          file_name: string
          file_path: string
          file_size: number | null
          id: string
          is_visible_to_customer: boolean
          is_visible_to_partners: boolean
          label: string | null
          mime_type: string | null
          program_request_id: string | null
          scope: string
          updated_at: string
          uploaded_by: string
          uploaded_by_name: string | null
          uploaded_by_partner_id: string | null
          uploaded_by_user_id: string | null
        }
        Insert: {
          accommodation_request_id?: string | null
          created_at?: string
          description?: string | null
          file_name: string
          file_path: string
          file_size?: number | null
          id?: string
          is_visible_to_customer?: boolean
          is_visible_to_partners?: boolean
          label?: string | null
          mime_type?: string | null
          program_request_id?: string | null
          scope: string
          updated_at?: string
          uploaded_by: string
          uploaded_by_name?: string | null
          uploaded_by_partner_id?: string | null
          uploaded_by_user_id?: string | null
        }
        Update: {
          accommodation_request_id?: string | null
          created_at?: string
          description?: string | null
          file_name?: string
          file_path?: string
          file_size?: number | null
          id?: string
          is_visible_to_customer?: boolean
          is_visible_to_partners?: boolean
          label?: string | null
          mime_type?: string | null
          program_request_id?: string | null
          scope?: string
          updated_at?: string
          uploaded_by?: string
          uploaded_by_name?: string | null
          uploaded_by_partner_id?: string | null
          uploaded_by_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_documents_accommodation_request_id_fkey"
            columns: ["accommodation_request_id"]
            isOneToOne: false
            referencedRelation: "accommodation_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_documents_accommodation_request_id_fkey"
            columns: ["accommodation_request_id"]
            isOneToOne: false
            referencedRelation: "partner_accommodation_requests_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_documents_program_request_id_fkey"
            columns: ["program_request_id"]
            isOneToOne: false
            referencedRelation: "program_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_invoice_inbox: {
        Row: {
          attachment_filename: string | null
          attachment_path: string | null
          attachment_size: number | null
          body_text: string | null
          created_at: string
          from_email: string
          from_name: string | null
          id: string
          notes: string | null
          processed_at: string | null
          processed_by: string | null
          processed_invoice_id: string | null
          raw_payload: Json | null
          scan_error: string | null
          scan_result: Json | null
          scan_status: string
          status: string
          subject: string | null
          updated_at: string
        }
        Insert: {
          attachment_filename?: string | null
          attachment_path?: string | null
          attachment_size?: number | null
          body_text?: string | null
          created_at?: string
          from_email: string
          from_name?: string | null
          id?: string
          notes?: string | null
          processed_at?: string | null
          processed_by?: string | null
          processed_invoice_id?: string | null
          raw_payload?: Json | null
          scan_error?: string | null
          scan_result?: Json | null
          scan_status?: string
          status?: string
          subject?: string | null
          updated_at?: string
        }
        Update: {
          attachment_filename?: string | null
          attachment_path?: string | null
          attachment_size?: number | null
          body_text?: string | null
          created_at?: string
          from_email?: string
          from_name?: string | null
          id?: string
          notes?: string | null
          processed_at?: string | null
          processed_by?: string | null
          processed_invoice_id?: string | null
          raw_payload?: Json | null
          scan_error?: string | null
          scan_result?: Json | null
          scan_status?: string
          status?: string
          subject?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_invoice_inbox_processed_invoice_id_fkey"
            columns: ["processed_invoice_id"]
            isOneToOne: false
            referencedRelation: "partner_purchase_invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_invoice_lines: {
        Row: {
          amount_excl_vat: number
          amount_incl_vat: number
          booking_reference: string | null
          charge_status: string
          charged_at: string | null
          created_at: string
          departure_date: string | null
          description: string
          id: string
          invoice_id: string
          item_id: string | null
          lodging_quote_id: string | null
          lodging_target: string | null
          quantity: number
          request_id: string | null
          skip_reason: string | null
          sort_order: number
          unit_price: number
          vat_amount: number
          vat_rate: number
        }
        Insert: {
          amount_excl_vat?: number
          amount_incl_vat?: number
          booking_reference?: string | null
          charge_status?: string
          charged_at?: string | null
          created_at?: string
          departure_date?: string | null
          description: string
          id?: string
          invoice_id: string
          item_id?: string | null
          lodging_quote_id?: string | null
          lodging_target?: string | null
          quantity?: number
          request_id?: string | null
          skip_reason?: string | null
          sort_order?: number
          unit_price?: number
          vat_amount?: number
          vat_rate?: number
        }
        Update: {
          amount_excl_vat?: number
          amount_incl_vat?: number
          booking_reference?: string | null
          charge_status?: string
          charged_at?: string | null
          created_at?: string
          departure_date?: string | null
          description?: string
          id?: string
          invoice_id?: string
          item_id?: string | null
          lodging_quote_id?: string | null
          lodging_target?: string | null
          quantity?: number
          request_id?: string | null
          skip_reason?: string | null
          sort_order?: number
          unit_price?: number
          vat_amount?: number
          vat_rate?: number
        }
        Relationships: [
          {
            foreignKeyName: "purchase_invoice_lines_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "partner_purchase_invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_invoice_lines_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "program_request_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_invoice_lines_lodging_quote_id_fkey"
            columns: ["lodging_quote_id"]
            isOneToOne: false
            referencedRelation: "accommodation_quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_invoice_lines_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "program_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_invoice_reconciliation_findings: {
        Row: {
          created_at: string
          difference: number
          id: string
          in_batch_id: string | null
          invoice_id: string
          pdf_incl_candidates: Json | null
          pdf_incl_extracted: number | null
          resolution_note: string | null
          resolved_at: string | null
          resolved_by: string | null
          severity: string
          status: string
          stored_incl: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          difference: number
          id?: string
          in_batch_id?: string | null
          invoice_id: string
          pdf_incl_candidates?: Json | null
          pdf_incl_extracted?: number | null
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string
          status?: string
          stored_incl: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          difference?: number
          id?: string
          in_batch_id?: string | null
          invoice_id?: string
          pdf_incl_candidates?: Json | null
          pdf_incl_extracted?: number | null
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string
          status?: string
          stored_incl?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_invoice_reconciliation_findings_in_batch_id_fkey"
            columns: ["in_batch_id"]
            isOneToOne: false
            referencedRelation: "payment_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_invoice_reconciliation_findings_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "partner_purchase_invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_inbox: {
        Row: {
          attachment_filename: string | null
          attachment_path: string | null
          attachment_size: number | null
          attachments: Json
          body_html: string | null
          body_text: string | null
          created_at: string
          from_email: string
          from_name: string | null
          id: string
          notes: string | null
          processed_at: string | null
          processed_by: string | null
          processed_request_id: string | null
          raw_payload: Json | null
          received_at: string
          recipient: string | null
          scan_error: string | null
          scan_result: Json | null
          scan_status: string
          status: string
          subject: string | null
          updated_at: string
        }
        Insert: {
          attachment_filename?: string | null
          attachment_path?: string | null
          attachment_size?: number | null
          attachments?: Json
          body_html?: string | null
          body_text?: string | null
          created_at?: string
          from_email: string
          from_name?: string | null
          id?: string
          notes?: string | null
          processed_at?: string | null
          processed_by?: string | null
          processed_request_id?: string | null
          raw_payload?: Json | null
          received_at?: string
          recipient?: string | null
          scan_error?: string | null
          scan_result?: Json | null
          scan_status?: string
          status?: string
          subject?: string | null
          updated_at?: string
        }
        Update: {
          attachment_filename?: string | null
          attachment_path?: string | null
          attachment_size?: number | null
          attachments?: Json
          body_html?: string | null
          body_text?: string | null
          created_at?: string
          from_email?: string
          from_name?: string | null
          id?: string
          notes?: string | null
          processed_at?: string | null
          processed_by?: string | null
          processed_request_id?: string | null
          raw_payload?: Json | null
          received_at?: string
          recipient?: string | null
          scan_error?: string | null
          scan_result?: Json | null
          scan_status?: string
          status?: string
          subject?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sales_inbox_processed_request_id_fkey"
            columns: ["processed_request_id"]
            isOneToOne: false
            referencedRelation: "program_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      selftest_runs: {
        Row: {
          alerted_at: string | null
          autofixes: Json
          checks: Json
          error_message: string | null
          failed_count: number
          finished_at: string | null
          id: string
          started_at: string
          status: string
          triggered_by: string | null
        }
        Insert: {
          alerted_at?: string | null
          autofixes?: Json
          checks?: Json
          error_message?: string | null
          failed_count?: number
          finished_at?: string | null
          id?: string
          started_at?: string
          status?: string
          triggered_by?: string | null
        }
        Update: {
          alerted_at?: string | null
          autofixes?: Json
          checks?: Json
          error_message?: string | null
          failed_count?: number
          finished_at?: string | null
          id?: string
          started_at?: string
          status?: string
          triggered_by?: string | null
        }
        Relationships: []
      }
      reference_cases: {
        Row: {
          approval_sent_at: string | null
          approval_token: string
          approved_at: string | null
          approved_ip: string | null
          approved_name: string | null
          block_ids: string[]
          body: string
          company: string
          created_at: string
          days: number
          facts: Json
          feedback: string | null
          feedback_at: string | null
          group_size: number | null
          id: string
          intro: string
          landing_path: string
          photos: Json
          program: Json
          program_date: string | null
          published_at: string | null
          quote: string
          quote_author: string
          quote_role: string
          request_id: string | null
          review_id: string | null
          slug: string
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          approval_sent_at?: string | null
          approval_token?: string
          approved_at?: string | null
          approved_ip?: string | null
          approved_name?: string | null
          block_ids?: string[]
          body?: string
          company?: string
          created_at?: string
          days?: number
          facts?: Json
          feedback?: string | null
          feedback_at?: string | null
          group_size?: number | null
          id?: string
          intro?: string
          landing_path?: string
          photos?: Json
          program?: Json
          program_date?: string | null
          published_at?: string | null
          quote?: string
          quote_author?: string
          quote_role?: string
          request_id?: string | null
          review_id?: string | null
          slug: string
          status?: string
          title?: string
          updated_at?: string
        }
        Update: {
          approval_sent_at?: string | null
          approval_token?: string
          approved_at?: string | null
          approved_ip?: string | null
          approved_name?: string | null
          block_ids?: string[]
          body?: string
          company?: string
          created_at?: string
          days?: number
          facts?: Json
          feedback?: string | null
          feedback_at?: string | null
          group_size?: number | null
          id?: string
          intro?: string
          landing_path?: string
          photos?: Json
          program?: Json
          program_date?: string | null
          published_at?: string | null
          quote?: string
          quote_author?: string
          quote_role?: string
          request_id?: string | null
          review_id?: string | null
          slug?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reference_cases_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "program_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reference_cases_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "customer_reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      shared_programs: {
        Row: {
          cart_items: Json
          created_at: string
          expires_at: string
          id: string
          number_of_people: number
          selected_date: string | null
          share_code: string
        }
        Insert: {
          cart_items: Json
          created_at?: string
          expires_at?: string
          id?: string
          number_of_people?: number
          selected_date?: string | null
          share_code: string
        }
        Update: {
          cart_items?: Json
          created_at?: string
          expires_at?: string
          id?: string
          number_of_people?: number
          selected_date?: string | null
          share_code?: string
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
      wedding_referral_fee_schedules: {
        Row: {
          created_at: string
          effective_from: string
          id: string
          multi_day_surcharge: number
          note: string
          referral_kind: string
          tiers: Json
          updated_at: string
        }
        Insert: {
          created_at?: string
          effective_from: string
          id?: string
          multi_day_surcharge?: number
          note?: string
          referral_kind?: string
          tiers: Json
          updated_at?: string
        }
        Update: {
          created_at?: string
          effective_from?: string
          id?: string
          multi_day_surcharge?: number
          note?: string
          referral_kind?: string
          tiers?: Json
          updated_at?: string
        }
        Relationships: []
      }
      wedding_referrals: {
        Row: {
          anonymized_at: string | null
          claim_token: string
          couple_email: string | null
          couple_names: string
          couple_phone: string | null
          created_at: string
          created_by: string | null
          estimated_guests: number | null
          expected_wedding_date: string | null
          expected_wedding_precision: string
          expires_at: string
          fee_amount: number | null
          fee_calculated_amount: number | null
          fee_override_note: string
          fee_schedule_id: string | null
          final_day_guests: number | null
          final_wedding_date: string | null
          id: string
          invoice_date: string | null
          invoice_number: string | null
          invoice_paid_at: string | null
          invoice_status: string
          is_multi_day: boolean
          notes: string
          partner_claim: string
          partner_claim_first_contact_at: string | null
          partner_claim_note: string
          partner_claim_reported_at: string | null
          partner_claim_source: string | null
          partner_claim_submitted_at: string | null
          partner_email_log_id: string | null
          partner_id: string
          prior_contact_note: string
          referral_email_log_id: string | null
          referral_kind: string
          referred_at: string
          request_id: string | null
          requested_at: string
          sales_inbox_id: string | null
          status: string
          status_changed_at: string
          updated_at: string
        }
        Insert: {
          anonymized_at?: string | null
          claim_token?: string
          couple_email?: string | null
          couple_names: string
          couple_phone?: string | null
          created_at?: string
          created_by?: string | null
          estimated_guests?: number | null
          expected_wedding_date?: string | null
          expected_wedding_precision?: string
          expires_at?: string
          fee_amount?: number | null
          fee_calculated_amount?: number | null
          fee_override_note?: string
          fee_schedule_id?: string | null
          final_day_guests?: number | null
          final_wedding_date?: string | null
          id?: string
          invoice_date?: string | null
          invoice_number?: string | null
          invoice_paid_at?: string | null
          invoice_status?: string
          is_multi_day?: boolean
          notes?: string
          partner_claim?: string
          partner_claim_first_contact_at?: string | null
          partner_claim_note?: string
          partner_claim_reported_at?: string | null
          partner_claim_source?: string | null
          partner_claim_submitted_at?: string | null
          partner_email_log_id?: string | null
          partner_id: string
          prior_contact_note?: string
          referral_email_log_id?: string | null
          referral_kind?: string
          referred_at: string
          request_id?: string | null
          requested_at: string
          sales_inbox_id?: string | null
          status?: string
          status_changed_at?: string
          updated_at?: string
        }
        Update: {
          anonymized_at?: string | null
          claim_token?: string
          couple_email?: string | null
          couple_names?: string
          couple_phone?: string | null
          created_at?: string
          created_by?: string | null
          estimated_guests?: number | null
          expected_wedding_date?: string | null
          expected_wedding_precision?: string
          expires_at?: string
          fee_amount?: number | null
          fee_calculated_amount?: number | null
          fee_override_note?: string
          fee_schedule_id?: string | null
          final_day_guests?: number | null
          final_wedding_date?: string | null
          id?: string
          invoice_date?: string | null
          invoice_number?: string | null
          invoice_paid_at?: string | null
          invoice_status?: string
          is_multi_day?: boolean
          notes?: string
          partner_claim?: string
          partner_claim_first_contact_at?: string | null
          partner_claim_note?: string
          partner_claim_reported_at?: string | null
          partner_claim_source?: string | null
          partner_claim_submitted_at?: string | null
          partner_email_log_id?: string | null
          partner_id?: string
          prior_contact_note?: string
          referral_email_log_id?: string | null
          referral_kind?: string
          referred_at?: string
          request_id?: string | null
          requested_at?: string
          sales_inbox_id?: string | null
          status?: string
          status_changed_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "wedding_referrals_fee_schedule_id_fkey"
            columns: ["fee_schedule_id"]
            isOneToOne: false
            referencedRelation: "wedding_referral_fee_schedules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wedding_referrals_partner_email_log_id_fkey"
            columns: ["partner_email_log_id"]
            isOneToOne: false
            referencedRelation: "email_log"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wedding_referrals_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wedding_referrals_referral_email_log_id_fkey"
            columns: ["referral_email_log_id"]
            isOneToOne: false
            referencedRelation: "email_log"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wedding_referrals_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "program_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wedding_referrals_sales_inbox_id_fkey"
            columns: ["sales_inbox_id"]
            isOneToOne: false
            referencedRelation: "sales_inbox"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_contacts: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          partner_id: string | null
          phone_number: string
          request_id: string | null
          updated_at: string
          whatsapp_name: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          partner_id?: string | null
          phone_number: string
          request_id?: string | null
          updated_at?: string
          whatsapp_name?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          partner_id?: string | null
          phone_number?: string
          request_id?: string | null
          updated_at?: string
          whatsapp_name?: string | null
        }
        Relationships: []
      }
      organisatoren: {
        Row: {
          actief: boolean
          afzender_naam: string | null
          annuleringsstaffel: Json
          antwoord_email: string | null
          commissie_percentage: number
          created_at: string
          id: string
          kleur: string | null
          logo_url: string | null
          naam: string
          partner_id: string | null
          slug: string
          telefoon: string | null
          updated_at: string
          verkoopmodel: string
          voorwaarden_tekst: string | null
          voorwaarden_url: string | null
          website: string | null
        }
        Insert: {
          actief?: boolean
          afzender_naam?: string | null
          annuleringsstaffel?: Json
          antwoord_email?: string | null
          commissie_percentage?: number
          created_at?: string
          id?: string
          kleur?: string | null
          logo_url?: string | null
          naam: string
          partner_id?: string | null
          slug: string
          telefoon?: string | null
          updated_at?: string
          verkoopmodel?: string
          voorwaarden_tekst?: string | null
          voorwaarden_url?: string | null
          website?: string | null
        }
        Update: {
          actief?: boolean
          afzender_naam?: string | null
          annuleringsstaffel?: Json
          antwoord_email?: string | null
          commissie_percentage?: number
          created_at?: string
          id?: string
          kleur?: string | null
          logo_url?: string | null
          naam?: string
          partner_id?: string | null
          slug?: string
          telefoon?: string | null
          updated_at?: string
          verkoopmodel?: string
          voorwaarden_tekst?: string | null
          voorwaarden_url?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organisatoren_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
        ]
      }
      evenementen: {
        Row: {
          afbeelding_url: string | null
          afbeeldingen: Json
          begeleider: Json | null
          created_at: string
          faq: Json
          id: string
          inbegrepen: Json
          korte_tekst: string | null
          niet_inbegrepen: Json
          organisator_id: string
          slug: string
          soort: string
          sort_order: number
          status: string
          thema: string | null
          titel: string
          updated_at: string
          verhaal: Json
        }
        Insert: {
          afbeelding_url?: string | null
          afbeeldingen?: Json
          begeleider?: Json | null
          created_at?: string
          faq?: Json
          id?: string
          inbegrepen?: Json
          korte_tekst?: string | null
          niet_inbegrepen?: Json
          organisator_id: string
          slug: string
          soort?: string
          sort_order?: number
          status?: string
          thema?: string | null
          titel: string
          updated_at?: string
          verhaal?: Json
        }
        Update: {
          afbeelding_url?: string | null
          afbeeldingen?: Json
          begeleider?: Json | null
          created_at?: string
          faq?: Json
          id?: string
          inbegrepen?: Json
          korte_tekst?: string | null
          niet_inbegrepen?: Json
          organisator_id?: string
          slug?: string
          soort?: string
          sort_order?: number
          status?: string
          thema?: string | null
          titel?: string
          updated_at?: string
          verhaal?: Json
        }
        Relationships: [
          {
            foreignKeyName: "evenementen_organisator_id_fkey"
            columns: ["organisator_id"]
            isOneToOne: false
            referencedRelation: "organisatoren"
            referencedColumns: ["id"]
          },
        ]
      }
      edities: {
        Row: {
          begin_datum: string
          besluit_gemeld_at: string | null
          besluitdatum: string | null
          created_at: string
          doeksen_code: string | null
          doeksen_codes: string[]
          doeksen_tekst: string | null
          eind_datum: string
          evenement_id: string
          id: string
          min_deelnemers: number
          naam: string | null
          programma_zichtbaar_vanaf: string | null
          project_id: string | null
          schema: Json
          status: string
          updated_at: string
          verkoop_open: string | null
          verkoop_sluit: string | null
          vraag_boot: boolean
        }
        Insert: {
          begin_datum: string
          besluit_gemeld_at?: string | null
          besluitdatum?: string | null
          created_at?: string
          doeksen_code?: string | null
          doeksen_codes?: string[]
          doeksen_tekst?: string | null
          eind_datum: string
          evenement_id: string
          id?: string
          min_deelnemers?: number
          naam?: string | null
          programma_zichtbaar_vanaf?: string | null
          project_id?: string | null
          schema?: Json
          status?: string
          updated_at?: string
          verkoop_open?: string | null
          verkoop_sluit?: string | null
          vraag_boot?: boolean
        }
        Update: {
          begin_datum?: string
          besluit_gemeld_at?: string | null
          besluitdatum?: string | null
          created_at?: string
          doeksen_code?: string | null
          doeksen_codes?: string[]
          doeksen_tekst?: string | null
          eind_datum?: string
          evenement_id?: string
          id?: string
          min_deelnemers?: number
          naam?: string | null
          programma_zichtbaar_vanaf?: string | null
          project_id?: string | null
          schema?: Json
          status?: string
          updated_at?: string
          verkoop_open?: string | null
          verkoop_sluit?: string | null
          vraag_boot?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "edities_evenement_id_fkey"
            columns: ["evenement_id"]
            isOneToOne: false
            referencedRelation: "evenementen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "edities_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "program_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      capaciteitspools: {
        Row: {
          buffer: number
          created_at: string
          editie_id: string
          id: string
          maximum: number
          naam: string
          sort_order: number
        }
        Insert: {
          buffer?: number
          created_at?: string
          editie_id: string
          id?: string
          maximum: number
          naam: string
          sort_order?: number
        }
        Update: {
          buffer?: number
          created_at?: string
          editie_id?: string
          id?: string
          maximum?: number
          naam?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "capaciteitspools_editie_id_fkey"
            columns: ["editie_id"]
            isOneToOne: false
            referencedRelation: "edities"
            referencedColumns: ["id"]
          },
        ]
      }
      ticketsoorten: {
        Row: {
          aankomst_standaard: string | null
          actief: boolean
          annuleringsregels: Json
          bevat_logies: boolean
          btw_tarief: number
          created_at: string
          editie_id: string
          id: string
          max_per_bestelling: number
          maximum: number | null
          min_per_bestelling: number
          naam: string
          nachten: number | null
          omschrijving: string | null
          pool_id: string | null
          prijs: number
          sort_order: number
          updated_at: string
          verkoop_open: string | null
          verkoop_sluit: string | null
          vertrek_standaard: string | null
          zichtbaarheid: string
        }
        Insert: {
          aankomst_standaard?: string | null
          actief?: boolean
          annuleringsregels?: Json
          bevat_logies?: boolean
          btw_tarief?: number
          created_at?: string
          editie_id: string
          id?: string
          max_per_bestelling?: number
          maximum?: number | null
          min_per_bestelling?: number
          naam: string
          nachten?: number | null
          omschrijving?: string | null
          pool_id?: string | null
          prijs?: number
          sort_order?: number
          updated_at?: string
          verkoop_open?: string | null
          verkoop_sluit?: string | null
          vertrek_standaard?: string | null
          zichtbaarheid?: string
        }
        Update: {
          aankomst_standaard?: string | null
          actief?: boolean
          annuleringsregels?: Json
          bevat_logies?: boolean
          btw_tarief?: number
          created_at?: string
          editie_id?: string
          id?: string
          max_per_bestelling?: number
          maximum?: number | null
          min_per_bestelling?: number
          naam?: string
          nachten?: number | null
          omschrijving?: string | null
          pool_id?: string | null
          prijs?: number
          sort_order?: number
          updated_at?: string
          verkoop_open?: string | null
          verkoop_sluit?: string | null
          vertrek_standaard?: string | null
          zichtbaarheid?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticketsoorten_editie_id_fkey"
            columns: ["editie_id"]
            isOneToOne: false
            referencedRelation: "edities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticketsoorten_pool_id_fkey"
            columns: ["pool_id"]
            isOneToOne: false
            referencedRelation: "capaciteitspools"
            referencedColumns: ["id"]
          },
        ]
      }
      opties: {
        Row: {
          actief: boolean
          alleen_met_code: boolean
          block_id: string | null
          btw_tarief: number
          created_at: string
          dag: string | null
          editie_id: string
          id: string
          naam: string
          omschrijving: string | null
          per: string
          pool_id: string | null
          prijs: number
          sort_order: number
          tijd: string | null
          updated_at: string
        }
        Insert: {
          actief?: boolean
          alleen_met_code?: boolean
          block_id?: string | null
          btw_tarief?: number
          created_at?: string
          dag?: string | null
          editie_id: string
          id?: string
          naam: string
          omschrijving?: string | null
          per?: string
          pool_id?: string | null
          prijs?: number
          sort_order?: number
          tijd?: string | null
          updated_at?: string
        }
        Update: {
          actief?: boolean
          alleen_met_code?: boolean
          block_id?: string | null
          btw_tarief?: number
          created_at?: string
          dag?: string | null
          editie_id?: string
          id?: string
          naam?: string
          omschrijving?: string | null
          per?: string
          pool_id?: string | null
          prijs?: number
          sort_order?: number
          tijd?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "opties_editie_id_fkey"
            columns: ["editie_id"]
            isOneToOne: false
            referencedRelation: "edities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opties_pool_id_fkey"
            columns: ["pool_id"]
            isOneToOne: false
            referencedRelation: "capaciteitspools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opties_block_id_fkey"
            columns: ["block_id"]
            isOneToOne: false
            referencedRelation: "building_blocks"
            referencedColumns: ["id"]
          },
        ]
      }
      kortingscodes: {
        Row: {
          actief: boolean
          code: string
          created_at: string
          editie_id: string | null
          evenement_id: string
          gebruikt: number
          geldig_tot: string | null
          geldig_van: string | null
          geldig_voor: Json
          id: string
          max_gebruik: number | null
          soort: string
          waarde: number | null
        }
        Insert: {
          actief?: boolean
          code: string
          created_at?: string
          editie_id?: string | null
          evenement_id: string
          gebruikt?: number
          geldig_tot?: string | null
          geldig_van?: string | null
          geldig_voor?: Json
          id?: string
          max_gebruik?: number | null
          soort: string
          waarde?: number | null
        }
        Update: {
          actief?: boolean
          code?: string
          created_at?: string
          editie_id?: string | null
          evenement_id?: string
          gebruikt?: number
          geldig_tot?: string | null
          geldig_van?: string | null
          geldig_voor?: Json
          id?: string
          max_gebruik?: number | null
          soort?: string
          waarde?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "kortingscodes_evenement_id_fkey"
            columns: ["evenement_id"]
            isOneToOne: false
            referencedRelation: "evenementen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kortingscodes_editie_id_fkey"
            columns: ["editie_id"]
            isOneToOne: false
            referencedRelation: "edities"
            referencedColumns: ["id"]
          },
        ]
      }
      bestelnummer_reeksen: {
        Row: {
          jaar_maand: string
          last_seq: number
        }
        Insert: {
          jaar_maand: string
          last_seq?: number
        }
        Update: {
          jaar_maand?: string
          last_seq?: number
        }
        Relationships: []
      }
      bestellingen: {
        Row: {
          aantal_personen: number
          annuleringsreden: string | null
          betaald_at: string | null
          betaaltermijn_tot: string | null
          boot_antwoord: string | null
          bron: string
          created_at: string
          dieet: string | null
          doeksen_code: string | null
          editie_id: string
          factuur_id: string | null
          geannuleerd_at: string | null
          gereserveerd_tot: string | null
          handtekening_naam: string | null
          herinnerd_op: string | null
          id: string
          ip: string | null
          koper_adres: Json | null
          koper_email: string
          koper_naam: string
          koper_telefoon: string | null
          korting: number
          kortingscode_id: string | null
          namen_gevraagd_at: string | null
          nummer: string | null
          opmerkingen: string | null
          organisator_snapshot: Json | null
          portaal_token: string
          status: string
          tickets_verzonden_at: string | null
          totaal: number
          updated_at: string
          user_agent: string | null
          voorwaarden_akkoord_at: string | null
        }
        Insert: {
          aantal_personen?: number
          annuleringsreden?: string | null
          betaald_at?: string | null
          betaaltermijn_tot?: string | null
          boot_antwoord?: string | null
          bron?: string
          created_at?: string
          dieet?: string | null
          doeksen_code?: string | null
          editie_id: string
          factuur_id?: string | null
          geannuleerd_at?: string | null
          gereserveerd_tot?: string | null
          handtekening_naam?: string | null
          herinnerd_op?: string | null
          id?: string
          ip?: string | null
          koper_adres?: Json | null
          koper_email: string
          koper_naam: string
          koper_telefoon?: string | null
          korting?: number
          kortingscode_id?: string | null
          namen_gevraagd_at?: string | null
          nummer?: string | null
          opmerkingen?: string | null
          organisator_snapshot?: Json | null
          portaal_token?: string
          status?: string
          tickets_verzonden_at?: string | null
          totaal?: number
          updated_at?: string
          user_agent?: string | null
          voorwaarden_akkoord_at?: string | null
        }
        Update: {
          aantal_personen?: number
          annuleringsreden?: string | null
          betaald_at?: string | null
          betaaltermijn_tot?: string | null
          boot_antwoord?: string | null
          bron?: string
          created_at?: string
          dieet?: string | null
          doeksen_code?: string | null
          editie_id?: string
          factuur_id?: string | null
          geannuleerd_at?: string | null
          gereserveerd_tot?: string | null
          handtekening_naam?: string | null
          herinnerd_op?: string | null
          id?: string
          ip?: string | null
          koper_adres?: Json | null
          koper_email?: string
          koper_naam?: string
          koper_telefoon?: string | null
          korting?: number
          kortingscode_id?: string | null
          namen_gevraagd_at?: string | null
          nummer?: string | null
          opmerkingen?: string | null
          organisator_snapshot?: Json | null
          portaal_token?: string
          status?: string
          tickets_verzonden_at?: string | null
          totaal?: number
          updated_at?: string
          user_agent?: string | null
          voorwaarden_akkoord_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bestellingen_editie_id_fkey"
            columns: ["editie_id"]
            isOneToOne: false
            referencedRelation: "edities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bestellingen_kortingscode_id_fkey"
            columns: ["kortingscode_id"]
            isOneToOne: false
            referencedRelation: "kortingscodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bestellingen_factuur_id_fkey"
            columns: ["factuur_id"]
            isOneToOne: false
            referencedRelation: "bureau_invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      allotmentverzoeken: {
        Row: {
          beantwoord_at: string | null
          bericht: string | null
          berichten: Json
          created_at: string
          evenement_id: string
          herinnerd_op: string | null
          id: string
          partner_id: string
          releasedatum: string | null
          status: string
          titel: string
          updated_at: string
          verzonden_at: string | null
        }
        Insert: {
          beantwoord_at?: string | null
          bericht?: string | null
          berichten?: Json
          created_at?: string
          evenement_id: string
          herinnerd_op?: string | null
          id?: string
          partner_id: string
          releasedatum?: string | null
          status?: string
          titel: string
          updated_at?: string
          verzonden_at?: string | null
        }
        Update: {
          beantwoord_at?: string | null
          bericht?: string | null
          berichten?: Json
          created_at?: string
          evenement_id?: string
          herinnerd_op?: string | null
          id?: string
          partner_id?: string
          releasedatum?: string | null
          status?: string
          titel?: string
          updated_at?: string
          verzonden_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "allotmentverzoeken_evenement_id_fkey"
            columns: ["evenement_id"]
            isOneToOne: false
            referencedRelation: "evenementen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "allotmentverzoeken_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
        ]
      }
      allotments: {
        Row: {
          aankomst: string
          aantal: number
          aantal_gevraagd: number
          beantwoord_at: string | null
          bericht_partner: string | null
          bijdrage_pp: number
          btw_tarief: number
          created_at: string
          editie_id: string
          id: string
          kamerlijst_verzonden_at: string | null
          kamertype: string
          max_bezetting: number
          max_extra_nachten: number
          partner_id: string
          prijs_per_nacht: number | null
          releasedatum: string | null
          room_type_id: string | null
          status: string
          toeslag_eenpersoons: number
          updated_at: string
          verlenging_prijs_per_nacht: number | null
          vertrek: string
          verzoek_id: string | null
          verzorging: string
          vrijgegeven_at: string | null
        }
        Insert: {
          aankomst: string
          aantal?: number
          aantal_gevraagd?: number
          beantwoord_at?: string | null
          bericht_partner?: string | null
          bijdrage_pp?: number
          btw_tarief?: number
          created_at?: string
          editie_id: string
          id?: string
          kamerlijst_verzonden_at?: string | null
          kamertype: string
          max_bezetting?: number
          max_extra_nachten?: number
          partner_id: string
          prijs_per_nacht?: number | null
          releasedatum?: string | null
          room_type_id?: string | null
          status?: string
          toeslag_eenpersoons?: number
          updated_at?: string
          verlenging_prijs_per_nacht?: number | null
          vertrek: string
          verzoek_id?: string | null
          verzorging?: string
          vrijgegeven_at?: string | null
        }
        Update: {
          aankomst?: string
          aantal?: number
          aantal_gevraagd?: number
          beantwoord_at?: string | null
          bericht_partner?: string | null
          bijdrage_pp?: number
          btw_tarief?: number
          created_at?: string
          editie_id?: string
          id?: string
          kamerlijst_verzonden_at?: string | null
          kamertype?: string
          max_bezetting?: number
          max_extra_nachten?: number
          partner_id?: string
          prijs_per_nacht?: number | null
          releasedatum?: string | null
          room_type_id?: string | null
          status?: string
          toeslag_eenpersoons?: number
          updated_at?: string
          verlenging_prijs_per_nacht?: number | null
          vertrek?: string
          verzoek_id?: string | null
          verzorging?: string
          vrijgegeven_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "allotments_editie_id_fkey"
            columns: ["editie_id"]
            isOneToOne: false
            referencedRelation: "edities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "allotments_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "allotments_room_type_id_fkey"
            columns: ["room_type_id"]
            isOneToOne: false
            referencedRelation: "partner_room_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "allotments_verzoek_id_fkey"
            columns: ["verzoek_id"]
            isOneToOne: false
            referencedRelation: "allotmentverzoeken"
            referencedColumns: ["id"]
          },
        ]
      }
      bestelregels: {
        Row: {
          aankomst: string | null
          aantal: number
          allotment_id: string | null
          bedrag: number
          bestelling_id: string
          bezetting: string | null
          btw_tarief: number
          id: string
          kamers: number
          nachten: number | null
          omschrijving: string
          optie_id: string | null
          pool_id: string | null
          prijs_per_stuk: number
          soort: string
          sort_order: number
          ticketsoort_id: string | null
          verkoper: string
          vertrek: string | null
        }
        Insert: {
          aankomst?: string | null
          aantal?: number
          allotment_id?: string | null
          bedrag?: number
          bestelling_id: string
          bezetting?: string | null
          btw_tarief?: number
          id?: string
          kamers?: number
          nachten?: number | null
          omschrijving: string
          optie_id?: string | null
          pool_id?: string | null
          prijs_per_stuk?: number
          soort: string
          sort_order?: number
          ticketsoort_id?: string | null
          verkoper?: string
          vertrek?: string | null
        }
        Update: {
          aankomst?: string | null
          aantal?: number
          allotment_id?: string | null
          bedrag?: number
          bestelling_id?: string
          bezetting?: string | null
          btw_tarief?: number
          id?: string
          kamers?: number
          nachten?: number | null
          omschrijving?: string
          optie_id?: string | null
          pool_id?: string | null
          prijs_per_stuk?: number
          soort?: string
          sort_order?: number
          ticketsoort_id?: string | null
          verkoper?: string
          vertrek?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bestelregels_bestelling_id_fkey"
            columns: ["bestelling_id"]
            isOneToOne: false
            referencedRelation: "bestellingen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bestelregels_ticketsoort_id_fkey"
            columns: ["ticketsoort_id"]
            isOneToOne: false
            referencedRelation: "ticketsoorten"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bestelregels_optie_id_fkey"
            columns: ["optie_id"]
            isOneToOne: false
            referencedRelation: "opties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bestelregels_pool_id_fkey"
            columns: ["pool_id"]
            isOneToOne: false
            referencedRelation: "capaciteitspools"
            referencedColumns: ["id"]
          },
        ]
      }
      tickets: {
        Row: {
          bestelling_id: string
          bestelregel_id: string | null
          code: string
          created_at: string
          gebruikt_at: string | null
          id: string
          naam: string | null
          status: string
          ticketsoort_id: string | null
        }
        Insert: {
          bestelling_id: string
          bestelregel_id?: string | null
          code?: string
          created_at?: string
          gebruikt_at?: string | null
          id?: string
          naam?: string | null
          status?: string
          ticketsoort_id?: string | null
        }
        Update: {
          bestelling_id?: string
          bestelregel_id?: string | null
          code?: string
          created_at?: string
          gebruikt_at?: string | null
          id?: string
          naam?: string | null
          status?: string
          ticketsoort_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tickets_bestelling_id_fkey"
            columns: ["bestelling_id"]
            isOneToOne: false
            referencedRelation: "bestellingen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_bestelregel_id_fkey"
            columns: ["bestelregel_id"]
            isOneToOne: false
            referencedRelation: "bestelregels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_ticketsoort_id_fkey"
            columns: ["ticketsoort_id"]
            isOneToOne: false
            referencedRelation: "ticketsoorten"
            referencedColumns: ["id"]
          },
        ]
      }
      betalingen: {
        Row: {
          aangemaakt_at: string
          bedrag: number
          bestelling_id: string
          betaald_at: string | null
          checkout_url: string | null
          factuur_id: string | null
          id: string
          laatste_webhook_at: string | null
          methode: string | null
          provider: string
          provider_id: string | null
          ruwe_status: Json | null
          status: string
          terugbetaald_bedrag: number
        }
        Insert: {
          aangemaakt_at?: string
          bedrag: number
          bestelling_id: string
          betaald_at?: string | null
          checkout_url?: string | null
          factuur_id?: string | null
          id?: string
          laatste_webhook_at?: string | null
          methode?: string | null
          provider: string
          provider_id?: string | null
          ruwe_status?: Json | null
          status?: string
          terugbetaald_bedrag?: number
        }
        Update: {
          aangemaakt_at?: string
          bedrag?: number
          bestelling_id?: string
          betaald_at?: string | null
          checkout_url?: string | null
          factuur_id?: string | null
          id?: string
          laatste_webhook_at?: string | null
          methode?: string | null
          provider?: string
          provider_id?: string | null
          ruwe_status?: Json | null
          status?: string
          terugbetaald_bedrag?: number
        }
        Relationships: [
          {
            foreignKeyName: "betalingen_factuur_id_fkey"
            columns: ["factuur_id"]
            isOneToOne: false
            referencedRelation: "bureau_invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "betalingen_bestelling_id_fkey"
            columns: ["bestelling_id"]
            isOneToOne: false
            referencedRelation: "bestellingen"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      published_reference_cases: {
        Row: {
          block_ids: string[] | null
          body: string | null
          company: string | null
          days: number | null
          facts: Json | null
          group_size: number | null
          id: string | null
          intro: string | null
          landing_path: string | null
          photos: Json | null
          program: Json | null
          program_date: string | null
          published_at: string | null
          quote: string | null
          quote_author: string | null
          quote_role: string | null
          slug: string | null
          title: string | null
          updated_at: string | null
        }
        Relationships: []
      }
      published_reviews: {
        Row: {
          author_name: string | null
          author_role: string | null
          block_ids: string[] | null
          company: string | null
          created_at: string | null
          entry_path: string | null
          id: string | null
          rating: number | null
          source: string | null
          tags: string[] | null
          text: string | null
        }
        Relationships: []
      }
      partner_accommodation_requests_safe: {
        Row: {
          accommodation_type: string | null
          arrival_date: string | null
          budget_range: string | null
          completed_at: string | null
          completion_status: string | null
          created_at: string | null
          customer_company: string | null
          customer_email: string | null
          customer_name: string | null
          customer_phone: string | null
          departure_date: string | null
          expires_at: string | null
          facilities_required: Json | null
          guest_details_updated_at: string | null
          id: string | null
          linked_program_id: string | null
          location_preference: Json | null
          number_of_guests: number | null
          reference_number: string | null
          program_dietary_notes: string | null
          program_guest_names: string | null
          room_assignment: string | null
          room_count: number | null
          room_occupancy: string | null
          room_types: Json | null
          special_requests: string | null
          status: string | null
          updated_at: string | null
          wants_activities: boolean | null
        }
        Insert: {
          accommodation_type?: string | null
          arrival_date?: string | null
          budget_range?: string | null
          completed_at?: string | null
          completion_status?: string | null
          created_at?: string | null
          customer_company?: string | null
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          departure_date?: string | null
          expires_at?: string | null
          facilities_required?: Json | null
          guest_details_updated_at?: string | null
          id?: string | null
          linked_program_id?: string | null
          location_preference?: Json | null
          number_of_guests?: number | null
          reference_number?: string | null
          program_dietary_notes?: string | null
          program_guest_names?: string | null
          room_assignment?: string | null
          room_count?: number | null
          room_occupancy?: string | null
          room_types?: Json | null
          special_requests?: string | null
          status?: string | null
          updated_at?: string | null
          wants_activities?: boolean | null
        }
        Update: {
          accommodation_type?: string | null
          arrival_date?: string | null
          budget_range?: string | null
          completed_at?: string | null
          completion_status?: string | null
          created_at?: string | null
          customer_company?: string | null
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          departure_date?: string | null
          expires_at?: string | null
          facilities_required?: Json | null
          guest_details_updated_at?: string | null
          id?: string | null
          linked_program_id?: string | null
          location_preference?: Json | null
          number_of_guests?: number | null
          reference_number?: string | null
          program_dietary_notes?: string | null
          program_guest_names?: string | null
          room_assignment?: string | null
          room_count?: number | null
          room_occupancy?: string | null
          room_types?: Json | null
          special_requests?: string | null
          status?: string | null
          updated_at?: string | null
          wants_activities?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "accommodation_requests_linked_program_id_fkey"
            columns: ["linked_program_id"]
            isOneToOne: false
            referencedRelation: "program_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      partners_public: {
        Row: {
          about_text: string | null
          accommodation_description: string | null
          accommodation_types: Json | null
          gallery_images: Json | null
          highlight_features: Json | null
          id: string | null
          image_url: string | null
          is_active: boolean | null
          is_public: boolean | null
          location_description: string | null
          location_lat: number | null
          location_lng: number | null
          map_tenant_slug: string | null
          name: string | null
          partner_type: string | null
          terms_pdf_path: string | null
          uses_default_terms: boolean | null
          website_url: string | null
          legal_name: string | null
        }
        Insert: {
          about_text?: string | null
          accommodation_description?: string | null
          accommodation_types?: Json | null
          gallery_images?: Json | null
          highlight_features?: Json | null
          id?: string | null
          image_url?: string | null
          is_active?: boolean | null
          is_public?: boolean | null
          location_description?: string | null
          location_lat?: number | null
          location_lng?: number | null
          map_tenant_slug?: string | null
          name?: string | null
          partner_type?: string | null
          terms_pdf_path?: string | null
          uses_default_terms?: boolean | null
          website_url?: string | null
          legal_name?: string | null
        }
        Update: {
          about_text?: string | null
          accommodation_description?: string | null
          accommodation_types?: Json | null
          gallery_images?: Json | null
          highlight_features?: Json | null
          id?: string | null
          image_url?: string | null
          is_active?: boolean | null
          is_public?: boolean | null
          location_description?: string | null
          location_lat?: number | null
          location_lng?: number | null
          map_tenant_slug?: string | null
          name?: string | null
          partner_type?: string | null
          terms_pdf_path?: string | null
          uses_default_terms?: boolean | null
          website_url?: string | null
          legal_name?: string | null
        }
        Relationships: []
      }
      program_audit_log: {
        Row: {
          event_id: string | null
          event_kind: string | null
          item_id: string | null
          occurred_at: string | null
          payload: Json | null
          request_id: string | null
          subject: string | null
        }
        Relationships: []
      }
      evenementen_publiek: {
        Row: {
          afbeelding_url: string | null
          afbeeldingen: Json
          begeleider: Json | null
          faq: Json
          id: string
          inbegrepen: Json
          korte_tekst: string | null
          niet_inbegrepen: Json
          organisator_kleur: string | null
          organisator_logo_url: string | null
          organisator_naam: string
          organisator_slug: string
          slug: string
          soort: string
          sort_order: number
          thema: string | null
          titel: string
          updated_at: string
          verhaal: Json
        }
        Relationships: []
      }
      edities_publiek: {
        Row: {
          begin_datum: string
          besluitdatum: string | null
          eind_datum: string
          evenement_id: string
          id: string
          min_deelnemers: number
          naam: string | null
          programma_zichtbaar_vanaf: string | null
          schema: Json
          status: string
          updated_at: string
          verkoop_open: string | null
          verkoop_sluit: string | null
          vraag_boot: boolean
        }
        Relationships: []
      }
      ticketsoorten_publiek: {
        Row: {
          bevat_logies: boolean
          btw_tarief: number
          editie_id: string
          id: string
          max_per_bestelling: number
          maximum: number | null
          min_per_bestelling: number
          naam: string
          nachten: number | null
          omschrijving: string | null
          pool_id: string | null
          prijs: number
          sort_order: number
          verkoop_open: string | null
          verkoop_sluit: string | null
        }
        Relationships: []
      }
      allotments_publiek: {
        Row: {
          aankomst: string
          aantal: number
          bijdrage_pp: number
          btw_tarief: number
          editie_id: string
          id: string
          kamertype: string
          kamertype_afbeeldingen: Json | null
          kamertype_faciliteiten: string[] | null
          kamertype_omschrijving: string | null
          max_bezetting: number
          max_extra_nachten: number
          partner_afbeelding_url: string | null
          partner_id: string
          partner_ligging: string | null
          partner_naam: string
          partner_plaats: string | null
          releasedatum: string | null
          toeslag_eenpersoons: number
          verlenging_prijs_per_nacht: number | null
          vertrek: string
          verzorging: string
        }
        Relationships: []
      }
      capaciteitspools_publiek: {
        Row: {
          buffer: number
          editie_id: string
          id: string
          maximum: number
          naam: string
        }
        Relationships: []
      }
      opties_publiek: {
        Row: {
          btw_tarief: number
          dag: string | null
          editie_id: string
          id: string
          naam: string
          omschrijving: string | null
          per: string
          pool_id: string | null
          prijs: number
          sort_order: number
          tijd: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      allotment_kamerlijst: {
        Args: { p_allotment_id: string }
        Returns: {
          bestelling_id: string; nummer: string; status: string; koper_naam: string; koper_email: string; koper_telefoon: string | null
          personen: number; bezetting: string | null; kamers: number; aankomst: string | null; vertrek: string | null; nachten: number | null
          omschrijving: string; dieet: string | null; opmerkingen: string | null; namen: string | null
        }[]
      }
      editie_verkoopstand: {
        Args: { p_editie_id: string }
        Returns: { soort: string; ref_id: string; verkocht: number; gereserveerd: number }[]
      }
      maak_editie_project: {
        Args: { p_editie_id: string }
        Returns: string
      }
      maak_bestelfactuur: {
        Args: { p_bestelling_id: string }
        Returns: { id: string; invoice_number: string }[]
      }
      apply_proforma_changes: {
        Args: { p_request_id: string; p_changes: Json }
        Returns: Json
      }
      rebuild_allocations_from_proforma: {
        Args: { p_invoice_id: string }
        Returns: undefined
      }
      sync_collective_invoice_header: {
        Args: { p_invoice_id: string }
        Returns: Json
      }
      append_customer_program_history: {
        Args: {
          p_action: string
          p_actor_name: string
          p_customer_token: string
          p_new_value: Json
          p_request_id: string
        }
        Returns: undefined
      }
      credit_commission_invoice: {
        Args: { p_invoice_id: string; p_reason: string | null }
        Returns: { id: string; invoice_number: string }[]
      }
      delete_commission_invoice_draft: {
        Args: { p_invoice_id: string }
        Returns: undefined
      }
      expire_wedding_referrals: {
        Args: never
        Returns: number
      }
      finalize_commission_invoice: {
        Args: { p_invoice_id: string }
        Returns: { id: string; invoice_number: string }[]
      }
      register_bureau_invoice: {
        Args: { p_header: Json; p_lines?: Json }
        Returns: { id: string; invoice_number: string }[]
      }
      next_sales_invoice_number: {
        Args: { p_date: string }
        Returns: string
      }
      get_accommodation_quote_terms: {
        Args: { _quote_id: string }
        Returns: {
          customer_signature_name: string
          customer_terms_accepted_at: string
          customer_terms_ip: string
          id: string
        }[]
      }
      get_invoicing_mode_for_accommodation: {
        Args: { _accommodation_request_id: string; _user_id: string }
        Returns: string
      }
      get_item_changelog: {
        Args: { p_customer_token: string; p_item_id: string }
        Returns: {
          admin_note: string
          field: string
          new_value: Json
          old_value: Json
          published_at: string
        }[]
      }
      get_partner_changes_since_last_seen: {
        Args: { p_partner_id: string }
        Returns: {
          block_name: string
          field: string
          item_id: string
          new_value: Json
          old_value: Json
          published_at: string
          request_id: string
        }[]
      }
      recalculate_program_completion_for_request: { Args: { p_request_id: string }; Returns: undefined }
      get_partner_id: { Args: { _user_id: string }; Returns: string }
      get_partner_linked_program_invoicing_modes: {
        Args: { p_program_ids: string[] }
        Returns: {
          id: string
          invoicing_mode: string
        }[]
      }
      get_public_partner_unavailability: {
        Args: never
        Returns: {
          end_date: string
          partner_id: string
          start_date: string
        }[]
      }
      get_scheduled_job_health: {
        Args: never
        Returns: {
          active: boolean
          failures_last_7d: number
          jobid: number
          jobname: string
          last_http_error: string
          last_http_status: number
          last_run_start: string
          last_run_status: string
          outcome: string
          runs_last_24h: number
          schedule: string
        }[]
      }
      get_shared_program: {
        Args: { _share_code: string }
        Returns: {
          cart_items: Json
          created_at: string
          expires_at: string
          id: string
          number_of_people: number
          selected_date: string
          share_code: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
      is_any_admin_online: { Args: never; Returns: boolean }
      is_partner: { Args: { _user_id: string }; Returns: boolean }
      partner_can_view_accommodation_request: {
        Args: { _request_id: string; _user_id: string }
        Returns: boolean
      }
      partner_can_view_program_request: {
        Args: { _request_id: string; _user_id: string }
        Returns: boolean
      }
      partner_has_published_block: {
        Args: { _partner_id: string }
        Returns: boolean
      }
      partner_self_update_sensitive_unchanged:
        | {
            Args: {
              _accommodation_commission_percentage: number
              _auth_user_id: string
              _bank_iban: string
              _bic: string
              _commission_percentage: number
              _email: string
              _extras_commission_percentage: number
              _iban?: string
              _id: string
              _is_active: boolean
              _kvk_number: string
              _map_api_key: string
              _partner_token: string
            }
            Returns: boolean
          }
        | {
            Args: {
              _accommodation_commission_percentage: number
              _auth_user_id: string
              _bank_account_name?: string
              _bank_iban: string
              _bic: string
              _commission_percentage: number
              _email: string
              _extras_commission_percentage: number
              _iban?: string
              _id: string
              _is_active: boolean
              _kvk_number: string
              _map_api_key: string
              _partner_token: string
            }
            Returns: boolean
          }
        | {
            Args: {
              _accommodation_commission_percentage: number
              _auth_user_id: string
              _bank_account_name?: string
              _bank_iban: string
              _bic: string
              _commission_percentage: number
              _email: string
              _extras_commission_percentage: number
              _iban?: string
              _id: string
              _is_active: boolean
              _is_public?: boolean
              _kvk_number: string
              _map_api_key: string
              _partner_token: string
              _partner_type?: string
            }
            Returns: boolean
          }
      program_request_exists: { Args: { _id: string }; Returns: boolean }
      program_request_is_recent: { Args: { _id: string }; Returns: boolean }
      resolve_cron_dispatches: { Args: never; Returns: number }
      save_commission_invoice_draft: {
        Args: { p_invoice_id: string | null; p_header: Json; p_lines: Json }
        Returns: string
      }
      scan_stale_pending_changes: { Args: never; Returns: number }
      selftest_autofix: { Args: never; Returns: Json }
      slugify: { Args: { value: string }; Returns: string }
      submit_self_service_program_request: {
        Args: { p_items: Json; p_request: Json }
        Returns: Json
      }
      sync_item_invoice_fields: {
        Args: { _item_id: string }
        Returns: undefined
      }
      touch_partner_last_seen: {
        Args: { p_partner_id: string }
        Returns: string
      }
      unaccent: { Args: { "": string }; Returns: string }
    }
    Enums: {
      app_role: "admin" | "partner"
      building_block_category:
        | "activiteiten"
        | "catering"
        | "vervoer"
        | "outdoor"
        | "excursies"
        | "entertainment"
        | "locaties"
        | "services"
        | "overig"
      building_block_price_type:
        | "per_person"
        | "total"
        | "on_request"
        | "per_person_per_day"
        | "tiered_total"
      building_block_type: "bureau" | "partner" | "self_arranged"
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
      app_role: ["admin", "partner"],
      building_block_category: [
        "activiteiten",
        "catering",
        "vervoer",
        "outdoor",
        "excursies",
        "entertainment",
        "locaties",
        "services",
        "overig",
      ],
      building_block_price_type: [
        "per_person",
        "total",
        "on_request",
        "per_person_per_day",
        "tiered_total",
      ],
      building_block_type: ["bureau", "partner", "self_arranged"],
    },
  },
} as const
