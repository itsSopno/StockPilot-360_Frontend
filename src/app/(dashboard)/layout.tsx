"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowRightFromSquare,
  Bars,
  Moon,
  Sun,
  Xmark,
} from "@gravity-ui/icons";
import { useAuth } from "@/components/auth-provider";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/products", label: "Products" },
  { href: "/procurement", label: "Purchases" },
  { href: "/sales", label: "Sales" },
  { href: "/transfers", label: "Transfers" },
  { href: "/finance", label: "Finance" },
  { href: "/audit", label: "Audit log" },
  { href: "/settings", label: "Settings" },
];

function formatRole(role: string): string {
  return role
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, organization, loading, theme, toggleTheme, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const handleLogout = async () => {
    await logout();
    router.replace("/login");
  };

  if (loading) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-[#f5f7f6] dark:bg-stone-50 text-[#5c6b67]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#0f6e64] border-t-transparent" />
          <span className="text-[13px]">Loading workspace...</span>
        </div>
      </div>
    );
  }

  if (!user) return null;

  const isNavActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const sidebarContent = (
    <div className="flex h-full flex-col border-r border-[#dde3e1] dark:border-ink-900/12 bg-white dark:bg-paper">
      {/* Brand */}
      <div className="flex items-center justify-between px-6 pt-7 pb-8">
        <Link
          href="/dashboard"
          className="text-[18px] leading-tight font-semibold tracking-[-0.015em] text-[#17211f] dark:text-ink-900 whitespace-nowrap"
        >
          StockPilot 360
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="cursor-pointer rounded-[6px] p-1 text-[#5c6b67] hover:bg-[#f5f7f6] lg:hidden"
          aria-label="Close navigation menu"
        >
          <Xmark className="size-4" />
        </button>
      </div>

      {/* Nav links matching Figma 01 Dashboard */}
      <nav className="flex-1 space-y-1 px-3" aria-label="Primary">
        {NAV_ITEMS.map(({ href, label }) => {
          const active = isNavActive(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex h-9 items-center rounded-[8px] px-3 text-[14px] leading-none transition-colors ${
                active
                  ? "bg-[#f5f7f6] dark:bg-teal-700/15 font-semibold text-[#0f6e64] dark:text-teal-300"
                  : "font-normal text-[#5c6b67] dark:text-ink-500 hover:bg-[#f5f7f6]/70 dark:hover:bg-ink-900/6 hover:text-[#17211f] dark:hover:text-ink-900"
              }`}
            >
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Bottom organization / role footer matching Figma */}
      <div className="px-6 pb-6 pt-4">
        <div className="mb-3 flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[6px] border border-[#dde3e1] dark:border-ink-900/12 text-[#5c6b67] dark:text-ink-500 transition hover:bg-[#f5f7f6] dark:hover:bg-ink-900/8 hover:text-[#17211f] dark:hover:text-ink-900"
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
          >
            {theme === "light" ? (
              <Moon className="size-3.5" />
            ) : (
              <Sun className="size-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#dde3e1] dark:border-ink-900/12 px-2 text-[11px] font-medium text-[#5c6b67] dark:text-ink-500 transition hover:bg-[#f5f7f6] dark:hover:bg-ink-900/8 hover:text-[#17211f] dark:hover:text-ink-900"
          >
            <ArrowRightFromSquare className="size-3" />
            Sign out
          </button>
        </div>
        <p className="truncate text-[12px] leading-[1.4] text-[#5c6b67] dark:text-ink-500">
          {organization?.name ?? "StockPilot Platform"}
        </p>
        <p className="truncate text-[12px] leading-[1.4] text-[#5c6b67] dark:text-ink-500">
          {formatRole(user.role)}
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-svh flex bg-[#f5f7f6] dark:bg-stone-50 text-[#17211f] dark:text-ink-900">
      {/* Desktop Sidebar (232px exact Figma width) */}
      <aside className="hidden w-[232px] shrink-0 lg:block lg:sticky lg:top-0 lg:h-svh">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-[248px] max-w-[82vw] h-full shadow-2xl">
            {sidebarContent}
          </div>
          <div
            className="flex-1 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile-only top header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#dde3e1] dark:border-ink-900/12 bg-white/95 dark:bg-paper/95 px-4 backdrop-blur-sm lg:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="cursor-pointer rounded-[8px] border border-[#dde3e1] dark:border-ink-900/12 p-1.5 text-[#17211f] dark:text-ink-900 hover:bg-[#f5f7f6]"
              aria-label="Open navigation menu"
            >
              <Bars className="size-4" />
            </button>
            <Link
              href="/dashboard"
              className="truncate text-[16px] font-semibold tracking-[-0.015em] text-[#17211f] dark:text-ink-900"
            >
              StockPilot 360
            </Link>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-[#dde3e1] dark:border-ink-900/12 text-[#5c6b67]"
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
          >
            {theme === "light" ? (
              <Moon className="size-4" />
            ) : (
              <Sun className="size-4" />
            )}
          </button>
        </header>

        <main className="mx-auto w-full max-w-[1208px] flex-1 px-5 py-7 sm:px-8 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
