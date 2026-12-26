"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { ErrorBanner, TableSkeleton } from "@/components/ui-primitives";
import { apiRequest, formatQty } from "@/lib/api";

interface ValuationResponse {
  data: {
    summary: { totalFifoValuation: string; totalWacValuation: string };
  };
}

interface SalesOrdersResponse {
  data: Array<{
    id: string;
    status: string;
  }>;
}

interface BalanceRow {
  availableQty: string;
  reservedQty: string;
  inTransitQty: string;
  damagedQty: string;
  quarantinedQty: string;
  expiredQty: string;
}

interface BalancesResponse {
  data: BalanceRow[];
}

interface ReorderItem {
  productId: string;
  sku: string;
  name: string;
  availableQty: string;
  pendingPoQty: string;
  maxStock: string;
  needsReorder: boolean;
  suggestedReorderQty: string;
}

interface ReorderResponse {
  data: {
    lowStockCount: number;
    items: ReorderItem[];
  };
}

interface ExpiryResponse {
  data: {
    expired: Array<{ id: string }>;
    nearExpiry: Array<{ id: string }>;
  };
}

const BUCKET_META = [
  { key: "available", label: "Available", color: "#0f6e64" },
  { key: "reserved", label: "Reserved", color: "#6c8fc7" },
  { key: "inTransit", label: "In transit", color: "#9a86b8" },
  { key: "damaged", label: "Damaged", color: "#c98a2e" },
  { key: "quarantined", label: "Quarantined", color: "#8c8c7a" },
  { key: "expired", label: "Expired", color: "#c2493d" },
] as const;

function formatCurrencyWhole(value: string | number | undefined, currency: string): string {
  const num = Math.round(Number(value ?? 0));
  if (Number.isNaN(num)) return currency === "BDT" ? "৳0" : `${currency} 0`;
  if (currency === "BDT") {
    return `৳${num.toLocaleString("en-IN")}`;
  }
  return `${currency} ${num.toLocaleString("en-US")}`;
}

