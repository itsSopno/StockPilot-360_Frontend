"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import {
  ErrorBanner,
  PageHeader,
  StatusBadge,
  SuccessBanner,
  SurfaceCard,
  TableSkeleton,
  secondaryBtnClass,
} from "@/components/ui-primitives";
import { ApiClientError, apiRequest, formatDate, formatMoney, formatQty } from "@/lib/api";

interface ReorderItem {
  productId: string;
  sku: string;
  name: string;
  availableQty: string;
  pendingPoQty: string;
  minStock: string;
  maxStock: string;
  needsReorder: boolean;
  suggestedReorderQty: string;
}

interface BatchItem {
  id: string;
  batchNumber: string;
  expiryDate: string | null;
  quantity: string;
  unitCost: string;
  daysUntilExpiry: number | null;
  value: string;
}

export default function IntelligencePage() {
  const { organization } = useAuth();
  const currency = organization?.currency ?? "BDT";

  const [reorder, setReorder] = useState<ReorderItem[]>([]);
  const [expired, setExpired] = useState<BatchItem[]>([]);
  const [nearExpiry, setNearExpiry] = useState<BatchItem[]>([]);
  const [aging, setAging] = useState<Record<string, { qty: string; value: string }>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dispatchMsg, setDispatchMsg] = useState<{ text: string; ok: boolean } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [reRes, expRes, ageRes] = await Promise.all([
        apiRequest<{ data: { items: ReorderItem[] } }>("/intelligence/reorder-suggestions"),
        apiRequest<{ data: { expired: BatchItem[]; nearExpiry: BatchItem[] } }>("/intelligence/expiry"),
        apiRequest<{ data: Record<string, { qty: string; value: string }> }>("/intelligence/aging"),
      ]);
      setReorder(reRes.data.items);
      setExpired(expRes.data.expired);
      setNearExpiry(expRes.data.nearExpiry);
      setAging(ageRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load intelligence data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const checkDispatch = async (batchId: string, batchNumber: string) => {
    setDispatchMsg(null);
    try {
      await apiRequest(`/inventory/batches/${batchId}/check-dispatch`, {
        method: "POST",
      });
      setDispatchMsg({
        text: `Batch ${batchNumber}: Dispatch ALLOWED.`,
        ok: true,
      });
    } catch (err) {
      setDispatchMsg({
        text:
          err instanceof ApiClientError
            ? `Batch ${batchNumber}: BLOCKED — ${err.message}`
            : "Dispatch check failed.",
        ok: false,
      });
    }
  };

  return (
    <div>
      <PageHeader
        title="Inventory Intelligence"
        description="Low-stock reorder suggestions, expired/near-expiry batch controls, and stock aging buckets."
      />

      {error && <ErrorBanner message={error} onRetry={loadData} />}
      {dispatchMsg &&
        (dispatchMsg.ok ? (
          <SuccessBanner message={dispatchMsg.text} />
        ) : (
          <ErrorBanner message={dispatchMsg.text} />
        ))}

      {loading ? (
        <TableSkeleton rows={6} cols={5} />
      ) : (
        <div className="space-y-6">
          {/* Aging Summary */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {Object.entries(aging).map(([bucket, data]) => (
              <SurfaceCard key={bucket} className="p-4">
                <p className="font-mono text-[11px] font-semibold text-ink-500">
                  {bucket} DAYS
                </p>
                <p className="mt-1 text-[18px] font-semibold tabular-nums text-ink-900">
                  {formatMoney(data.value, currency)}
                </p>
                <p className="text-[12px] text-ink-500">{formatQty(data.qty)} units</p>
              </SurfaceCard>
            ))}
          </div>

          {/* Reorder Suggestions */}
          <SurfaceCard className="overflow-hidden">
            <div className="border-b border-ink-900/10 px-5 py-3.5">
              <h2 className="text-[15px] font-semibold text-ink-900">
                Low-Stock & Reorder Suggestions
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] text-left text-[13px]">
                <thead className="border-b border-ink-900/10 bg-stone-50 text-[11px] font-semibold tracking-wider text-ink-500 uppercase">
                  <tr>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3 text-right">Available</th>
                    <th className="px-4 py-3 text-right">Pending PO</th>
                    <th className="px-4 py-3 text-right">Min / Max</th>
                    <th className="px-4 py-3 text-right">Suggested Reorder</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-900/8">
                  {reorder.map((item) => (
                    <tr key={item.productId} className="hover:bg-stone-50/60">
                      <td className="px-4 py-3">
                        <p className="font-medium text-ink-900">{item.name}</p>
                        <p className="font-mono text-[11px] text-ink-500">{item.sku}</p>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">{formatQty(item.availableQty)}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-ink-500">{formatQty(item.pendingPoQty)}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-ink-500">
                        {formatQty(item.minStock)} / {formatQty(item.maxStock)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-teal-700 dark:text-teal-300">
                        {formatQty(item.suggestedReorderQty)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge tone={item.needsReorder ? "danger" : "success"}>
                          {item.needsReorder ? "REORDER" : "HEALTHY"}
                        </StatusBadge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SurfaceCard>

          {/* Expiry Tracking */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <SurfaceCard className="p-5">
              <h2 className="mb-3 text-[15px] font-semibold text-rose-700 dark:text-rose-300">
                Expired Batches ({expired.length})
              </h2>
              {expired.length === 0 ? (
                <p className="text-[13px] text-ink-500">No expired batches.</p>
              ) : (
                <div className="space-y-3">
                  {expired.map((b) => (
                    <div
                      key={b.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-rose-600/20 bg-rose-600/6 p-3"
                    >
                      <div>
                        <p className="font-mono text-[12px] font-semibold text-ink-900">
                          {b.batchNumber}
                        </p>
                        <p className="text-[12px] text-ink-500">
                          Expired {formatDate(b.expiryDate)} · {formatQty(b.quantity)} units ({formatMoney(b.value, currency)})
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void checkDispatch(b.id, b.batchNumber)}
                        className={`${secondaryBtnClass} h-8 px-3 text-[12px]`}
                      >
                        Test Dispatch
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </SurfaceCard>

            <SurfaceCard className="p-5">
              <h2 className="mb-3 text-[15px] font-semibold text-amber-800 dark:text-amber-300">
                Near-Expiry Batches ({nearExpiry.length})
              </h2>
              {nearExpiry.length === 0 ? (
                <p className="text-[13px] text-ink-500">No near-expiry batches within 30 days.</p>
              ) : (
                <div className="space-y-3">
                  {nearExpiry.map((b) => (
                    <div
                      key={b.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-amber-600/20 bg-amber-600/8 p-3"
                    >
                      <div>
                        <p className="font-mono text-[12px] font-semibold text-ink-900">
                          {b.batchNumber}
                        </p>
                        <p className="text-[12px] text-ink-500">
                          Expires {formatDate(b.expiryDate)} ({b.daysUntilExpiry}d left) · {formatQty(b.quantity)} units
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void checkDispatch(b.id, b.batchNumber)}
                        className={`${secondaryBtnClass} h-8 px-3 text-[12px]`}
                      >
                        Test Dispatch
                      </button>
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
