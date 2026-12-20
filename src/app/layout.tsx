import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "OGPANOOR RENTALS — Reliable Car Rentals",
    template: "%s | OGPANOOR RENTALS",
  },
  description:
    "Browse our well-maintained fleet of sedans, hatchbacks, SUVs, and MPVs. Transparent daily rates in INR with simple cash payment confirmation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen flex flex-col bg-surface-muted text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
