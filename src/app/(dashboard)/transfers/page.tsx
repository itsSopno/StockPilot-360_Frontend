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
  statusToTone,
} from "@/components/ui-primitives";
import { ApiClientError, apiRequest, formatDate } from "@/lib/api";

interface Transfer {
  id: string;
  transferNumber: string;
  fromWarehouseId: string;
  toWarehouseId: string;
  status: string;
  notes: string | null;
  createdAt: string;
}

interface Warehouse {
  id: string;
  name: string;
  code: string;
}

interface Product {
  id: string;
  name: string;
  sku: string;
}

export default function TransfersPage() {
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    fromWarehouseId: "",
    toWarehouseId: "",
    productId: "",
    quantity: "10",
    notes: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [trRes, whRes, prodRes] = await Promise.all([
        apiRequest<{ data: Transfer[] }>("/transfers"),
        apiRequest<{ data: Warehouse[] }>("/warehouses"),
        apiRequest<{ data: Product[] }>("/products?limit=100"),
      ]);
      setTransfers(trRes.data);
      setWarehouses(whRes.data);
      setProducts(prodRes.data);
      if (whRes.data.length >= 2) {
        setForm((f) => ({
          ...f,
          fromWarehouseId: f.fromWarehouseId || whRes.data[0].id,
          toWarehouseId: f.toWarehouseId || whRes.data[1].id,
        }));
      }
      if (prodRes.data[0]) {
        setForm((f) => ({ ...f, productId: f.productId || prodRes.data[0].id }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load transfers.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const whName = (id: string) =>
    warehouses.find((w) => w.id === id)?.name ?? id.slice(0, 8);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await apiRequest("/transfers", {
        method: "POST",
        body: JSON.stringify({
          fromWarehouseId: form.fromWarehouseId,
          toWarehouseId: form.toWarehouseId,
          notes: form.notes || undefined,
          items: [{ productId: form.productId, quantity: Number(form.quantity) }],
        }),
      });
      setOpen(false);
      setForm((f) => ({ ...f, notes: "", quantity: "10" }));
      setSuccess("Transfer request created.");
      await loadData();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to create transfer.");
    } finally {
      setSaving(false);
    }
  };

  const runAction = async (id: string, action: "approve" | "dispatch") => {
    setError(null);
    setSuccess(null);
    try {
      await apiRequest(`/transfers/${id}/${action}`, { method: "POST" });
      setSuccess(`Transfer ${action}d successfully.`);
      await loadData();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : `Failed to ${action}.`);
    }
  };

  return (
    <div>
      <PageHeader
        title="Inter-Warehouse Transfers"
        description="Request → Approve → Dispatch → Receive stock between warehouses."
        actions={
          <button
            type="button"
            onClick={() => setOpen(true)}
            className={primaryBtnClass}
            disabled={warehouses.length < 2}
          >
            + Request Transfer
          </button>
        }
      />

      {error && <ErrorBanner message={error} onRetry={loadData} />}
      {success && <SuccessBanner message={success} />}

      {loading ? (
        <TableSkeleton rows={4} cols={5} />
      ) : transfers.length === 0 ? (
        <EmptyState
          title="No transfers yet"
          description="Create a stock transfer request between any two warehouses."
        />
      ) : (
        <SurfaceCard className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-[13px]">
              <thead className="border-b border-ink-900/10 bg-stone-50 text-[11px] font-semibold tracking-wider text-ink-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Transfer #</th>
                  <th className="px-4 py-3">Route</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Notes</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-900/8">
                {transfers.map((t) => (
                  <tr key={t.id} className="hover:bg-stone-50/60">
                    <td className="px-4 py-3 font-mono text-[12px] font-medium text-ink-900">
                      {t.transferNumber}
                    </td>
                    <td className="px-4 py-3 text-ink-700">
                      {whName(t.fromWarehouseId)} → {whName(t.toWarehouseId)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={statusToTone(t.status)}>
                        {t.status}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3 text-ink-500">{t.notes ?? "—"}</td>
                    <td className="px-4 py-3 text-ink-500">
                      {formatDate(t.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {t.status === "REQUESTED" && (
                        <button
                          type="button"
                          onClick={() => void runAction(t.id, "approve")}
                          className={`${secondaryBtnClass} h-8 px-3 text-[12px]`}
                        >
                          Approve
                        </button>
                      )}
                      {t.status === "APPROVED" && (
                        <button
                          type="button"
                          onClick={() => void runAction(t.id, "dispatch")}
                          className={`${primaryBtnClass} h-8 px-3 text-[12px]`}
                        >
                          Dispatch
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SurfaceCard>
      )}

      <Modal open={open} title="Request Stock Transfer" onClose={() => setOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="From warehouse">
              <select
                required
                className={inputClass}
                value={form.fromWarehouseId}
                onChange={(e) =>
                  setForm({ ...form, fromWarehouseId: e.target.value })
                }
              >
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="To warehouse">
              <select
                required
                className={inputClass}
                value={form.toWarehouseId}
                onChange={(e) =>
                  setForm({ ...form, toWarehouseId: e.target.value })
                }
              >
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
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
            <Field label="Quantity">
              <input
                required
                type="number"
                min="1"
                className={inputClass}
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              />
            </Field>
          </div>
          <Field label="Notes">
            <input
              className={inputClass}
              placeholder="Rebalancing branch inventory"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className={secondaryBtnClass}
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className={primaryBtnClass}>
              {saving ? "Submitting..." : "Submit Request"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
