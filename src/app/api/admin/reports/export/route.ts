import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getFinancialReport } from "@/lib/queries/reports";

/** Neutralizes spreadsheet formula injection (CWE-1236) */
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

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("admin_profiles")
    .select("is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.is_active) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const from = request.nextUrl.searchParams.get("from") ?? undefined;
  const to = request.nextUrl.searchParams.get("to") ?? undefined;
  const report = await getFinancialReport(from, to);

  const lines: string[] = [
    ["OGPANOOR RENTALS Financial Report", `${report.fromDate} to ${report.toDate}`]
      .map(csvCell)
      .join(","),
    "",
    ["Metric", "Amount (INR)"].map(csvCell).join(","),
    ["Gross Rental Cash Collected", report.grossRentalCollected.toFixed(2)].map(csvCell).join(","),
    ["Refunds", report.refundsTotal.toFixed(2)].map(csvCell).join(","),
    ["Net Rental Revenue", report.netRentalRevenue.toFixed(2)].map(csvCell).join(","),
    ["Vehicle Expenses", report.vehicleExpenses.toFixed(2)].map(csvCell).join(","),
    ["General Business Expenses", report.generalExpenses.toFixed(2)].map(csvCell).join(","),
    ["Total Expenses", report.totalExpenses.toFixed(2)].map(csvCell).join(","),
    ["Net Operating Result (Cash Revenue - Expenses)", report.netOperatingResult.toFixed(2)].map(csvCell).join(","),
    ["Outstanding Customer Payments (Live)", report.outstandingPayments.toFixed(2)].map(csvCell).join(","),
    ["Security Deposits (Excluded from Revenue)", report.depositsCollected.toFixed(2)].map(csvCell).join(","),
    "",
    ["Cancellation Statistics", "Value"].map(csvCell).join(","),
    ["Total Period Requests", report.cancellationStats.totalRequests].map(csvCell).join(","),
    ["Confirmed / Active / Completed", report.cancellationStats.confirmedOrCompleted].map(csvCell).join(","),
    ["Cancelled", report.cancellationStats.cancelled].map(csvCell).join(","),
    ["Rejected", report.cancellationStats.rejected].map(csvCell).join(","),
    ["Pending", report.cancellationStats.pending].map(csvCell).join(","),
    ["Cancellation Rate (%)", report.cancellationStats.cancellationRatePct].map(csvCell).join(","),
    "",
    [
      "Vehicle",
      "Plate",
      "Confirmed/Active/Completed Bookings",
      "Days Rented",
      "Days Available",
      "Utilization (%)",
      "Net Rental Cash (INR)",
      "Expenses (INR)",
      "Net Operating Result (INR)",
    ]
      .map(csvCell)
      .join(","),
    ...report.byVehicle.map((v) =>
      [
        v.carName,
        v.plateNumber,
        v.bookingsCount,
        v.daysRented,
        v.daysAvailable,
        v.utilizationPct,
        v.rentalCashCollected.toFixed(2),
        v.expensesTotal.toFixed(2),
        v.netOperatingResult.toFixed(2),
      ]
        .map(csvCell)
        .join(",")
    ),
  ];

  const filename = `ogpanoor-report-${report.fromDate}-to-${report.toDate}.csv`;

  return new NextResponse(lines.join("\r\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
