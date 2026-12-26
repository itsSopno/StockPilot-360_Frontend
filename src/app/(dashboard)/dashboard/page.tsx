"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import {
  ErrorBanner,
  PageHeader,
  StatusBadge,
  SurfaceCard,
  TableSkeleton,
  statusToTone,
} from "@/components/ui-primitives";
import { apiRequest, formatDate, formatMoney, formatQty } from "@/lib/api";

interface ValuationResponse {
  data: {
    summary: { totalFifoValuation: string; totalWacValuation: string };
    products: Array<{
      productId: string;
      sku: string;
      name: string;
      totalQty: string;
      fifoValuation: string;
      wacValuation: string;
    }>;
  };
}

interface ProfitabilityResponse {
  data: {
    summary: {
      totalRevenue: string;
      totalFifoCogs: string;
      totalWacCogs: string;
      totalFifoGrossProfit: string;
      totalWacGrossProfit: string;
    };
  };
}

interface ReorderResponse {
  data: {
    lowStockCount: number;
    items: Array<{
      productId: string;
      sku: string;
      name: string;
      availableQty: string;
      needsReorder: boolean;
      suggestedReorderQty: string;
    }>;
  };
}

interface ExpiryResponse {
  data: {
    expired: Array<{ id: string }>;
    nearExpiry: Array<{ id: string }>;
  };
}

interface AgingResponse {
  data: Record<string, { qty: string; value: string }>;
}

interface AuditResponse {
  data: Array<{
    id: string;
    action: string;
    entity: string;
    status: string;
    createdAt: string;
  }>;
}

