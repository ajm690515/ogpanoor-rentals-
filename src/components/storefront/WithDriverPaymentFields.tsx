"use client";

import { QrCode, ShieldAlert, Upload } from "lucide-react";
import { formatINR } from "@/lib/utils/format";

export interface WithDriverPaymentConfig {
  ratePerKm: number | null;
  advanceType: "fixed" | "percentage";
  advanceValue: number | null;
  upiQrUrl: string | null;
  upiInstructions: string;
  proofUploadEnabled: boolean;
}

export function WithDriverPaymentSection({
  config,
  estimatedKm,
  estimatedTotal,
  advanceRequired,
  remainingBalance,
  utrError,
  proofError,
}: {
  config: WithDriverPaymentConfig;
  estimatedKm: number;
  estimatedTotal: number;
  advanceRequired: number;
  remainingBalance: number;
  utrError?: string;
  proofError?: string;
}) {
  return (
    <div className="space-y-3.5 rounded-xl border border-[#262932] bg-[#08090C] p-4">
      <div className="flex items-center gap-2">
        <QrCode className="h-4 w-4 text-[#FF5A1F]" />
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-white">
          Step C · Advance Booking Payment
        </p>
      </div>

      {/* Advance Breakdown */}
      <div className="grid grid-cols-2 gap-2.5 text-xs">
        <div className="rounded-lg border border-[#262932] bg-[#15171D] p-3">
          <p className="text-[10px] uppercase tracking-wider text-[#A6A8B0]">
            Advance Required
          </p>
          <p className="tabular-nums mt-0.5 text-base font-extrabold text-[#D4FF24]">
            {estimatedKm > 0 ? formatINR(advanceRequired) : "—"}
          </p>
          {config.advanceValue !== null && config.advanceValue > 0 && (
            <p className="text-[10px] text-[#A6A8B0]">
              {config.advanceType === "percentage"
                ? `${config.advanceValue}% of est. total`
                : "Fixed advance"}
            </p>
          )}
        </div>
        <div className="rounded-lg border border-[#262932] bg-[#15171D] p-3">
          <p className="text-[10px] uppercase tracking-wider text-[#A6A8B0]">
            Est. Remaining
          </p>
          <p className="tabular-nums mt-0.5 text-base font-extrabold text-white">
            {estimatedKm > 0 ? formatINR(remainingBalance) : "—"}
          </p>
          {estimatedKm > 0 && (
            <p className="text-[10px] text-[#A6A8B0]">
              Est. total {formatINR(estimatedTotal)}
            </p>
          )}
        </div>
      </div>

      {/* Real Admin-Uploaded UPI QR Code (NEVER generated/fake!) */}
      {config.upiQrUrl ? (
        <div className="rounded-xl border border-[#262932] bg-[#15171D] p-4 text-center">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#A6A8B0]">
            Official UPI QR Code
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={config.upiQrUrl}
            alt="Official OGPANOOR RENTALS UPI QR Code"
            className="mx-auto max-h-52 w-auto rounded-lg bg-white p-2"
          />
          {config.upiInstructions && (
            <p className="mt-3 text-xs leading-relaxed text-[#A6A8B0]">
              {config.upiInstructions}
            </p>
          )}
        </div>
      ) : (
        <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-950/35 p-3 text-xs text-amber-200">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <p>
            Official UPI QR code has not been uploaded by the admin yet. You can
            still submit your request and our desk will share payment details
            manually.
          </p>
        </div>
      )}

      {/* Customer Payment Reference / UTR */}
      <label className="block">
        <span className="text-[11px] font-medium text-[#A6A8B0]">
          Payment Reference / UTR Number (if paid)
        </span>
        <input
          type="text"
          name="advanceUtrNumber"
          maxLength={64}
          placeholder="e.g. 435612345678"
          className="mt-1 h-11 w-full rounded-lg border border-[#262932] bg-[#15171D] px-3 font-mono text-xs uppercase text-white placeholder-[#A6A8B0]/50 outline-none focus:border-[#FF5A1F]"
        />
        {utrError && <p className="mt-1 text-xs text-rose-400">{utrError}</p>}
      </label>

      {/* Optional Payment Proof Upload (stored privately!) */}
      {config.proofUploadEnabled && (
        <label className="block rounded-lg border border-dashed border-[#262932] bg-[#15171D] p-3">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-white">
            <Upload className="h-3.5 w-3.5 text-[#FF5A1F]" />
            Upload Payment Screenshot (Optional)
          </span>
          <span className="mt-0.5 block text-[10px] text-[#A6A8B0]">
            JPG, PNG, WebP, or PDF (max 5 MB). Stored privately for admin review.
          </span>
          <input
            type="file"
            name="advanceProofFile"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            className="mt-2 block w-full text-[11px] text-[#A6A8B0] file:mr-2.5 file:rounded-md file:border-0 file:bg-[#FF5A1F] file:px-2.5 file:py-1 file:text-[11px] file:font-semibold file:text-white"
          />
          {proofError && (
            <p className="mt-1 text-xs text-rose-400">{proofError}</p>
          )}
        </label>
      )}

      <p className="text-[11px] leading-relaxed text-[#A6A8B0]">
        <strong className="text-white">Manual verification required:</strong>{" "}
        Submitting a UTR or screenshot does not mark payment as paid. Our admin
        verifies the transfer before confirming.
      </p>
    </div>
  );
}
