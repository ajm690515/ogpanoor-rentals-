"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { CarFront, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/cars", label: "All Cars" },
  { href: "/cars?seats=5", label: "5 Seater" },
  { href: "/cars?seats=7", label: "7 Seater" },
  { href: "/contact", label: "Contact" },
];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#030407]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-white transition-opacity hover:opacity-90"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#1558C9] to-[#0D3B8C] text-[#D4FF24] shadow-[0_0_24px_rgba(21,88,201,0.45)] ring-1 ring-white/15">
            <CarFront className="h-5 w-5" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-sm font-extrabold tracking-[0.14em] text-white">
              OGPANOOR
            </span>
            <span className="text-[10px] font-semibold tracking-[0.28em] text-[#D4FF24]">
              RENTALS
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1.5 md:flex">
          {NAV_LINKS.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : link.href === "/cars"
                  ? pathname === "/cars"
                  : pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-[#1558C9] text-white shadow-[0_0_16px_rgba(21,88,201,0.4)]"
                    : "text-neutral-300 hover:bg-white/5 hover:text-white"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/cars"
            className="inline-flex h-10 items-center justify-center rounded-full bg-[#1558C9] px-5 text-sm font-semibold text-white shadow-[0_0_22px_rgba(21,88,201,0.4)] transition hover:bg-[#1C66E0]"
          >
            Book a Car
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-[#0A0D14] text-neutral-200 hover:border-[#1558C9] hover:text-white md:hidden"
          aria-label="Toggle navigation menu"
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-white/10 bg-[#030407] px-4 pb-5 pt-3 md:hidden">
          <nav className="flex flex-col gap-1.5">
            {NAV_LINKS.map((link) => {
              const active = link.href === pathname;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "min-h-[44px] rounded-xl px-4 py-3 text-sm font-medium transition",
                    active
                      ? "bg-[#1558C9] text-white"
                      : "text-neutral-300 hover:bg-white/5 hover:text-white"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
            <Link
              href="/cars"
              onClick={() => setOpen(false)}
              className="mt-2 inline-flex h-12 items-center justify-center rounded-full bg-[#1558C9] px-5 text-sm font-semibold text-white shadow-[0_0_20px_rgba(21,88,201,0.35)]"
            >
              Book a Car
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
