"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Clock, Home, Layers, LayoutDashboard, Wallet } from "lucide-react";
import { cn } from "@/lib/format";

const TABS = [
  { href: "/", label: "Accueil", icon: Home },
  { href: "/dashboard", label: "Bord", icon: LayoutDashboard },
  { href: "/plans", label: "Packs", icon: Layers, highlight: true },
  { href: "/wallet", label: "Retrait", icon: Wallet },
  { href: "/history", label: "Suivi", icon: Clock },
];

export function MobileBottomNav({ isAuthenticated }: { isAuthenticated: boolean }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigation mobile"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] backdrop-blur-lg md:hidden pb-safe"
    >
      <div className="mx-auto grid h-16 max-w-md grid-cols-5 items-center px-1">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive =
            tab.href === "/"
              ? pathname === "/"
              : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          const targetHref =
            !isAuthenticated &&
            (tab.href === "/dashboard" ||
              tab.href === "/wallet" ||
              tab.href === "/history")
              ? "/login"
              : tab.href;

          if (tab.highlight) {
            return (
              <Link
                key={tab.href}
                href={targetHref}
                className="flex flex-col items-center justify-center gap-0.5 py-1 active:scale-95 transition-transform"
              >
                <span
                  className={cn(
                    "flex h-9 w-12 items-center justify-center rounded-2xl transition-colors",
                    isActive
                      ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/30"
                      : "bg-slate-900 text-white"
                  )}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span
                  className={cn(
                    "text-[10px] font-semibold leading-none",
                    isActive ? "text-emerald-700" : "text-slate-700"
                  )}
                >
                  {tab.label}
                </span>
              </Link>
            );
          }

          return (
            <Link
              key={tab.href}
              href={targetHref}
              className={cn(
                "relative flex h-full flex-col items-center justify-center gap-1 transition-colors active:scale-95",
                isActive ? "text-emerald-700" : "text-slate-500"
              )}
            >
              {isActive && (
                <span className="absolute top-0 h-0.5 w-7 rounded-full bg-emerald-600" />
              )}
              <Icon className={cn("h-5 w-5", isActive && "stroke-[2.3]")} />
              <span
                className={cn(
                  "text-[10px] leading-none",
                  isActive ? "font-bold" : "font-medium"
                )}
              >
                {tab.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
