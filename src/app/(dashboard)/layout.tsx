"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowRightFromSquare,
  Bars,
  Boxes3,
  ChartColumn,
  Gear,
  House,
  Moon,
  ShieldCheck,
  ShoppingCart,
  Sun,
  Tag,
  Truck,
  Xmark,
} from "@gravity-ui/icons";
import { useAuth } from "@/components/auth-provider";
import { BrandMark } from "@/components/brand-mark";
import { StatusBadge } from "@/components/ui-primitives";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: House },
  { href: "/products", label: "Products", icon: Tag },
  { href: "/inventory", label: "Inventory", icon: Boxes3 },
  { href: "/warehouses", label: "Warehouses", icon: Boxes3 },
  { href: "/transfers", label: "Transfers", icon: Truck },
  { href: "/procurement", label: "Procurement", icon: ShoppingCart },
  { href: "/sales", label: "Sales Orders", icon: ShoppingCart },
  { href: "/finance", label: "Finance (FIFO/WAC)", icon: ChartColumn },
  { href: "/intelligence", label: "Intelligence", icon: ChartColumn },
  { href: "/audit", label: "Team & Audit", icon: ShieldCheck },
  { href: "/settings", label: "Settings & Plan", icon: Gear },
];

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
      <div className="flex min-h-svh items-center justify-center bg-stone-50 text-ink-500">
        <div className="flex flex-col items-center gap-3">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-teal-700 border-t-transparent" />
          <span className="text-[13px]">Loading workspace...</span>
        </div>
      </div>
    );
  }

  if (!user) return null;

  const sidebarContent = (
    <div className="flex h-full flex-col bg-pine-950 text-dark-ink-100">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <BrandMark tone="dark" href="/dashboard" />
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="cursor-pointer rounded-[6px] p-1 text-dark-ink-300 hover:bg-white/10 lg:hidden"
          aria-label="Close navigation menu"
        >
          <Xmark className="size-4" />
        </button>
      </div>

      {organization && (
        <div className="mx-3 mt-3 rounded-[10px] border border-white/10 bg-pine-900/70 px-3 py-2.5">
          <p className="truncate text-[13px] font-medium text-dark-ink-100">
            {organization.name}
          </p>
          <p className="mt-0.5 text-[11px] text-dark-ink-500">
            {organization.businessType} · {organization.currency}
          </p>
        </div>
      )}

      <nav className="mt-4 flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-2.5 rounded-[8px] px-3 py-2 text-[13px] font-medium transition ${
                active
                  ? "bg-teal-700 text-white"
                  : "text-dark-ink-300 hover:bg-white/8 hover:text-dark-ink-100"
              }`}
            >
              <Icon className="size-4 shrink-0" />
              <span className="truncate">{label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="mb-2 rounded-[8px] px-2 py-1.5">
          <p className="truncate text-[13px] font-medium text-dark-ink-100">
            {user.fullName}
          </p>
          <p className="truncate text-[11px] text-dark-ink-500">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[8px] border border-white/15 bg-white/5 px-3 py-2 text-[12px] font-medium text-dark-ink-100 transition hover:bg-white/12"
        >
          <ArrowRightFromSquare className="size-3.5" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-svh flex bg-stone-50 text-ink-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-[250px] shrink-0 lg:block lg:sticky lg:top-0 lg:h-svh">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-[260px] max-w-[82vw] h-full shadow-2xl">
            {sidebarContent}
          </div>
          <div
            className="flex-1 bg-pine-950/60"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-ink-900/10 bg-paper/90 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="cursor-pointer rounded-[8px] border border-ink-900/12 p-2 text-ink-700 hover:bg-stone-100 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Bars className="size-4" />
            </button>
            <div className="hidden sm:flex items-center gap-2 min-w-0">
              <span className="truncate text-[13px] font-medium text-ink-700">
                {organization?.name ?? "Platform Admin"}
              </span>
              <StatusBadge tone="info">{user.role.replaceAll("_", " ")}</StatusBadge>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[8px] border border-ink-900/12 bg-paper text-ink-700 transition hover:bg-stone-100"
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            >
              {theme === "light" ? (
                <Moon className="size-4" />
              ) : (
                <Sun className="size-4" />
              )}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
