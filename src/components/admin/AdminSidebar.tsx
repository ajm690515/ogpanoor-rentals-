"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Activity,
  Banknote,
  BarChart3,
  CalendarCheck,
  CalendarDays,
  CarFront,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Receipt,
  Settings,
  Users,
  Wallet,
  Wrench,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { signOutAdmin } from "@/lib/actions/auth";

const ADMIN_NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, phase: "Live" },
  { href: "/admin/calendar", label: "Calendar", icon: CalendarDays, phase: "Live" },
  { href: "/admin/fleet", label: "Fleet Status", icon: Activity, phase: "Live" },
  { href: "/admin/cars", label: "Cars", icon: CarFront, phase: "Live" },
  { href: "/admin/bookings", label: "Bookings", icon: CalendarCheck, phase: "Live" },
  { href: "/admin/collections", label: "Collections", icon: Wallet, phase: "Live" },
  { href: "/admin/payments", label: "All Payments", icon: Banknote, phase: "Live" },
  { href: "/admin/expenses", label: "Expenses", icon: Receipt, phase: "Live" },
  { href: "/admin/maintenance", label: "Maintenance", icon: Wrench, phase: "Live" },
  { href: "/admin/customers", label: "Customers", icon: Users, phase: "Live" },
  { href: "/admin/reports", label: "Reports", icon: BarChart3, phase: "Live" },
  { href: "/admin/settings", label: "Settings", icon: Settings, phase: "Live" },
];

export interface SidebarAdminInfo {
  fullName: string;
  email: string | undefined;
  role: "owner" | "staff";
}

export function AdminSidebar({
  admin,
  children,
}: {
  admin: SidebarAdminInfo;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-950 text-slate-300">
      <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
        <Link href="/admin" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500 text-slate-950">
            <CarFront className="h-4 w-4" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-xs font-bold tracking-[0.1em] text-white">
              OGPANOOR
            </span>
            <span className="text-[10px] font-medium tracking-[0.18em] text-amber-400">
              ADMIN PORTAL
            </span>
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {ADMIN_NAV.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/admin"
              ? pathname === "/admin"
              : !item.href.includes("#")
                ? pathname.startsWith(item.href)
                : false;
          return (
            <Link
              key={item.label}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-white/10 text-white"
                  : "text-slate-400 hover:bg-white/5 hover:text-slate-100"
              )}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4" />
                {item.label}
              </span>
              {item.phase !== "Live" && (
                <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                  {item.phase}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-800 p-3 space-y-2">
        <div className="rounded-xl bg-slate-900 px-3 py-2.5">
          <p className="truncate text-xs font-semibold text-white">
            {admin.fullName}
          </p>
          <p className="truncate text-[11px] text-slate-400">
            {admin.email ?? "Admin"} ·{" "}
            <span className="uppercase text-amber-400">{admin.role}</span>
          </p>
        </div>

        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-400 hover:bg-white/5 hover:text-white"
        >
          <ExternalLink className="h-4 w-4" />
          View Storefront
        </Link>

        <form action={signOutAdmin}>
          <button
            type="submit"
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-300"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-100">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block print:hidden">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 max-w-[80vw] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col bg-slate-100">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-800 bg-slate-950 px-4 text-white sm:px-6 lg:px-8 print:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-sm font-semibold text-white">
                Admin Management Portal
              </p>
              <p className="text-[11px] text-amber-400/90">
                OGPANOOR RENTALS · Restricted Access
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="hidden items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300 sm:inline-flex">
              Session Active
            </span>
            <form action={signOutAdmin}>
              <button
                type="submit"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 text-xs font-semibold text-slate-200 transition hover:border-rose-500/50 hover:bg-rose-500/15 hover:text-rose-200"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </form>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
