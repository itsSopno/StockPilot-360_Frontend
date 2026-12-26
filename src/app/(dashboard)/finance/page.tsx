"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import {
  ErrorBanner,
  PageHeader,
  SurfaceCard,
  TableSkeleton,
} from "@/components/ui-primitives";
import { apiRequest, formatDate, formatMoney, formatQty } from "@/lib/api";

interface ValuationData {
  summary: { totalFifoValuation: string; totalWacValuation: string };
  products: Array<{
    productId: string;
    sku: string;
    name: string;
    totalQty: string;
    wacUnitCost: string;
    fifoValuation: string;
    wacValuation: string;
    activeLayers: Array<{
      id: string;
      remainingQty: string;
      unitCost: string;
      receivedAt: string;
    }>;
  }>;
}

interface ProfitData {
  summary: {
    totalRevenue: string;
    totalFifoCogs: string;
    totalWacCogs: string;
    totalFifoGrossProfit: string;
    totalWacGrossProfit: string;
  };
  entries: Array<{
    id: string;
    quantity: string;
    revenue: string;
    fifoCogs: string;
    wacCogs: string;
    fifoGrossProfit: string;
    wacGrossProfit: string;
    createdAt: string;
  }>;
}

export default function FinancePage() {
  const { organization } = useAuth();
  const currency = organization?.currency ?? "BDT";

  const [valuation, setValuation] = useState<ValuationData | null>(null);
  const [profit, setProfit] = useState<ProfitData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [valRes, profRes] = await Promise.all([
        apiRequest<{ data: ValuationData }>("/finance/valuation"),
        apiRequest<{ data: ProfitData }>("/finance/profitability"),
      ]);
      setValuation(valRes.data);
      setProfit(profRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load financial reports.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return (
    <div>
      <PageHeader
        title="Financial Valuation (FIFO & WAC)"
        description="Compare First-In First-Out cost layers against Weighted Average Cost and inspect gross profit."
      />

      {error && <ErrorBanner message={error} onRetry={loadData} />}

      {loading ? (
        <TableSkeleton rows={6} cols={5} />
      ) : (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SurfaceCard className="p-5">
              <p className="text-[12px] font-medium text-ink-500">Total FIFO Value</p>
              <p className="mt-2 text-[22px] font-semibold tabular-nums text-ink-900">
                {formatMoney(valuation?.summary.totalFifoValuation, currency)}
              </p>
            </SurfaceCard>
            <SurfaceCard className="p-5">
              <p className="text-[12px] font-medium text-ink-500">Total WAC Value</p>
              <p className="mt-2 text-[22px] font-semibold tabular-nums text-ink-900">
                {formatMoney(valuation?.summary.totalWacValuation, currency)}
              </p>
            </SurfaceCard>
            <SurfaceCard className="p-5">
              <p className="text-[12px] font-medium text-ink-500">Total Revenue</p>
              <p className="mt-2 text-[22px] font-semibold tabular-nums text-ink-900">
                {formatMoney(profit?.summary.totalRevenue, currency)}
              </p>
            </SurfaceCard>
            <SurfaceCard className="p-5">
              <p className="text-[12px] font-medium text-ink-500">Gross Profit (FIFO)</p>
              <p className="mt-2 text-[22px] font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                {formatMoney(profit?.summary.totalFifoGrossProfit, currency)}
              </p>
              <p className="mt-0.5 text-[11px] text-ink-500">
                WAC GP: {formatMoney(profit?.summary.totalWacGrossProfit, currency)}
              </p>
            </SurfaceCard>
          </div>

          {/* Product-wise FIFO vs WAC table */}
          <SurfaceCard className="overflow-hidden">
            <div className="border-b border-ink-900/10 px-5 py-3.5">
              <h2 className="text-[15px] font-semibold text-ink-900">
                Product-Wise Valuation Comparison
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-[13px]">
                <thead className="border-b border-ink-900/10 bg-stone-50 text-[11px] font-semibold tracking-wider text-ink-500 uppercase">
                  <tr>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3 text-right">Qty</th>
                    <th className="px-4 py-3 text-right">WAC / Unit</th>
                    <th className="px-4 py-3 text-right">FIFO Value</th>
                    <th className="px-4 py-3 text-right">WAC Value</th>
                    <th className="px-4 py-3">Active FIFO Layers</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-900/8">
                  {valuation?.products.map((p) => (
                    <tr key={p.productId} className="align-top hover:bg-stone-50/60">
                      <td className="px-4 py-3">
                        <p className="font-medium text-ink-900">{p.name}</p>
                        <p className="font-mono text-[11px] text-ink-500">{p.sku}</p>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-ink-700">
                        {formatQty(p.totalQty)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[12px] tabular-nums text-ink-700">
                        {formatMoney(p.wacUnitCost, currency)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-ink-900">
                        {formatMoney(p.fifoValuation, currency)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-teal-700 dark:text-teal-300">
                        {formatMoney(p.wacValuation, currency)}
                      </td>
                      <td className="px-4 py-3">
                        {p.activeLayers.length === 0 ? (
                          <span className="text-[12px] text-ink-500">—</span>
                        ) : (
                          <div className="space-y-1">
                            {p.activeLayers.map((l) => (
                              <div
                                key={l.id}
                                className="font-mono text-[11px] text-ink-700"
                              >
                                {formatQty(l.remainingQty)} @{" "}
                                {formatMoney(l.unitCost, currency)}{" "}
                                <span className="text-ink-500">
                                  ({formatDate(l.receivedAt)})
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SurfaceCard>

          {/* Profitability Entries */}
          <SurfaceCard className="overflow-hidden">
            <div className="border-b border-ink-900/10 px-5 py-3.5">
              <h2 className="text-[15px] font-semibold text-ink-900">
                COGS & Gross Profit Entries
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-[13px]">
                <thead className="border-b border-ink-900/10 bg-stone-50 text-[11px] font-semibold tracking-wider text-ink-500 uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5 text-right">Qty</th>
                    <th className="px-4 py-2.5 text-right">Revenue</th>
                    <th className="px-4 py-2.5 text-right">FIFO COGS</th>
                    <th className="px-4 py-2.5 text-right">WAC COGS</th>
                    <th className="px-4 py-2.5 text-right">FIFO GP</th>
                    <th className="px-4 py-2.5 text-right">WAC GP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-900/8">
                  {profit?.entries.map((e) => (
                    <tr key={e.id}>
                      <td className="px-4 py-2.5 text-ink-500">{formatDate(e.createdAt)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{formatQty(e.quantity)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-medium">{formatMoney(e.revenue, currency)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{formatMoney(e.fifoCogs, currency)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{formatMoney(e.wacCogs, currency)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-emerald-700 dark:text-emerald-300">{formatMoney(e.fifoGrossProfit, currency)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-teal-700 dark:text-teal-300">{formatMoney(e.wacGrossProfit, currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SurfaceCard>
        </div>
      )}
    </div>
  );
}
