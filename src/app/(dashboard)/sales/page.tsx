"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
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
import { ApiClientError, apiRequest, formatDate, formatMoney } from "@/lib/api";

interface SalesOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  warehouseId: string;
  status: string;
  totalAmount: string;
  createdAt: string;
}

interface SimpleItem {
  id: string;
  name: string;
  sku?: string;
  sellingPrice?: string;
}

export default function SalesPage() {
  const { organization } = useAuth();
  const currency = organization?.currency ?? "BDT";

  const [orders, setOrders] = useState<SalesOrder[]>([]);
  const [warehouses, setWarehouses] = useState<SimpleItem[]>([]);
  const [products, setProducts] = useState<SimpleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [fulfillOrder, setFulfillOrder] = useState<SalesOrder | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    customerName: "",
    warehouseId: "",
    productId: "",
    orderedQty: "5",
    unitPrice: "160",
    notes: "",
  });
  const [fulfillForm, setFulfillForm] = useState({ productId: "", fulfillQty: "5" });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [soRes, whRes, prodRes] = await Promise.all([
        apiRequest<{ data: SalesOrder[] }>("/sales/orders"),
        apiRequest<{ data: SimpleItem[] }>("/warehouses"),
        apiRequest<{ data: SimpleItem[] }>("/products?limit=100"),
      ]);
      setOrders(soRes.data);
      setWarehouses(whRes.data);
      setProducts(prodRes.data);
      setForm((f) => ({
        ...f,
        warehouseId: f.warehouseId || whRes.data[0]?.id || "",
        productId: f.productId || prodRes.data[0]?.id || "",
      }));
      setFulfillForm((f) => ({
        ...f,
        productId: f.productId || prodRes.data[0]?.id || "",
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load sales orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await apiRequest("/sales/orders", {
        method: "POST",
        body: JSON.stringify({
          warehouseId: form.warehouseId,
          customerName: form.customerName.trim(),
          notes: form.notes || undefined,
          items: [
            {
              productId: form.productId,
              orderedQty: Number(form.orderedQty),
              unitPrice: Number(form.unitPrice),
            },
          ],
        }),
      });
      setCreateOpen(false);
      setForm((f) => ({ ...f, customerName: "", notes: "" }));
      setSuccess("Sales order created with row-locked stock reservation.");
      await loadData();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to create order.");
    } finally {
      setSaving(false);
    }
  };

  const handleFulfill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fulfillOrder) return;
    setSaving(true);
    setError(null);
    try {
      await apiRequest(`/sales/orders/${fulfillOrder.id}/fulfill`, {
        method: "POST",
        body: JSON.stringify({
          items: [
            {
              productId: fulfillForm.productId,
              fulfillQty: Number(fulfillForm.fulfillQty),
            },
          ],
        }),
      });
      setFulfillOrder(null);
      setSuccess("Order fulfilled — FIFO & WAC COGS entries recorded.");
      await loadData();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to fulfill order.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Sales Orders"
        description="Concurrency-safe stock reservation and partial/full fulfillment with automatic FIFO & WAC COGS."
        actions={
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className={primaryBtnClass}
          >
            + New Sales Order
          </button>
        }
      />

      {error && <ErrorBanner message={error} onRetry={loadData} />}
      {success && <SuccessBanner message={success} />}

      {loading ? (
        <TableSkeleton rows={4} cols={5} />
      ) : orders.length === 0 ? (
        <EmptyState
          title="No sales orders"
          description="Create a sales order to reserve available stock safely."
        />
      ) : (
        <SurfaceCard className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-[13px]">
              <thead className="border-b border-ink-900/10 bg-stone-50 text-[11px] font-semibold tracking-wider text-ink-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Order #</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-900/8">
                {orders.map((so) => (
                  <tr key={so.id} className="hover:bg-stone-50/60">
                    <td className="px-4 py-3 font-mono text-[12px] font-medium text-ink-900">
                      {so.orderNumber}
                    </td>
                    <td className="px-4 py-3 text-ink-900">{so.customerName}</td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={statusToTone(so.status)}>
                        {so.status}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3 text-right font-medium tabular-nums text-ink-900">
                      {formatMoney(so.totalAmount, currency)}
                    </td>
                    <td className="px-4 py-3 text-ink-500">{formatDate(so.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      {(so.status === "RESERVED" || so.status === "PARTIALLY_FULFILLED") && (
                        <button
                          type="button"
                          onClick={() => setFulfillOrder(so)}
                          className={`${secondaryBtnClass} h-8 px-3 text-[12px]`}
                        >
                          Fulfill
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

      <Modal open={createOpen} title="Create Sales Order" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-3.5">
          <Field label="Customer name">
            <input required className={inputClass} placeholder="Shwapno Retail" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} />
          </Field>
          <Field label="Warehouse">
            <select required className={inputClass} value={form.warehouseId} onChange={(e) => setForm({ ...form, warehouseId: e.target.value })}>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </Field>
          <Field label="Product">
            <select required className={inputClass} value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })}>
              {products.map((p) => <option key={p.id} value={p.id}>{p.sku} — {p.name}</option>)}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Ordered Qty">
              <input required type="number" min="1" className={inputClass} value={form.orderedQty} onChange={(e) => setForm({ ...form, orderedQty: e.target.value })} />
            </Field>
            <Field label="Unit Price">
              <input required type="number" step="0.01" min="0" className={inputClass} value={form.unitPrice} onChange={(e) => setForm({ ...form, unitPrice: e.target.value })} />
            </Field>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className={secondaryBtnClass}>Cancel</button>
            <button type="submit" disabled={saving} className={primaryBtnClass}>{saving ? "Reserving..." : "Reserve & Create"}</button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(fulfillOrder)}
        title={`Fulfill Order (${fulfillOrder?.orderNumber ?? ""})`}
        onClose={() => setFulfillOrder(null)}
      >
        <form onSubmit={handleFulfill} className="space-y-4">
          <Field label="Product">
            <select required className={inputClass} value={fulfillForm.productId} onChange={(e) => setFulfillForm({ ...fulfillForm, productId: e.target.value })}>
              {products.map((p) => <option key={p.id} value={p.id}>{p.sku} — {p.name}</option>)}
            </select>
          </Field>
          <Field label="Quantity to dispatch">
            <input required type="number" min="1" className={inputClass} value={fulfillForm.fulfillQty} onChange={(e) => setFulfillForm({ ...fulfillForm, fulfillQty: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFulfillOrder(null)} className={secondaryBtnClass}>Cancel</button>
            <button type="submit" disabled={saving} className={primaryBtnClass}>{saving ? "Dispatching..." : "Dispatch & Calculate COGS"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
