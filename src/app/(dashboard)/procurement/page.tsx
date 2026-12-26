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

interface Supplier {
  id: string;
  name: string;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  totalPayable: string;
  totalPaid: string;
}

interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  warehouseId: string;
  status: string;
  totalAmount: string;
  notes: string | null;
  createdAt: string;
}

interface SimpleItem {
  id: string;
  name: string;
  sku?: string;
}

export default function ProcurementPage() {
  const { organization } = useAuth();
  const currency = organization?.currency ?? "BDT";

  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [pos, setPos] = useState<PurchaseOrder[]>([]);
  const [warehouses, setWarehouses] = useState<SimpleItem[]>([]);
  const [products, setProducts] = useState<SimpleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [supModal, setSupModal] = useState(false);
  const [poModal, setPoModal] = useState(false);
  const [receivePo, setReceivePo] = useState<PurchaseOrder | null>(null);
  const [saving, setSaving] = useState(false);

  const [supForm, setSupForm] = useState({ name: "", contactName: "", email: "", phone: "" });
  const [poForm, setPoForm] = useState({
    supplierId: "",
    warehouseId: "",
    productId: "",
    orderedQty: "50",
    unitCost: "120",
    notes: "",
  });
  const [receiveForm, setReceiveForm] = useState({ productId: "", receiveQty: "10", notes: "" });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [supRes, poRes, whRes, prodRes] = await Promise.all([
        apiRequest<{ data: Supplier[] }>("/procurement/suppliers"),
        apiRequest<{ data: PurchaseOrder[] }>("/procurement/purchase-orders"),
        apiRequest<{ data: SimpleItem[] }>("/warehouses"),
        apiRequest<{ data: SimpleItem[] }>("/products?limit=100"),
      ]);
      setSuppliers(supRes.data);
      setPos(poRes.data);
      setWarehouses(whRes.data);
      setProducts(prodRes.data);

      setPoForm((f) => ({
        ...f,
        supplierId: f.supplierId || supRes.data[0]?.id || "",
        warehouseId: f.warehouseId || whRes.data[0]?.id || "",
        productId: f.productId || prodRes.data[0]?.id || "",
      }));
      setReceiveForm((f) => ({
        ...f,
        productId: f.productId || prodRes.data[0]?.id || "",
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load procurement.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const supName = (id: string) =>
    suppliers.find((s) => s.id === id)?.name ?? id.slice(0, 8);

  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await apiRequest("/procurement/suppliers", {
        method: "POST",
        body: JSON.stringify({
          name: supForm.name.trim(),
          contactName: supForm.contactName || undefined,
          email: supForm.email || undefined,
          phone: supForm.phone || undefined,
        }),
      });
      setSupForm({ name: "", contactName: "", email: "", phone: "" });
      setSupModal(false);
      setSuccess("Supplier added.");
      await loadData();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to add supplier.");
    } finally {
      setSaving(false);
    }
  };

  const handleCreatePo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await apiRequest("/procurement/purchase-orders", {
        method: "POST",
        body: JSON.stringify({
          supplierId: poForm.supplierId,
          warehouseId: poForm.warehouseId,
          notes: poForm.notes || undefined,
          items: [
            {
              productId: poForm.productId,
              orderedQty: Number(poForm.orderedQty),
              unitCost: Number(poForm.unitCost),
            },
          ],
        }),
      });
      setPoModal(false);
      setPoForm((f) => ({ ...f, notes: "" }));
      setSuccess("Purchase order created.");
      await loadData();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to create PO.");
    } finally {
      setSaving(false);
    }
  };

  const handleReceivePo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!receivePo) return;
    setSaving(true);
    setError(null);
    try {
      await apiRequest(`/procurement/purchase-orders/${receivePo.id}/receive`, {
        method: "POST",
        body: JSON.stringify({
          notes: receiveForm.notes || undefined,
          items: [
            {
              productId: receiveForm.productId,
              receiveQty: Number(receiveForm.receiveQty),
            },
          ],
        }),
      });
      setReceivePo(null);
      setReceiveForm((f) => ({ ...f, notes: "" }));
      setSuccess("GRN recorded — stock, FIFO layers, WAC cost, and supplier payable updated.");
      await loadData();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to receive PO.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Procurement & Suppliers"
        description="Manage suppliers, purchase orders, and partial/full Goods Received Notes (GRN)."
        actions={
          <>
            <button type="button" onClick={() => setSupModal(true)} className={secondaryBtnClass}>
              + Supplier
            </button>
            <button type="button" onClick={() => setPoModal(true)} className={primaryBtnClass}>
              + Purchase Order
            </button>
          </>
        }
      />

      {error && <ErrorBanner message={error} onRetry={loadData} />}
      {success && <SuccessBanner message={success} />}

      {loading ? (
        <TableSkeleton rows={5} cols={5} />
      ) : (
        <div className="space-y-6">
          {/* Purchase Orders */}
          <SurfaceCard className="overflow-hidden">
            <div className="border-b border-ink-900/10 px-5 py-3.5">
              <h2 className="text-[15px] font-semibold text-ink-900">Purchase Orders</h2>
            </div>
            {pos.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No purchase orders"
                  description="Create a PO to start receiving stock and updating FIFO/WAC cost layers."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-[13px]">
                  <thead className="border-b border-ink-900/10 bg-stone-50 text-[11px] font-semibold tracking-wider text-ink-500 uppercase">
                    <tr>
                      <th className="px-4 py-3">PO #</th>
                      <th className="px-4 py-3">Supplier</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Total</th>
                      <th className="px-4 py-3">Created</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink-900/8">
                    {pos.map((po) => (
                      <tr key={po.id} className="hover:bg-stone-50/60">
                        <td className="px-4 py-3 font-mono text-[12px] font-medium text-ink-900">
                          {po.poNumber}
                        </td>
                        <td className="px-4 py-3 text-ink-700">{supName(po.supplierId)}</td>
                        <td className="px-4 py-3">
                          <StatusBadge tone={statusToTone(po.status)}>
                            {po.status}
                          </StatusBadge>
                        </td>
                        <td className="px-4 py-3 text-right font-medium tabular-nums text-ink-900">
                          {formatMoney(po.totalAmount, currency)}
                        </td>
                        <td className="px-4 py-3 text-ink-500">{formatDate(po.createdAt)}</td>
                        <td className="px-4 py-3 text-right">
                          {(po.status === "ORDERED" || po.status === "PARTIALLY_RECEIVED") && (
                            <button
                              type="button"
                              onClick={() => setReceivePo(po)}
                              className={`${secondaryBtnClass} h-8 px-3 text-[12px]`}
                            >
                              Receive GRN
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SurfaceCard>

          {/* Suppliers */}
          <SurfaceCard className="overflow-hidden">
            <div className="border-b border-ink-900/10 px-5 py-3.5">
              <h2 className="text-[15px] font-semibold text-ink-900">Suppliers</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-[13px]">
                <thead className="border-b border-ink-900/10 bg-stone-50 text-[11px] font-semibold tracking-wider text-ink-500 uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Name</th>
                    <th className="px-4 py-2.5">Contact</th>
                    <th className="px-4 py-2.5">Email</th>
                    <th className="px-4 py-2.5 text-right">Payable</th>
                    <th className="px-4 py-2.5 text-right">Paid</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-900/8">
                  {suppliers.map((s) => (
                    <tr key={s.id}>
                      <td className="px-4 py-3 font-medium text-ink-900">{s.name}</td>
                      <td className="px-4 py-3 text-ink-700">{s.contactName ?? "—"}</td>
                      <td className="px-4 py-3 text-ink-500">{s.email ?? "—"}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-ink-900">
                        {formatMoney(s.totalPayable, currency)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-emerald-700 dark:text-emerald-300">
                        {formatMoney(s.totalPaid, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SurfaceCard>
        </div>
      )}

      {/* Supplier Modal */}
      <Modal open={supModal} title="Add Supplier" onClose={() => setSupModal(false)}>
        <form onSubmit={handleCreateSupplier} className="space-y-3.5">
          <Field label="Supplier name">
            <input required className={inputClass} value={supForm.name} onChange={(e) => setSupForm({ ...supForm, name: e.target.value })} />
          </Field>
          <Field label="Contact name">
            <input className={inputClass} value={supForm.contactName} onChange={(e) => setSupForm({ ...supForm, contactName: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Email">
              <input type="email" className={inputClass} value={supForm.email} onChange={(e) => setSupForm({ ...supForm, email: e.target.value })} />
            </Field>
            <Field label="Phone">
              <input className={inputClass} value={supForm.phone} onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })} />
            </Field>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSupModal(false)} className={secondaryBtnClass}>Cancel</button>
            <button type="submit" disabled={saving} className={primaryBtnClass}>{saving ? "Saving..." : "Save Supplier"}</button>
          </div>
        </form>
      </Modal>

      {/* PO Modal */}
      <Modal open={poModal} title="Create Purchase Order" onClose={() => setPoModal(false)}>
        <form onSubmit={handleCreatePo} className="space-y-3.5">
          <Field label="Supplier">
            <select required className={inputClass} value={poForm.supplierId} onChange={(e) => setPoForm({ ...poForm, supplierId: e.target.value })}>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Destination Warehouse">
            <select required className={inputClass} value={poForm.warehouseId} onChange={(e) => setPoForm({ ...poForm, warehouseId: e.target.value })}>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </Field>
          <Field label="Product">
            <select required className={inputClass} value={poForm.productId} onChange={(e) => setPoForm({ ...poForm, productId: e.target.value })}>
              {products.map((p) => <option key={p.id} value={p.id}>{p.sku} — {p.name}</option>)}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Ordered Qty">
              <input required type="number" min="1" className={inputClass} value={poForm.orderedQty} onChange={(e) => setPoForm({ ...poForm, orderedQty: e.target.value })} />
            </Field>
            <Field label="Unit Cost">
              <input required type="number" step="0.01" min="0" className={inputClass} value={poForm.unitCost} onChange={(e) => setPoForm({ ...poForm, unitCost: e.target.value })} />
            </Field>
          </div>
          <Field label="Notes">
            <input className={inputClass} value={poForm.notes} onChange={(e) => setPoForm({ ...poForm, notes: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setPoModal(false)} className={secondaryBtnClass}>Cancel</button>
            <button type="submit" disabled={saving} className={primaryBtnClass}>{saving ? "Creating..." : "Create PO"}</button>
          </div>
        </form>
      </Modal>

      {/* Receive GRN Modal */}
      <Modal
        open={Boolean(receivePo)}
        title={`Receive Goods (${receivePo?.poNumber ?? ""})`}
        onClose={() => setReceivePo(null)}
      >
        <form onSubmit={handleReceivePo} className="space-y-4">
          <Field label="Product on PO">
            <select required className={inputClass} value={receiveForm.productId} onChange={(e) => setReceiveForm({ ...receiveForm, productId: e.target.value })}>
              {products.map((p) => <option key={p.id} value={p.id}>{p.sku} — {p.name}</option>)}
            </select>
          </Field>
          <Field label="Quantity received now">
            <input required type="number" min="1" className={inputClass} value={receiveForm.receiveQty} onChange={(e) => setReceiveForm({ ...receiveForm, receiveQty: e.target.value })} />
          </Field>
          <Field label="GRN Note">
            <input className={inputClass} placeholder="Partial shipment received" value={receiveForm.notes} onChange={(e) => setReceiveForm({ ...receiveForm, notes: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReceivePo(null)} className={secondaryBtnClass}>Cancel</button>
            <button type="submit" disabled={saving} className={primaryBtnClass}>{saving ? "Receiving..." : "Record GRN"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
