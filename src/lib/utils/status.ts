import type {
  BookingStatus,
  CarStatus,
  PaymentStatus,
} from "@/types/domain";

export const BOOKING_STATUS_STYLES: Record<
  BookingStatus,
  { label: string; className: string }
> = {
  pending: {
    label: "Pending",
    className: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200",
  },
  confirmed: {
    label: "Confirmed",
    className: "bg-sky-50 text-sky-800 ring-1 ring-inset ring-sky-200",
  },
  active: {
    label: "Active",
    className: "bg-indigo-50 text-indigo-800 ring-1 ring-inset ring-indigo-200",
  },
  completed: {
    label: "Completed",
    className: "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200",
  },
  rejected: {
    label: "Rejected",
    className: "bg-rose-50 text-rose-800 ring-1 ring-inset ring-rose-200",
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-zinc-100 text-zinc-600 ring-1 ring-inset ring-zinc-200",
  },
};

export const PAYMENT_STATUS_STYLES: Record<
  PaymentStatus,
  { label: string; className: string }
> = {
  unpaid: {
    label: "Unpaid",
    className: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200",
  },
  partially_paid: {
    label: "Partial Cash",
    className: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200",
  },
  paid: {
    label: "Paid (Cash)",
    className:
      "bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200",
  },
  refunded: {
    label: "Refunded",
    className: "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200",
  },
};

export const CAR_STATUS_STYLES: Record<
  CarStatus,
  { label: string; className: string }
> = {
  available: {
    label: "Available",
    className:
      "bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200",
  },
  maintenance: {
    label: "Maintenance",
    className: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200",
  },
  retired: {
    label: "Retired",
    className: "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200",
  },
};
