export type CarCategory = "Hatchback" | "Sedan" | "SUV" | "MPV";
export type Transmission = "Manual" | "Automatic";
export type FuelType = "Petrol" | "Diesel" | "Hybrid" | "Electric";
export type CarStatus = "available" | "maintenance" | "retired";

/** Booking lifecycle — intentionally separate from PaymentStatus */
export type BookingStatus =
  | "pending"
  | "confirmed"
  | "active"
  | "completed"
  | "rejected"
  | "cancelled";

/** Payment lifecycle — derived from cash_payments ledger starting in Phase 6 */
export type PaymentStatus = "unpaid" | "partially_paid" | "paid" | "refunded";
export type RentalType = "with_driver" | "without_driver";
export type PricingModel = "daily_rate" | "per_km";
export type AdvanceVerificationStatus =
  | "not_submitted"
  | "pending_verification"
  | "verified"
  | "rejected";

export interface CarImageItem {
  id: string;
  carId: string;
  storagePath: string;
  publicUrl: string;
  altText: string;
  isPrimary: boolean;
  sortOrder: number;
}

export interface Car {
  id: string;
  slug: string;
  name: string;
  brand: string;
  model: string;
  year: number;
  plateNumber: string;
  category: CarCategory;
  transmission: Transmission;
  fuelType: FuelType;
  seats: number;
  dailyRate: number;
  securityDeposit: number;
  includedKmPerDay?: number | null;
  extraKmCharge?: number | null;
  withDriverRatePerKm?: number | null;
  status: CarStatus;
  description: string;
  features: string[];
  accentTone: "slate" | "amber" | "emerald" | "indigo" | "zinc" | "stone";
  isPublished: boolean;
  showOnHomepage?: boolean;
  primaryImageUrl?: string | null;
  images?: CarImageItem[];
}

export interface PreviewBookingRow {
  bookingRef: string;
  carName: string;
  customerName: string;
  pickupDate: string;
  returnDate: string;
  totalAmount: number;
  bookingStatus: BookingStatus;
  paymentStatus: PaymentStatus;
}
