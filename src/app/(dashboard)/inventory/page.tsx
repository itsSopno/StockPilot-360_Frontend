"use client";

import { useCallback, useEffect, useState } from "react";
import {
  EmptyState,
  ErrorBanner,
  Field,
  Modal,
  PageHeader,
  StatusBadge,
  SuccessBanner,
  SurfaceCard,
  TableSkeleton,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
} from "@/components/ui-primitives";
import { ApiClientError, apiRequest, formatDate, formatQty } from "@/lib/api";

interface BalanceRow {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  warehouseId: string;
  warehouseName: string;
  availableQty: string;
  reservedQty: string;
  damagedQty: string;
  quarantinedQty: string;
  inTransitQty: string;
  expiredQty: string;
  updatedAt: string;
}

interface MovementRow {
  id: string;
  type: string;
  quantity: string;
  referenceType: string | null;
  note: string | null;
  createdAt: string;
}

interface SimpleItem {
  id: string;
  name: string;
  sku?: string;
}

export default function InventoryPage() {
  const [balances, setBalances] = useState<BalanceRow[]>([]);
  const [movements, setMovements] = useState<MovementRow[]>([]);
  const [products, setProducts] = useState<SimpleItem[]>([]);
  const [warehouses, setWarehouses] = useState<SimpleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [adjustOpen, setAdjustOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    productId: "",
    warehouseId: "",
    bucket: "available",
    quantityChange: "10",
    note: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [balRes, movRes, prodRes, whRes] = await Promise.all([
        apiRequest<{ data: BalanceRow[] }>("/inventory/balances"),
        apiRequest<{ data: MovementRow[] }>("/inventory/movements"),
        apiRequest<{ data: SimpleItem[] }>("/products?limit=100"),
        apiRequest<{ data: SimpleItem[] }>("/warehouses"),
      ]);
      setBalances(balRes.data);
      setMovements(movRes.data);
      setProducts(prodRes.data);
      setWarehouses(whRes.data);
      if (!form.productId && prodRes.data[0]) {
        setForm((f) => ({ ...f, productId: prodRes.data[0].id }));
      }
      if (!form.warehouseId && whRes.data[0]) {
        setForm((f) => ({ ...f, warehouseId: whRes.data[0].id }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load inventory.");
    } finally {
      setLoading(false);
    }
  }, [form.productId, form.warehouseId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await apiRequest("/inventory/adjust", {
        method: "POST",
        body: JSON.stringify({
          productId: form.productId,
          warehouseId: form.warehouseId,
          bucket: form.bucket,
          quantityChange: Number(form.quantityChange),
          note: form.note.trim(),
        }),
      });
      setAdjustOpen(false);
      setForm((f) => ({ ...f, note: "", quantityChange: "10" }));
      setSuccess("Stock balance adjusted and recorded in movement ledger.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Adjustment failed.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Inventory & Balances"
        description="Track available, reserved, damaged, quarantined, in-transit, and expired stock per warehouse."
        actions={
          <button
            type="button"
            onClick={() => setAdjustOpen(true)}
            className={primaryBtnClass}
          >
            Adjust Stock
          </button>
        }
      />

      {error && <ErrorBanner message={error} onRetry={loadData} />}
      {success && <SuccessBanner message={success} />}

      {loading ? (
        <TableSkeleton rows={6} cols={7} />
      ) : balances.length === 0 ? (
        <EmptyState
          title="No stock balances yet"
          description="Receive a purchase order or post a stock adjustment to populate balances."
        />
      ) : (
        <div className="space-y-6">
          <SurfaceCard className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-[13px]">
                <thead className="border-b border-ink-900/10 bg-stone-50 text-[11px] font-semibold tracking-wider text-ink-500 uppercase">
                  <tr>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Warehouse</th>
                    <th className="px-4 py-3 text-right">Available</th>
                    <th className="px-4 py-3 text-right">Reserved</th>
                    <th className="px-4 py-3 text-right">In Transit</th>
                    <th className="px-4 py-3 text-right">Damaged</th>
                    <th className="px-4 py-3 text-right">Quarantined</th>
                    <th className="px-4 py-3 text-right">Expired</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-900/8">
                  {balances.map((b) => (
                    <tr key={b.id} className="hover:bg-stone-50/60">
                      <td className="px-4 py-3">
                        <p className="font-medium text-ink-900">{b.productName}</p>
                        <p className="font-mono text-[11px] text-ink-500">{b.sku}</p>
                      </td>
                      <td className="px-4 py-3 text-ink-700">{b.warehouseName}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                        {formatQty(b.availableQty)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-ink-700">
                        {formatQty(b.reservedQty)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-ink-700">
                        {formatQty(b.inTransitQty)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-amber-700 dark:text-amber-300">
                        {formatQty(b.damagedQty)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-amber-700 dark:text-amber-300">
                        {formatQty(b.quarantinedQty)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-rose-700 dark:text-rose-300">
                        {formatQty(b.expiredQty)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SurfaceCard>

          {/* Movement Ledger */}
          <SurfaceCard className="overflow-hidden">
            <div className="border-b border-ink-900/10 px-5 py-3.5">
              <h2 className="text-[15px] font-semibold text-ink-900">
                Stock Movement Ledger
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-[13px]">
                <thead className="border-b border-ink-900/10 bg-stone-50 text-[11px] font-semibold tracking-wider text-ink-500 uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Type</th>
                    <th className="px-4 py-2.5 text-right">Qty</th>
                    <th className="px-4 py-2.5">Reference</th>
                    <th className="px-4 py-2.5">Note</th>
                    <th className="px-4 py-2.5">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-900/8">
                  {movements.map((m) => (
                    <tr key={m.id}>
                      <td className="px-4 py-2.5">
                        <StatusBadge tone="info">{m.type}</StatusBadge>
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-ink-900">
                        {formatQty(m.quantity)}
                      </td>
                      <td className="px-4 py-2.5 text-ink-500">
                        {m.referenceType ?? "—"}
                      </td>
                      <td className="px-4 py-2.5 text-ink-700">{m.note ?? "—"}</td>
                      <td className="px-4 py-2.5 text-ink-500">
                        {formatDate(m.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SurfaceCard>
        </div>
      )}

      {/* Adjust Stock Modal */}
      <Modal
        open={adjustOpen}
        title="Manual Stock Adjustment"
        onClose={() => setAdjustOpen(false)}
      >
        <form onSubmit={handleAdjust} className="space-y-4">
          <Field label="Product">
            <select
              required
              className={inputClass}
              value={form.productId}
              onChange={(e) => setForm({ ...form, productId: e.target.value })}
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.sku} — {p.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Warehouse">
            <select
              required
              className={inputClass}
              value={form.warehouseId}
              onChange={(e) => setForm({ ...form, warehouseId: e.target.value })}
            >
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Bucket">
              <select
                className={inputClass}
                value={form.bucket}
                onChange={(e) => setForm({ ...form, bucket: e.target.value })}
              >
                <option value="available">Available</option>
                <option value="damaged">Damaged</option>
                <option value="quarantined">Quarantined</option>
                <option value="expired">Expired</option>
              </select>
            </Field>
            <Field label="Quantity change (+/-)">
              <input
                required
                type="number"
                step="0.01"
                className={inputClass}
                value={form.quantityChange}
                onChange={(e) =>
                  setForm({ ...form, quantityChange: e.target.value })
                }
              />
            </Field>
          </div>
          <Field label="Reason / note (required)">
            <input
              required
              minLength={3}
              className={inputClass}
              placeholder="Cycle count variance correction"
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAdjustOpen(false)}
              className={secondaryBtnClass}
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className={primaryBtnClass}>
              {saving ? "Applying..." : "Apply Adjustment"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