export default function DashboardPage() {
  const { organization } = useAuth();
  const currency = organization?.currency ?? "BDT";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [valuation, setValuation] = useState<ValuationResponse["data"] | null>(null);
  const [profit, setProfit] = useState<ProfitabilityResponse["data"] | null>(null);
  const [reorder, setReorder] = useState<ReorderResponse["data"] | null>(null);
  const [expiry, setExpiry] = useState<ExpiryResponse["data"] | null>(null);
  const [aging, setAging] = useState<AgingResponse["data"] | null>(null);
  const [audits, setAudits] = useState<AuditResponse["data"]>([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const results = await Promise.allSettled([
        apiRequest<ValuationResponse>("/finance/valuation"),
        apiRequest<ProfitabilityResponse>("/finance/profitability"),
        apiRequest<ReorderResponse>("/intelligence/reorder-suggestions"),
        apiRequest<ExpiryResponse>("/intelligence/expiry"),
        apiRequest<AgingResponse>("/intelligence/aging"),
        apiRequest<AuditResponse>("/audit"),
      ]);

      if (results[0].status === "fulfilled") setValuation(results[0].value.data);
      if (results[1].status === "fulfilled") setProfit(results[1].value.data);
      if (results[2].status === "fulfilled") setReorder(results[2].value.data);
      if (results[3].status === "fulfilled") setExpiry(results[3].value.data);
      if (results[4].status === "fulfilled") setAging(results[4].value.data);
      if (results[5].status === "fulfilled") setAudits(results[5].value.data.slice(0, 6));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const maxAgingVal = aging
    ? Math.max(
        1,
        ...Object.values(aging).map((b) => Number(b.value) || 0),
      )
    : 1;

  return (
    <div>
      <PageHeader
        title="Operations Overview"
        description="Live inventory valuation, alerts, stock aging, and audit activity from the local API."
        actions={
          <Link
            href="/products"
            className="inline-flex h-10 items-center rounded-[8px] bg-teal-700 px-4 text-[13px] font-medium text-white hover:bg-teal-800"
          >
            Manage products
          </Link>
        }
      />

      {error && <ErrorBanner message={error} onRetry={loadData} />}

      {loading ? (
        <div className="space-y-6">
          <TableSkeleton rows={2} cols={4} />
          <TableSkeleton rows={4} cols={4} />
        </div>
      ) : (
        <div className="space-y-6">
          {/* KPI Row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SurfaceCard className="p-5">
              <p className="text-[12px] font-medium text-ink-500">FIFO Inventory Value</p>
              <p className="mt-2 text-[24px] font-semibold tabular-nums text-ink-900">
                {formatMoney(valuation?.summary.totalFifoValuation, currency)}
              </p>
              <p className="mt-1 text-[12px] text-ink-500">
                WAC: {formatMoney(valuation?.summary.totalWacValuation, currency)}
              </p>
            </SurfaceCard>

            <SurfaceCard className="p-5">
              <p className="text-[12px] font-medium text-ink-500">Total Revenue</p>
              <p className="mt-2 text-[24px] font-semibold tabular-nums text-ink-900">
                {formatMoney(profit?.summary.totalRevenue, currency)}
              </p>
              <p className="mt-1 text-[12px] text-emerald-700 dark:text-emerald-300">
                Gross Profit (FIFO):{" "}
                {formatMoney(profit?.summary.totalFifoGrossProfit, currency)}
              </p>
            </SurfaceCard>

            <SurfaceCard className="p-5">
              <p className="text-[12px] font-medium text-ink-500">Low-Stock Alerts</p>
              <p className="mt-2 text-[24px] font-semibold tabular-nums text-ink-900">
                {reorder?.lowStockCount ?? 0}
              </p>
              <Link
                href="/intelligence"
                className="mt-1 inline-block text-[12px] font-medium text-teal-700 hover:underline"
              >
                View reorder suggestions →
              </Link>
            </SurfaceCard>

            <SurfaceCard className="p-5">
              <p className="text-[12px] font-medium text-ink-500">Expiry Alerts</p>
              <p className="mt-2 text-[24px] font-semibold tabular-nums text-ink-900">
                {(expiry?.expired.length ?? 0) + (expiry?.nearExpiry.length ?? 0)}
              </p>
              <p className="mt-1 text-[12px] text-rose-700 dark:text-rose-300">
                {expiry?.expired.length ?? 0} expired · {expiry?.nearExpiry.length ?? 0} near expiry
              </p>
            </SurfaceCard>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Stock Aging */}
            <SurfaceCard className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-[15px] font-semibold text-ink-900">
                  Stock Aging Buckets
                </h2>
                <Link
                  href="/intelligence"
                  className="text-[12px] font-medium text-teal-700 hover:underline"
                >
                  Details
                </Link>
              </div>
              {aging ? (
                <div className="space-y-3">
                  {Object.entries(aging).map(([bucket, data]) => {
                    const pct = Math.min(
                      100,
                      Math.round(((Number(data.value) || 0) / maxAgingVal) * 100),
                    );
                    return (
                      <div key={bucket} className="space-y-1">
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="font-mono font-medium text-ink-700">
                            {bucket} days
                          </span>
                          <span className="tabular-nums text-ink-500">
                            {formatQty(data.qty)} units · {formatMoney(data.value, currency)}
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-ink-900/8">
                          <div
                            className={`h-full rounded-full transition-all ${
                              bucket === "180+" ? "bg-rose-600" : "bg-teal-700"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[13px] text-ink-500">
                  Aging data unavailable for your role.
                </p>
              )}
            </SurfaceCard>

            {/* Recent Audit Logs */}
            <SurfaceCard className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-[15px] font-semibold text-ink-900">
                  Recent Audit Activity
                </h2>
                <Link
                  href="/audit"
                  className="text-[12px] font-medium text-teal-700 hover:underline"
                >
                  View all
                </Link>
              </div>
              {audits.length === 0 ? (
                <p className="text-[13px] text-ink-500">No recent audit logs.</p>
              ) : (
                <div className="divide-y divide-ink-900/8">
                  {audits.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between gap-3 py-2.5 text-[13px]"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-mono text-[12px] font-medium text-ink-900">
                          {log.action}
                        </p>
                        <p className="text-[11px] text-ink-500">
                          {log.entity} · {formatDate(log.createdAt)}
                        </p>
                      </div>
                      <StatusBadge tone={statusToTone(log.status)}>
                        {log.status}
                      </StatusBadge>
                    </div>
                  ))}
                </div>
              )}
            </SurfaceCard>
          </div>
        </div>
      )}
    </div>
  );
}
