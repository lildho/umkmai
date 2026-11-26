"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import * as React from "react";

import { useAuth } from "@/components/auth-provider";
import {
  IconCup,
  IconDashboard,
  IconLogout,
  IconPos,
  IconProduct,
  IconReceipt,
  IconReport,
  IconRestock,
  IconSparkle,
  IconStock,
  IconUser,
  IconUsers,
} from "@/components/icons";
import { LoadingState } from "@/components/ui/feedback";
import { ROLE_LABELS, type UserRole } from "@/lib/types";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  roles: UserRole[];
  /** Screens 9 and 10 are built in phase 4; shown disabled until then. */
  comingSoon?: boolean;
};

// Order copied from the Stitch sidebar.
const NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: IconDashboard, roles: ["owner"] },
  { href: "/pos", label: "Kasir / POS", icon: IconPos, roles: ["owner", "cashier"] },
  { href: "/produk", label: "Produk", icon: IconProduct, roles: ["owner", "cashier"] },
  { href: "/stok", label: "Manajemen Stok", icon: IconStock, roles: ["owner", "cashier"] },
  { href: "/transaksi", label: "Riwayat Transaksi", icon: IconReceipt, roles: ["owner", "cashier"] },
  { href: "/laporan", label: "Laporan Penjualan", icon: IconReport, roles: ["owner"] },
  { href: "/ai", label: "AI Assistant", icon: IconSparkle, roles: ["owner"] },
  { href: "/restock", label: "Rekomendasi Restock", icon: IconRestock, roles: ["owner"] },
  { href: "/pengguna", label: "Manajemen Pengguna", icon: IconUsers, roles: ["owner"] },
];

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
}

/**
 * The signed-in layout: fixed sidebar, fixed header, scrolling content.
 *
 * Menu items are filtered by role for convenience only. The server decides
 * what is actually allowed on every endpoint (FR-02), so a cashier who types a
 * URL directly still gets a 403 from the API.
 */
export function AppShell({
  title,
  actions,
  children,
}: {
  title: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { user, loading, signOut } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  React.useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-8">
        <LoadingState label="Memeriksa sesi..." variant="plain" />
      </div>
    );
  }

  const items = NAV.filter((item) => item.roles.includes(user.role));

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed left-0 top-0 z-50 hidden h-full w-sidebar flex-col justify-between border-r border-surface-highest bg-surface-lowest lg:flex">
        <div className="flex flex-col">
          <div className="flex h-16 items-center gap-3 border-b border-surface-highest px-6">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-container text-primary-foreground shadow-sm transition-transform duration-300 ease-smooth hover:rotate-6 hover:scale-105">
              <IconCup className="h-5 w-5" />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="text-[17px] font-bold leading-tight tracking-tight text-foreground">
                Kuliner<span className="text-primary-container">Data</span>
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-secondary">
                Manajemen F&amp;B
              </span>
            </span>
          </div>

          <nav className="flex flex-col gap-1 p-3">
            {items.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Glyph = item.icon;
              if (item.comingSoon) {
                return (
                  <span
                    key={item.href}
                    aria-disabled="true"
                    title="Tersedia pada fase berikutnya"
                    className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2.5 text-body-md font-medium text-secondary/50"
                  >
                    <Glyph className="h-[18px] w-[18px] shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                );
              }
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group/nav pressable relative flex items-center gap-3 overflow-hidden rounded-lg px-3 py-2.5 text-body-md transition-all duration-200 ease-smooth",
                    active
                      ? "bg-primary-fixed/50 font-semibold text-primary-container"
                      : "font-medium text-surface-onVariant hover:translate-x-0.5 hover:bg-surface-low hover:text-foreground",
                  )}
                >
                  {/* A bar that grows in on the active item, so the eye can
                      find the current page without reading the labels. */}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute left-0 top-1/2 w-1 -translate-y-1/2 rounded-r-full bg-primary-container transition-all duration-300 ease-smooth",
                      active ? "h-6 opacity-100" : "h-0 opacity-0",
                    )}
                  />
                  <Glyph
                    className={cn(
                      "h-[18px] w-[18px] shrink-0 transition-transform duration-200 ease-smooth group-hover/nav:scale-110",
                      active ? "text-primary-container" : "text-secondary",
                    )}
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-3 border-t border-surface-highest p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-container text-[13px] font-bold text-primary-foreground shadow-sm">
              {initials(user.name)}
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-body-md font-semibold text-foreground">
                {user.name}
              </span>
              <span className="mt-0.5">
                <span className="inline-flex rounded-full bg-primary-container/10 px-2 py-0.5 text-label-sm font-semibold text-primary-container">
                  {ROLE_LABELS[user.role]}
                </span>
              </span>
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 border-t border-surface-container pt-3">
            <Link
              href="/profil"
              className="pressable inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-body-sm font-medium text-secondary transition-colors hover:bg-surface-low hover:text-foreground"
            >
              <IconUser className="h-3.5 w-3.5" />
              Profil
            </Link>
            <button
              type="button"
              onClick={() => void signOut()}
              className="pressable inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-body-sm font-medium text-destructive transition-colors hover:bg-destructive-container/40"
            >
              <IconLogout className="h-3.5 w-3.5" />
              Keluar
            </button>
          </div>
        </div>
      </aside>

      <div className="lg:pl-sidebar">
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-4 border-b border-surface-highest bg-surface-lowest/90 px-margin backdrop-blur-md lg:px-margin-desktop">
          <div className="flex min-w-0 items-center gap-3">
            <h1 key={title} className="animate-fade-in truncate text-headline-lg text-foreground">
              {title}
            </h1>
            <span className="hidden shrink-0 rounded-full bg-primary-container/15 px-2.5 py-0.5 text-label-sm font-semibold text-primary-container sm:inline-flex">
              {ROLE_LABELS[user.role]}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            {actions}
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <IconUser className="h-[18px] w-[18px]" />
            </span>
          </div>
        </header>

        {/* The sidebar is hidden below lg, so small screens get a tab bar. */}
        <nav className="flex gap-1 overflow-x-auto border-b border-surface-highest bg-surface-lowest px-margin py-2 lg:hidden">
          {items
            .filter((item) => !item.comingSoon)
            .map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "pressable shrink-0 rounded-lg px-3 py-1.5 text-label-md transition-all duration-200 ease-smooth",
                    active
                      ? "bg-primary-fixed/50 font-semibold text-primary-container shadow-sm"
                      : "text-secondary hover:bg-surface-low hover:text-foreground",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
        </nav>

        {/* Keyed by route so the entrance replays on every navigation, which
            makes moving between screens feel like a step rather than a jump. */}
        <main
          key={pathname}
          className="min-h-[calc(100vh-4rem)] animate-slide-up p-margin lg:p-margin-desktop"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