export default function DashboardPage() {
  const { organization } = useAuth();
  const currency = organization?.currency ?? "BDT";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fifoValue, setFifoValue] = useState<string>("0");
  const [ordersToDispatch, setOrdersToDispatch] = useState<number>(0);
  const [lowStockCount, setLowStockCount] = useState<number>(0);
  const [expiringBatches, setExpiringBatches] = useState<number>(0);
  const [balances, setBalances] = useState<BalanceRow[]>([]);
  const [reorderItems, setReorderItems] = useState<ReorderItem[]>([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const results = await Promise.allSettled([
        apiRequest<ValuationResponse>("/finance/valuation"),
        apiRequest<SalesOrdersResponse>("/sales/orders"),
        apiRequest<BalancesResponse>("/inventory/balances"),
        apiRequest<ReorderResponse>("/intelligence/reorder-suggestions"),
        apiRequest<ExpiryResponse>("/intelligence/expiry?days=30"),
      ]);

      const anyFailed = results.every((r) => r.status === "rejected");
      if (anyFailed) {
        const firstErr = results[0] as PromiseRejectedResult;
        setError(
          firstErr.reason instanceof Error
            ? firstErr.reason.message
            : "Failed to load dashboard data.",
        );
      }

      if (results[0].status === "fulfilled") {
        setFifoValue(results[0].value.data.summary.totalFifoValuation);
      }
      if (results[1].status === "fulfilled") {
        const pending = results[1].value.data.filter(
          (o) => o.status === "RESERVED" || o.status === "PARTIALLY_FULFILLED",
        ).length;
        setOrdersToDispatch(pending);
      }
      if (results[2].status === "fulfilled") {
        setBalances(results[2].value.data);
      }
      if (results[3].status === "fulfilled") {
        setLowStockCount(results[3].value.data.lowStockCount);
        setReorderItems(results[3].value.data.items);
      }
      if (results[4].status === "fulfilled") {
        setExpiringBatches(
          results[4].value.data.nearExpiry.length +
            results[4].value.data.expired.length,
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const bucketTotals = useMemo(() => {
    const sums = {
      available: 0,
      reserved: 0,
      inTransit: 0,
      damaged: 0,
      quarantined: 0,
      expired: 0,
    };
    for (const row of balances) {
      sums.available += Number(row.availableQty) || 0;
      sums.reserved += Number(row.reservedQty) || 0;
      sums.inTransit += Number(row.inTransitQty) || 0;
      sums.damaged += Number(row.damagedQty) || 0;
      sums.quarantined += Number(row.quarantinedQty) || 0;
      sums.expired += Number(row.expiredQty) || 0;
    }
    const total = Object.values(sums).reduce((a, b) => a + b, 0);
    return { sums, total };
  }, [balances]);

  const displayedReorderRows = useMemo(() => {
    const flagged = reorderItems.filter((item) => item.needsReorder);
    return flagged.length > 0 ? flagged : reorderItems.slice(0, 5);
  }, [reorderItems]);

  return (
    <div className="space-y-6">
      {/* Header matching Figma 01 Dashboard */}
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-[24px] leading-tight font-semibold tracking-[-0.015em] text-[#17211f] dark:text-ink-900">
          Dashboard
        </h1>
        <Link
          href="/sales"
          className="inline-flex h-10 shrink-0 items-center justify-center rounded-[8px] bg-[#0f6e64] px-6 text-[14px] font-medium text-white transition hover:bg-[#0b564e]"
        >
          New order
        </Link>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadData} />}

      {loading ? (
        <div className="space-y-6">
          <TableSkeleton rows={2} cols={4} />
          <TableSkeleton rows={2} cols={1} />
          <TableSkeleton rows={4} cols={5} />
        </div>
      ) : (
        <>
          {/* 4 KPI Cards */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Link
              href="/finance"
              className="flex h-[104px] flex-col justify-between rounded-[12px] border border-[#dde3e1] dark:border-ink-900/12 bg-white dark:bg-paper p-5 transition hover:border-[#0f6e64]/40"
            >
              <span className="text-[13px] leading-none font-normal text-[#5c6b67] dark:text-ink-500">
                Stock value (FIFO)
              </span>
              <span className="text-[28px] leading-none font-semibold tracking-[-0.02em] tabular-nums text-[#17211f] dark:text-ink-900">
                {formatCurrencyWhole(fifoValue, currency)}
              </span>
            </Link>

            <Link
              href="/sales"
              className="flex h-[104px] flex-col justify-between rounded-[12px] border border-[#dde3e1] dark:border-ink-900/12 bg-white dark:bg-paper p-5 transition hover:border-[#0f6e64]/40"
            >
              <span className="text-[13px] leading-none font-normal text-[#5c6b67] dark:text-ink-500">
                Orders to dispatch
              </span>
              <span className="text-[28px] leading-none font-semibold tracking-[-0.02em] tabular-nums text-[#17211f] dark:text-ink-900">
                {ordersToDispatch}
              </span>
            </Link>

            <Link
              href="/intelligence"
              className="flex h-[104px] flex-col justify-between rounded-[12px] border border-[#dde3e1] dark:border-ink-900/12 bg-white dark:bg-paper p-5 transition hover:border-[#0f6e64]/40"
            >
              <span className="text-[13px] leading-none font-normal text-[#5c6b67] dark:text-ink-500">
                Low-stock products
              </span>
              <span className="text-[28px] leading-none font-semibold tracking-[-0.02em] tabular-nums text-[#17211f] dark:text-ink-900">
                {lowStockCount}
              </span>
            </Link>

            <Link
              href="/intelligence"
              className="flex h-[104px] flex-col justify-between rounded-[12px] border border-[#dde3e1] dark:border-ink-900/12 bg-white dark:bg-paper p-5 transition hover:border-[#0f6e64]/40"
            >
              <span className="text-[13px] leading-none font-normal text-[#5c6b67] dark:text-ink-500">
                Expiring in 30 days
              </span>
              <span className="text-[28px] leading-none font-semibold tracking-[-0.02em] tabular-nums text-[#17211f] dark:text-ink-900">
                {expiringBatches} {expiringBatches === 1 ? "batch" : "batches"}
              </span>
            </Link>
          </section>

          {/* Stock Distribution Segmented Bar Card */}
          <section className="rounded-[12px] border border-[#dde3e1] dark:border-ink-900/12 bg-white dark:bg-paper p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[16px] leading-tight font-semibold text-[#17211f] dark:text-ink-900">
                Where your {formatQty(bucketTotals.total)} units are
              </h2>
              <Link
                href="/inventory"
                className="text-[12px] font-medium text-[#0f6e64] dark:text-teal-300 hover:underline"
              >
                View balances
              </Link>
            </div>

            {/* Segmented Horizontal Bar */}
            <div
              className="mt-5 flex h-10 w-full gap-[2px] overflow-hidden"
              role="img"
              aria-label={`Stock distribution across ${formatQty(bucketTotals.total)} total units`}
            >
              {bucketTotals.total > 0 ? (
                BUCKET_META.map(({ key, label, color }) => {
                  const val = bucketTotals.sums[key];
                  if (val <= 0) return null;
                  const pct = (val / bucketTotals.total) * 100;
                  return (
                    <div
                      key={key}
                      title={`${label}: ${formatQty(val)}`}
                      className="h-full rounded-[3px] transition-all"
                      style={{
                        width: `${pct}%`,
                        minWidth: "6px",
                        backgroundColor: color,
                      }}
                    />
                  );
                })
              ) : (
                <div className="h-full w-full rounded-[3px] bg-[#eef2f0] dark:bg-ink-900/10" />
              )}
            </div>

            {/* Legend */}
            <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-2.5 sm:grid-cols-3 lg:grid-cols-6">
              {BUCKET_META.map(({ key, label, color }) => (
                <div key={key} className="flex items-center gap-2 text-[13px]">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                    style={{ backgroundColor: color }}
                  />
                  <span className="truncate text-[#17211f] dark:text-ink-700">
                    {label}
                  </span>
                  <span className="tabular-nums text-[#17211f] dark:text-ink-900">
                    {formatQty(bucketTotals.sums[key])}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Reorder Suggestions Table */}
          <section>
            <h2 className="mb-3.5 text-[16px] leading-tight font-semibold text-[#17211f] dark:text-ink-900">
              Reorder suggestions
            </h2>

            <div className="overflow-hidden rounded-[12px] border border-[#dde3e1] dark:border-ink-900/12 bg-white dark:bg-paper">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left">
                  <thead className="border-b border-[#dde3e1] dark:border-ink-900/12">
                    <tr className="text-[12px] font-medium text-[#5c6b67] dark:text-ink-500">
                      <th className="w-[24%] px-6 py-3.5 font-medium">Product</th>
                      <th className="w-[19%] px-6 py-3.5 font-medium">Available</th>
                      <th className="w-[19%] px-6 py-3.5 font-medium">Pending PO</th>
                      <th className="w-[19%] px-6 py-3.5 font-medium">Maximum</th>
                      <th className="w-[19%] px-6 py-3.5 font-medium">Suggested</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#dde3e1] dark:divide-ink-900/10 text-[14px] text-[#17211f] dark:text-ink-900">
                    {displayedReorderRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-6 py-8 text-center text-[13px] text-[#5c6b67]"
                        >
                          All products are currently above their reorder threshold.
                        </td>
                      </tr>
                    ) : (
                      displayedReorderRows.map((item) => (
                        <tr
                          key={item.productId}
                          className="transition-colors hover:bg-[#f5f7f6]/60 dark:hover:bg-ink-900/4"
                        >
                          <td className="px-6 py-3.5">{item.name}</td>
                          <td className="px-6 py-3.5 tabular-nums">
                            {formatQty(item.availableQty)}
                          </td>
                          <td className="px-6 py-3.5 tabular-nums">
                            {formatQty(item.pendingPoQty)}
                          </td>
                          <td className="px-6 py-3.5 tabular-nums">
                            {formatQty(item.maxStock)}
                          </td>
                          <td className="px-6 py-3.5 tabular-nums">
                            {formatQty(item.suggestedReorderQty)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <p className="mt-3 text-[12px] text-[#5c6b67] dark:text-ink-500">
              Suggested = maximum − available − pending PO
            </p>
          </section>
        </>
      )}
    </div>
  );
}
