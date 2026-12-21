/**
 * Hand-authored Database types matching supabase/migrations/0001_initial_schema.sql.
 * Once your Supabase project is live, you can regenerate this with:
 *   npx supabase gen types typescript --project-id <ref> > src/types/database.types.ts
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      admin_profiles: {
        Row: {
          id: string;
          full_name: string;
          role: "owner" | "staff";
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          role?: "owner" | "staff";
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          full_name?: string;
          role?: "owner" | "staff";
          is_active?: boolean;
        };
        Relationships: [];
      };
      cars: {
        Row: {
          id: string;
          slug: string;
          name: string;
          brand: string;
          model: string;
          year: number;
          plate_number: string;
          category: "Hatchback" | "Sedan" | "SUV" | "MPV";
          transmission: "Manual" | "Automatic";
          fuel_type: "Petrol" | "Diesel" | "Hybrid" | "Electric";
          seats: number;
          daily_rate: number;
          security_deposit: number;
          included_km_per_day: number | null;
          extra_km_charge: number | null;
          with_driver_rate_per_km: number | null;
          current_odometer: number | null;
          next_service_date: string | null;
          next_service_odometer: number | null;
          insurance_expiry: string | null;
          road_tax_expiry: string | null;
          fitness_expiry: string | null;
          pollution_expiry: string | null;
          status: "available" | "maintenance" | "retired";
          description: string;
          features: string[];
          is_published: boolean;
          show_on_homepage: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          brand: string;
          model: string;
          year: number;
          plate_number: string;
          category: "Hatchback" | "Sedan" | "SUV" | "MPV";
          transmission: "Manual" | "Automatic";
          fuel_type: "Petrol" | "Diesel" | "Hybrid" | "Electric";
          seats: number;
          daily_rate: number;
          security_deposit?: number;
          included_km_per_day?: number | null;
          extra_km_charge?: number | null;
          with_driver_rate_per_km?: number | null;
          current_odometer?: number | null;
          next_service_date?: string | null;
          next_service_odometer?: number | null;
          insurance_expiry?: string | null;
          road_tax_expiry?: string | null;
          fitness_expiry?: string | null;
          pollution_expiry?: string | null;
          status?: "available" | "maintenance" | "retired";
          description?: string;
          features?: string[];
          is_published?: boolean;
          show_on_homepage?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["cars"]["Insert"]>;
        Relationships: [];
      };
      car_images: {
        Row: {
          id: string;
          car_id: string;
          storage_path: string;
          alt_text: string;
          is_primary: boolean;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          car_id: string;
          storage_path: string;
          alt_text?: string;
          is_primary?: boolean;
          sort_order?: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["car_images"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "car_images_car_id_fkey";
            columns: ["car_id"];
            isOneToOne: false;
            referencedRelation: "cars";
            referencedColumns: ["id"];
          },
        ];
      };
      customers: {
        Row: {
          id: string;
          full_name: string;
          phone: string;
          email: string | null;
          license_number: string | null;
          license_doc_path: string | null;
          address: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          full_name: string;
          phone: string;
          email?: string | null;
          license_number?: string | null;
          license_doc_path?: string | null;
          address?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["customers"]["Insert"]>;
        Relationships: [];
      };
      bookings: {
        Row: {
          id: string;
          booking_ref: string;
          car_id: string;
          customer_id: string;
          pickup_date: string;
          return_date: string;
          total_days: number;
          daily_rate_snapshot: number | null;
          base_amount: number;
          discount_amount: number;
          total_amount: number;
          booking_status:
            | "pending"
            | "awaiting_payment"
            | "confirmed"
            | "active"
            | "completed"
            | "rejected"
            | "cancelled"
            | "expired";
          payment_status: "unpaid" | "partially_paid" | "paid" | "refunded";
          rental_type: "with_driver" | "without_driver";
          pricing_model: "daily_rate" | "per_km";
          estimated_km: number | null;
          per_km_rate_snapshot: number | null;
          advance_required_amount: number;
          estimated_remaining_balance: number;
          advance_utr_number: string | null;
          advance_proof_path: string | null;
          advance_verification_status:
            | "not_submitted"
            | "pending_verification"
            | "verified"
            | "rejected";
          advance_payment_status:
            | "awaiting_payment"
            | "pending_verification"
            | "advance_paid"
            | "payment_failed"
            | "refunded";
          hold_expires_at: string | null;
          advance_verified_by: string | null;
          advance_verified_at: string | null;
          pickup_location: string | null;
          customer_notes: string | null;
          admin_notes: string | null;
          confirmed_by: string | null;
          confirmed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          booking_ref: string;
          car_id: string;
          customer_id: string;
          pickup_date: string;
          return_date: string;
          total_days: number;
          daily_rate_snapshot?: number | null;
          base_amount: number;
          discount_amount?: number;
          total_amount: number;
          booking_status?:
            | "pending"
            | "awaiting_payment"
            | "confirmed"
            | "active"
            | "completed"
            | "rejected"
            | "cancelled"
            | "expired";
          payment_status?: "unpaid" | "partially_paid" | "paid" | "refunded";
          rental_type?: "with_driver" | "without_driver";
          pricing_model?: "daily_rate" | "per_km";
          estimated_km?: number | null;
          per_km_rate_snapshot?: number | null;
          advance_required_amount?: number;
          estimated_remaining_balance?: number;
          advance_utr_number?: string | null;
          advance_proof_path?: string | null;
          advance_verification_status?:
            | "not_submitted"
            | "pending_verification"
            | "verified"
            | "rejected";
          advance_payment_status?:
            | "awaiting_payment"
            | "pending_verification"
            | "advance_paid"
            | "payment_failed"
            | "refunded";
          hold_expires_at?: string | null;
          advance_verified_by?: string | null;
          advance_verified_at?: string | null;
          pickup_location?: string | null;
          customer_notes?: string | null;
          admin_notes?: string | null;
          confirmed_by?: string | null;
          confirmed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["bookings"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "bookings_car_id_fkey";
            columns: ["car_id"];
            isOneToOne: false;
            referencedRelation: "cars";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookings_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookings_confirmed_by_fkey";
            columns: ["confirmed_by"];
            isOneToOne: false;
            referencedRelation: "admin_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      cash_payments: {
        Row: {
          id: string;
          booking_id: string;
          amount: number;
          payment_type:
            | "advance"
            | "rental_balance"
            | "full_payment"
            | "deposit"
            | "refund";
          receipt_number: string | null;
          paid_at: string;
          notes: string | null;
          is_voided: boolean;
          idempotency_key: string | null;
          recorded_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          amount: number;
          payment_type:
            | "advance"
            | "rental_balance"
            | "full_payment"
            | "deposit"
            | "refund";
          receipt_number?: string | null;
          paid_at?: string;
          notes?: string | null;
          is_voided?: boolean;
          idempotency_key?: string | null;
          recorded_by: string;
          created_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["cash_payments"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "cash_payments_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cash_payments_recorded_by_fkey";
            columns: ["recorded_by"];
            isOneToOne: false;
            referencedRelation: "admin_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      expenses: {
        Row: {
          id: string;
          car_id: string | null;
          category:
            | "fuel"
            | "service"
            | "repair"
            | "insurance"
            | "tires"
            | "cleaning"
            | "tax_permit"
            | "fitness_certificate"
            | "staff"
            | "marketing"
            | "other";
          amount: number;
          expense_date: string;
          description: string;
          vendor: string | null;
          receipt_path: string | null;
          recorded_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          car_id?: string | null;
          category:
            | "fuel"
            | "service"
            | "repair"
            | "insurance"
            | "tires"
            | "cleaning"
            | "tax_permit"
            | "fitness_certificate"
            | "staff"
            | "marketing"
            | "other";
          amount: number;
          expense_date: string;
          description: string;
          vendor?: string | null;
          receipt_path?: string | null;
          recorded_by: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["expenses"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "expenses_car_id_fkey";
            columns: ["car_id"];
            isOneToOne: false;
            referencedRelation: "cars";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "expenses_recorded_by_fkey";
            columns: ["recorded_by"];
            isOneToOne: false;
            referencedRelation: "admin_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      notification_logs: {
        Row: {
          id: string;
          booking_id: string;
          event_type:
            | "booking_created"
            | "booking_confirmed"
            | "booking_cancelled"
            | "booking_completed";
          recipient_role: "admin" | "customer";
          recipient_phone: string;
          channel: "sms" | "whatsapp";
          provider: string;
          provider_message_id: string | null;
          status:
            | "pending"
            | "accepted"
            | "sent"
            | "delivered"
            | "read"
            | "failed"
            | "skipped";
          error_message: string | null;
          idempotency_key: string;
          created_at: string;
          sent_at: string | null;
          delivered_at: string | null;
          read_at: string | null;
        };
        Insert: {
          id?: string;
          booking_id: string;
          event_type:
            | "booking_created"
            | "booking_confirmed"
            | "booking_cancelled"
            | "booking_completed";
          recipient_role: "admin" | "customer";
          recipient_phone: string;
          channel?: "sms" | "whatsapp";
          provider: string;
          provider_message_id?: string | null;
          status:
            | "pending"
            | "accepted"
            | "sent"
            | "delivered"
            | "read"
            | "failed"
            | "skipped";
          error_message?: string | null;
          idempotency_key: string;
          created_at?: string;
          sent_at?: string | null;
          delivered_at?: string | null;
          read_at?: string | null;
        };
        Update: Partial<
          Database["public"]["Tables"]["notification_logs"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "notification_logs_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
        ];
      };
      site_settings: {
        Row: {
          id: number;
          pending_blocks_dates: boolean;
          default_included_km_per_day: number | null;
          default_extra_km_charge: number | null;
          with_driver_advance_type: "fixed" | "percentage";
          with_driver_advance_value: number | null;
          with_driver_upi_qr_path: string | null;
          with_driver_upi_instructions: string;
          with_driver_proof_upload_enabled: boolean;
          advance_enabled: boolean;
          advance_percentage: number;
          advance_applies_to: "both" | "with_driver_only" | "self_drive_only";
          booking_hold_minutes: number;
          payment_gateway_mode: "disabled" | "manual_qr" | "razorpay_dynamic_qr";
          rental_conditions: string;
          business_phone: string;
          business_location: string;
          business_hours: string;
          updated_at: string;
        };
        Insert: {
          id?: number;
          pending_blocks_dates?: boolean;
          default_included_km_per_day?: number | null;
          default_extra_km_charge?: number | null;
          with_driver_advance_type?: "fixed" | "percentage";
          with_driver_advance_value?: number | null;
          with_driver_upi_qr_path?: string | null;
          with_driver_upi_instructions?: string;
          with_driver_proof_upload_enabled?: boolean;
          advance_enabled?: boolean;
          advance_percentage?: number;
          advance_applies_to?: "both" | "with_driver_only" | "self_drive_only";
          booking_hold_minutes?: number;
          payment_gateway_mode?: "disabled" | "manual_qr" | "razorpay_dynamic_qr";
          rental_conditions?: string;
          business_phone?: string;
          business_location?: string;
          business_hours?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["site_settings"]["Insert"]
        >;
        Relationships: [];
      };
      maintenance_records: {
        Row: {
          id: string;
          car_id: string;
          service_date: string;
          odometer: number | null;
          service_type: string;
          cost: number;
          workshop: string | null;
          notes: string | null;
          recorded_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          car_id: string;
          service_date?: string;
          odometer?: number | null;
          service_type: string;
          cost?: number;
          workshop?: string | null;
          notes?: string | null;
          recorded_by: string;
          created_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["maintenance_records"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "maintenance_records_car_id_fkey";
            columns: ["car_id"];
            isOneToOne: false;
            referencedRelation: "cars";
            referencedColumns: ["id"];
          },
        ];
      };
      booking_inspections: {
        Row: {
          id: string;
          booking_id: string;
          stage: "pickup" | "return";
          odometer: number | null;
          fuel_level: "empty" | "quarter" | "half" | "three_quarter" | "full" | null;
          existing_damage_notes: string | null;
          photo_paths: string[];
          extra_km: number;
          extra_km_charge: number;
          additional_charges: number;
          final_charges_approved: boolean;
          approved_by: string | null;
          approved_at: string | null;
          inspected_at: string;
          recorded_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          stage: "pickup" | "return";
          odometer?: number | null;
          fuel_level?: "empty" | "quarter" | "half" | "three_quarter" | "full" | null;
          existing_damage_notes?: string | null;
          photo_paths?: string[];
          extra_km?: number;
          extra_km_charge?: number;
          additional_charges?: number;
          final_charges_approved?: boolean;
          approved_by?: string | null;
          approved_at?: string | null;
          inspected_at?: string;
          recorded_by: string;
          created_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["booking_inspections"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "booking_inspections_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
        ];
      };
      admin_audit_logs: {
        Row: {
          id: string;
          admin_id: string | null;
          action: string;
          entity_type: string;
          entity_id: string;
          details: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          admin_id?: string | null;
          action: string;
          entity_type: string;
          entity_id: string;
          details?: Json;
          created_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["admin_audit_logs"]["Insert"]
        >;
        Relationships: [];
      };
      booking_payment_attempts: {
        Row: {
          id: string;
          booking_id: string;
          payment_reference: string;
          gateway: "razorpay" | "manual_upi";
          gateway_order_id: string | null;
          gateway_qr_id: string | null;
          gateway_payment_id: string | null;
          amount: number;
          currency: string;
          status:
            | "created"
            | "awaiting_payment"
            | "pending_verification"
            | "advance_paid"
            | "payment_failed"
            | "refunded"
            | "expired";
          qr_image_url: string | null;
          expires_at: string | null;
          failure_reason: string | null;
          verified_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          payment_reference: string;
          gateway: "razorpay" | "manual_upi";
          gateway_order_id?: string | null;
          gateway_qr_id?: string | null;
          gateway_payment_id?: string | null;
          amount: number;
          currency?: string;
          status?:
            | "created"
            | "awaiting_payment"
            | "pending_verification"
            | "advance_paid"
            | "payment_failed"
            | "refunded"
            | "expired";
          qr_image_url?: string | null;
          expires_at?: string | null;
          failure_reason?: string | null;
          verified_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["booking_payment_attempts"]["Insert"]
        >;
        Relationships: [
          {
            foreignKeyName: "booking_payment_attempts_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
        ];
      };
      payment_webhook_events: {
        Row: {
          event_id: string;
          gateway: "razorpay";
          event_type: string;
          received_at: string;
          processed_at: string | null;
          status: "received" | "processed" | "ignored" | "failed";
          error_message: string | null;
        };
        Insert: {
          event_id: string;
          gateway: "razorpay";
          event_type: string;
          received_at?: string;
          processed_at?: string | null;
          status?: "received" | "processed" | "ignored" | "failed";
          error_message?: string | null;
        };
        Update: Partial<
          Database["public"]["Tables"]["payment_webhook_events"]["Insert"]
        >;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      get_car_booked_ranges: {
        Args: { p_car_id: string };
        Returns: { pickup_date: string; return_date: string }[];
      };
      get_available_car_ids: {
        Args: { p_pickup: string; p_return: string };
        Returns: string[];
      };
      get_car_availability_calendar: {
        Args: { p_car_id: string };
        Returns: {
          pickup_date: string;
          return_date: string;
          range_status: "confirmed" | "pending";
        }[];
      };
      expire_stale_booking_holds: {
        Args: Record<string, never>;
        Returns: number;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
