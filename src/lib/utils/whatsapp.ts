import type { BookingStatus } from "@/types/domain";
import { formatDate, formatINR } from "@/lib/utils/format";

/**
 * Builds a free WhatsApp deep link (`wa.me`) — no API keys or paid services.
 */
export function buildWhatsAppBookingUrl(params: {
  phone: string;
  customerName: string;
  bookingRef: string;
  carName: string;
  pickupDate: string;
  returnDate: string;
  totalAmount: number;
  bookingStatus: BookingStatus;
  balanceDue: number;
}): string {
  const digits = params.phone.replace(/\D/g, "");
  const waNumber = digits.length === 10 ? `91${digits}` : digits;

  const lines = [
    `Hello ${params.customerName},`,
    "",
    `Regarding your OGPANOOR RENTALS booking *${params.bookingRef}*:`,
    `Vehicle: ${params.carName}`,
    `Dates: ${formatDate(params.pickupDate)} to ${formatDate(params.returnDate)}`,
    `Total Rental: ${formatINR(params.totalAmount)}`,
  ];

  if (params.bookingStatus === "pending") {
    lines.push(
      "",
      "We received your request and are reviewing availability. Please confirm your preferred pickup time."
    );
  } else if (params.bookingStatus === "confirmed") {
    lines.push(
      "",
      `Your booking is *CONFIRMED*. Remaining cash balance: ${formatINR(params.balanceDue)}. Please bring your original valid driving license at pickup.`
    );
  } else if (params.bookingStatus === "active") {
    lines.push(
      "",
      `Wish you a safe drive! Return date is ${formatDate(params.returnDate)}.`
    );
  } else if (params.bookingStatus === "completed") {
    lines.push("", "Thank you for riding with OGPANOOR RENTALS!");
  } else if (params.bookingStatus === "rejected") {
    lines.push(
      "",
      "Unfortunately the selected vehicle is unavailable for those dates. Let us know if you'd like an alternative car or dates."
    );
  } else {
    lines.push("", "Your booking has been cancelled.");
  }

  return `https://wa.me/${waNumber}?text=${encodeURIComponent(lines.join("\n"))}`;
}
