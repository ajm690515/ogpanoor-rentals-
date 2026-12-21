import { cn } from "@/lib/utils/cn";
import {
  ADVANCE_PAYMENT_STATUS_STYLES,
  BOOKING_STATUS_STYLES,
  CAR_STATUS_STYLES,
  PAYMENT_STATUS_STYLES,
} from "@/lib/utils/status";
import type {
  AdvancePaymentStatus,
  BookingStatus,
  CarStatus,
  PaymentStatus,
} from "@/types/domain";

export function AdvancePaymentStatusBadge({
  status,
}: {
  status: AdvancePaymentStatus;
}) {
  const style = ADVANCE_PAYMENT_STATUS_STYLES[status];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        style.className
      )}
    >
      {style.label}
    </span>
  );
}

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const style = BOOKING_STATUS_STYLES[status];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        style.className
      )}
    >
      {style.label}
    </span>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const style = PAYMENT_STATUS_STYLES[status];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        style.className
      )}
    >
      {style.label}
    </span>
  );
}

export function CarStatusBadge({ status }: { status: CarStatus }) {
  const style = CAR_STATUS_STYLES[status];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        style.className
      )}
    >
      {style.label}
    </span>
  );
}
