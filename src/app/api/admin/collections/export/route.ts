import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAllCashPayments } from "@/lib/queries/payments";
import { PAYMENT_TYPE_LABELS } from "@/lib/validation/payment";

function csvCell(value: string | number): string {
  const str = String(value);
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (safe.includes(",") || safe.includes('"') || safe.includes("\n")) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: profile } = await supabase
    .from("admin_profiles")
    .select("is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.is_active) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const from = request.nextUrl.searchParams.get("from") ?? "";
  const to = request.nextUrl.searchParams.get("to") ?? "";
  const all = await getAllCashPayments({ includeVoided: false });

  const rows = all.filter((p) => {
    if (from && p.paidAt < from) return false;
    if (to && p.paidAt > to) return false;
    return true;
  });

  const lines = [
    ["Date", "Receipt", "Booking Ref", "Customer", "Vehicle", "Type", "Amount (INR)", "Notes"]
      .map(csvCell)
      .join(","),
    ...rows.map((p) =>
      [
        p.paidAt,
        p.receiptNumber ?? "",
        p.bookingRef,
        p.customerName,
        p.carName,
        PAYMENT_TYPE_LABELS[p.paymentType],
        (p.paymentType === "refund" ? -p.amount : p.amount).toFixed(2),
        p.notes ?? "",
      ]
        .map(csvCell)
        .join(",")
    ),
  ];

  return new NextResponse(lines.join("\r\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="ogpanoor-cash-collections.csv"',
      "Cache-Control": "no-store",
    },
  });
}
