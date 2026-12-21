"use server";

import { randomBytes, randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { Database } from "@/types/database.types";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { calculateRentalDays } from "@/lib/utils/format";
import { computeWithDriverAdvance } from "@/lib/utils/advance";
import { sendBookingSmsNotifications } from "@/lib/sms/send";
import {
  ALLOWED_LICENSE_MIME_TYPES,
  MAX_LICENSE_FILE_BYTES,
  getExtensionForLicenseMime,
  guestBookingSchema,
  normalizePhone,
  rangesOverlapHalfOpen,
} from "@/lib/validation/booking";

export interface GuestBookingActionState {
  error?: string;
  fieldErrors?: Record<string, string>;
}

function generateBookingRef(): string {
  const year = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
  }).format(new Date());
  const code = randomBytes(3).toString("hex").toUpperCase();
  return `OGP-${year}-${code}`;
}

function mapFieldErrors(issues: z.ZodIssue[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    if (!map[key]) {
      map[key] = issue.message;
    }
  }
  return map;
}

export async function submitGuestBookingRequest(
  _prevState: GuestBookingActionState,
  formData: FormData
): Promise<GuestBookingActionState> {
  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return {
      error:
        "Online booking is not configured yet. Please complete Supabase setup (see supabase/SETUP.md).",
    };
  }

  // Validate form fields with Zod
  const parsed = guestBookingSchema.safeParse({
    carId: formData.get("carId"),
    pickupDate: formData.get("pickupDate"),
    returnDate: formData.get("returnDate"),
    rentalType: formData.get("rentalType") ?? "",
    estimatedKm: formData.get("estimatedKm") ?? "",
    advanceUtrNumber: formData.get("advanceUtrNumber") ?? "",
    fullName: formData.get("fullName"),
    phone: formData.get("phone"),
    email: formData.get("email") ?? "",
    licenseNumber: formData.get("licenseNumber") ?? "",
    pickupLocation: formData.get("pickupLocation") ?? "",
    customerNotes: formData.get("customerNotes") ?? "",
    website: formData.get("website") ?? "",
  });

  if (!parsed.success) {
    // Reject honeypot spam silently without revealing internals
    if (parsed.error.issues.some((i) => i.path[0] === "website")) {
      return { error: "Could not submit booking request." };
    }
    return {
      error: "Please check the highlighted fields and try again.",
      fieldErrors: mapFieldErrors(parsed.error.issues),
    };
  }

  const input = parsed.data;

  // Validate optional driving license upload BEFORE touching the database
  const licenseEntry = formData.get("licenseFile");
  let licenseFile: File | null = null;
  let licenseExt: string | null = null;

  if (licenseEntry instanceof File && licenseEntry.size > 0) {
    if (
      !ALLOWED_LICENSE_MIME_TYPES.includes(
        licenseEntry.type as (typeof ALLOWED_LICENSE_MIME_TYPES)[number]
      )
    ) {
      return {
        error: "Driving license must be a JPEG, PNG, WebP image, or PDF file.",
        fieldErrors: {
          licenseFile: "Allowed formats: JPG, PNG, WebP, or PDF.",
        },
      };
    }

    if (licenseEntry.size > MAX_LICENSE_FILE_BYTES) {
      return {
        error: "Driving license file must be 5 MB or smaller.",
        fieldErrors: {
          licenseFile: "File size must be 5 MB or smaller.",
        },
      };
    }

    licenseExt = getExtensionForLicenseMime(licenseEntry.type);
    if (!licenseExt) {
      return { error: "Unsupported driving license file format." };
    }
    licenseFile = licenseEntry;
  }

  const supabase = createServiceRoleClient();

  // 1. Verify car exists, is published, and is currently available
  const { data: car, error: carError } = await supabase
    .from("cars")
    .select("id, name, daily_rate, with_driver_rate_per_km, status, is_published")
    .eq("id", input.carId)
    .maybeSingle();

  if (carError || !car || !car.is_published || car.status !== "available") {
    return {
      error:
        "This vehicle is currently unavailable for online booking requests.",
    };
  }

  // 2. Check for overlapping bookings (honors site_settings.pending_blocks_dates policy)
  const { data: settingsRow } = await supabase
    .from("site_settings")
    .select(
      "pending_blocks_dates, with_driver_advance_type, with_driver_advance_value, with_driver_proof_upload_enabled"
    )
    .eq("id", 1)
    .maybeSingle();

  const blockingStatuses: ("confirmed" | "active" | "pending")[] = settingsRow
    ?.pending_blocks_dates
    ? ["confirmed", "active", "pending"]
    : ["confirmed", "active"];

  const { data: existingBookings, error: overlapCheckError } = await supabase
    .from("bookings")
    .select("pickup_date, return_date, booking_status")
    .eq("car_id", car.id)
    .in("booking_status", blockingStatuses)
    .gt("return_date", input.pickupDate)
    .lt("pickup_date", input.returnDate);

  if (overlapCheckError) {
    return {
      error: "Could not verify availability right now. Please try again.",
    };
  }

  const conflictingBooking = (existingBookings ?? []).find((b) =>
    rangesOverlapHalfOpen(
      input.pickupDate,
      input.returnDate,
      b.pickup_date,
      b.return_date
    )
  );

  if (conflictingBooking) {
    const reason =
      conflictingBooking.booking_status === "pending"
        ? "These dates are temporarily held by a pending reservation request. Please choose different dates."
        : "These dates are already booked for this vehicle. Please choose different dates.";
    return {
      error: reason,
      fieldErrors: {
        pickupDate: "Selected dates are already booked.",
      },
    };
  }

  // 3. Server-side authoritative pricing calculation (ignores any client totals)
  const totalDays = calculateRentalDays(input.pickupDate, input.returnDate);
  if (totalDays <= 0) {
    return { error: "Return date must be after pickup date." };
  }

  const isWithDriver = input.rentalType === "with_driver";

  let pricingModel: "daily_rate" | "per_km" = "daily_rate";
  let dailyRateSnapshot: number | null = Number(car.daily_rate);
  let estimatedKm: number | null = null;
  let perKmRateSnapshot: number | null = null;
  let baseAmount = Number((Number(car.daily_rate) * totalDays).toFixed(2));
  let advanceRequiredAmount = 0;
  let estimatedRemainingBalance = baseAmount;

  if (isWithDriver) {
    if (
      car.with_driver_rate_per_km === null ||
      Number(car.with_driver_rate_per_km) <= 0
    ) {
      return {
        error:
          "With Driver per-KM rate is not configured for this vehicle yet. Please contact our desk.",
      };
    }
    if (!input.estimatedKm || input.estimatedKm <= 0) {
      return {
        error: "Enter your estimated travel distance in kilometres.",
        fieldErrors: {
          estimatedKm: "Estimated KM is required for With Driver bookings.",
        },
      };
    }

    pricingModel = "per_km";
    dailyRateSnapshot = null; // Never fall back to or fake self-drive daily rate
    estimatedKm = Number(input.estimatedKm.toFixed(2));
    perKmRateSnapshot = Number(car.with_driver_rate_per_km);
    baseAmount = Number((estimatedKm * perKmRateSnapshot).toFixed(2));

    const advanceCalc = computeWithDriverAdvance({
      estimatedTotal: baseAmount,
      advanceType:
        settingsRow?.with_driver_advance_type === "fixed"
          ? "fixed"
          : "percentage",
      advanceValue:
        settingsRow?.with_driver_advance_value !== null &&
        settingsRow?.with_driver_advance_value !== undefined
          ? Number(settingsRow.with_driver_advance_value)
          : null,
    });
    advanceRequiredAmount = advanceCalc.advanceRequired;
    estimatedRemainingBalance = advanceCalc.remainingBalance;
  }

  const discountAmount = 0;
  const totalAmount = baseAmount;

  // Validate optional payment proof upload (ONLY for With Driver when enabled in settings)
  const proofEntry = formData.get("advanceProofFile");
  let proofFile: File | null = null;
  let proofExt: string | null = null;
  const proofEnabled = settingsRow?.with_driver_proof_upload_enabled ?? true;

  if (isWithDriver && proofEnabled && proofEntry instanceof File && proofEntry.size > 0) {
    if (
      !ALLOWED_LICENSE_MIME_TYPES.includes(
        proofEntry.type as (typeof ALLOWED_LICENSE_MIME_TYPES)[number]
      )
    ) {
      return {
        error: "Payment proof must be a JPEG, PNG, WebP image, or PDF file.",
        fieldErrors: {
          advanceProofFile: "Allowed formats: JPG, PNG, WebP, or PDF.",
        },
      };
    }
    if (proofEntry.size > MAX_LICENSE_FILE_BYTES) {
      return {
        error: "Payment proof file must be 5 MB or smaller.",
        fieldErrors: {
          advanceProofFile: "File size must be 5 MB or smaller.",
        },
      };
    }
    proofExt = getExtensionForLicenseMime(proofEntry.type);
    if (!proofExt) {
      return { error: "Unsupported payment proof file format." };
    }
    proofFile = proofEntry;
  }

  // 4. Find existing customer by normalized phone or create new guest record.
  //    Never overwrite existing non-empty PII from an unauthenticated form.
  const normalizedPhone = normalizePhone(input.phone);

  const { data: existingCustomer } = await supabase
    .from("customers")
    .select("id, email, license_number, license_doc_path")
    .eq("phone", normalizedPhone)
    .maybeSingle();

  let customerId: string;
  let uploadedLicensePath: string | null = null;

  if (existingCustomer) {
    customerId = existingCustomer.id;
  } else {
    const { data: newCustomer, error: customerError } = await supabase
      .from("customers")
      .insert({
        full_name: input.fullName,
        phone: normalizedPhone,
        email: input.email ?? null,
        license_number: input.licenseNumber ?? null,
      })
      .select("id")
      .single();

    if (customerError || !newCustomer) {
      return {
        error: "Could not save your booking details. Please try again.",
      };
    }
    customerId = newCustomer.id;
  }

  // 5. Upload optional driving license to PRIVATE 'customer-documents' bucket
  if (licenseFile && licenseExt) {
    const shouldAttachDoc =
      !existingCustomer || !existingCustomer.license_doc_path;

    if (shouldAttachDoc) {
      const storagePath = `${customerId}/${randomUUID()}.${licenseExt}`;
      const buffer = Buffer.from(await licenseFile.arrayBuffer());

      const { error: uploadError } = await supabase.storage
        .from("customer-documents")
        .upload(storagePath, buffer, {
          contentType: licenseFile.type,
          upsert: false,
        });

      if (uploadError) {
        return {
          error: "Could not upload driving license file. Please try again.",
        };
      }

      uploadedLicensePath = storagePath;

      await supabase
        .from("customers")
        .update({
          license_doc_path: storagePath,
          ...(existingCustomer &&
          !existingCustomer.license_number &&
          input.licenseNumber
            ? { license_number: input.licenseNumber }
            : {}),
          ...(existingCustomer && !existingCustomer.email && input.email
            ? { email: input.email }
            : {}),
        })
        .eq("id", customerId);
    }
  } else if (existingCustomer) {
    // Fill blank optional fields only
    const patch: Database["public"]["Tables"]["customers"]["Update"] = {};
    if (!existingCustomer.email && input.email) patch.email = input.email;
    if (!existingCustomer.license_number && input.licenseNumber) {
      patch.license_number = input.licenseNumber;
    }
    if (Object.keys(patch).length > 0) {
      await supabase.from("customers").update(patch).eq("id", customerId);
    }
  }

  // 5b. Upload optional payment proof to PRIVATE 'customer-documents' bucket
  let uploadedProofPath: string | null = null;
  if (proofFile && proofExt) {
    const storagePath = `payment-proofs/${customerId}/${randomUUID()}.${proofExt}`;
    const buffer = Buffer.from(await proofFile.arrayBuffer());

    const { error: proofUploadErr } = await supabase.storage
      .from("customer-documents")
      .upload(storagePath, buffer, {
        contentType: proofFile.type,
        upsert: false,
      });

    if (proofUploadErr) {
      return {
        error: "Could not upload payment proof screenshot. Please try again.",
      };
    }
    uploadedProofPath = storagePath;
  }

  // 6. Insert pending booking request (payment_status ALWAYS stays 'unpaid' until admin verifies!)
  const rentalTypeLabel =
    input.rentalType === "with_driver"
      ? "With Driver"
      : "Without Driver (Self Drive)";
  const combinedCustomerNotes = input.customerNotes
    ? `Rental Type: ${rentalTypeLabel} | ${input.customerNotes}`
    : `Rental Type: ${rentalTypeLabel}`;

  const advanceVerificationStatus:
    | "not_submitted"
    | "pending_verification" =
    isWithDriver && (input.advanceUtrNumber || uploadedProofPath)
      ? "pending_verification"
      : "not_submitted";

  const bookingRef = generateBookingRef();
  const { data: insertedBooking, error: bookingError } = await supabase
    .from("bookings")
    .insert({
      booking_ref: bookingRef,
      car_id: car.id,
      customer_id: customerId,
      pickup_date: input.pickupDate,
      return_date: input.returnDate,
      total_days: totalDays,
      daily_rate_snapshot: dailyRateSnapshot,
      base_amount: baseAmount,
      discount_amount: discountAmount,
      total_amount: totalAmount,
      booking_status: "pending",
      payment_status: "unpaid",
      rental_type: input.rentalType,
      pricing_model: pricingModel,
      estimated_km: estimatedKm,
      per_km_rate_snapshot: perKmRateSnapshot,
      advance_required_amount: advanceRequiredAmount,
      estimated_remaining_balance: estimatedRemainingBalance,
      advance_utr_number: isWithDriver ? (input.advanceUtrNumber ?? null) : null,
      advance_proof_path: uploadedProofPath,
      advance_verification_status: advanceVerificationStatus,
      pickup_location: input.pickupLocation ?? null,
      customer_notes: combinedCustomerNotes,
    })
    .select("id")
    .single();

  if (bookingError || !insertedBooking) {
    // Clean up newly uploaded private files if booking insert fails
    const cleanupPaths = [uploadedLicensePath, uploadedProofPath].filter(
      (p): p is string => Boolean(p)
    );
    if (cleanupPaths.length > 0) {
      await supabase.storage.from("customer-documents").remove(cleanupPaths);
    }
    if (bookingError?.code === "23P01") {
      return {
        error:
          "These dates were just booked by another customer. Please choose different dates.",
      };
    }
    return {
      error: "Could not submit your booking request. Please try again.",
    };
  }

  // 7. Trigger SMS notifications (non-fatal — failures logged in notification_logs)
  await sendBookingSmsNotifications("booking_created", {
    bookingId: insertedBooking.id,
    bookingRef,
    customerName: input.fullName,
    customerPhone: normalizedPhone,
    carName: car.name,
    pickupDate: input.pickupDate,
    returnDate: input.returnDate,
    totalAmount,
  });

  revalidatePath("/");
  revalidatePath("/cars");
  revalidatePath("/cars/[slug]", "page");
  revalidatePath("/admin");
  revalidatePath("/admin/calendar");
  revalidatePath("/admin/bookings");

  redirect(`/booking/success/${bookingRef}`);
}
