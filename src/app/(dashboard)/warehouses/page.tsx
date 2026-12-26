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
import { ApiClientError, apiRequest, formatDate } from "@/lib/api";

interface Warehouse {
  id: string;
  code: string;
  name: string;
  location: string | null;
  isActive: boolean;
  createdAt: string;
}

export default function WarehousesPage() {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ code: "", name: "", location: "" });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{ data: Warehouse[] }>("/warehouses");
      setWarehouses(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load warehouses.");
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
    setSuccess(null);
    try {
      await apiRequest("/warehouses", {
        method: "POST",
        body: JSON.stringify({
          code: form.code.trim(),
          name: form.name.trim(),
          location: form.location.trim() || undefined,
        }),
      });
      setForm({ code: "", name: "", location: "" });
      setOpen(false);
      setSuccess("Warehouse created successfully.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Failed to create warehouse.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Warehouses"
        description="Manage storage locations and enforce subscription warehouse limits."
        actions={
          <button
            type="button"
            onClick={() => setOpen(true)}
            className={primaryBtnClass}
          >
            + New Warehouse
          </button>
        }
      />

      {error && <ErrorBanner message={error} onRetry={loadData} />}
      {success && <SuccessBanner message={success} />}

      {loading ? (
        <TableSkeleton rows={3} cols={4} />
      ) : warehouses.length === 0 ? (
        <EmptyState
          title="No warehouses yet"
          description="Create your first warehouse to begin receiving and transferring stock."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {warehouses.map((w) => (
            <SurfaceCard key={w.id} className="p-5">
              <div className="flex items-start justify-between gap-2">
                <span className="font-mono text-[12px] font-semibold text-teal-700">
                  {w.code}
                </span>
                <StatusBadge tone={w.isActive ? "success" : "neutral"}>
                  {w.isActive ? "ACTIVE" : "INACTIVE"}
                </StatusBadge>
              </div>
              <h2 className="mt-2 text-[17px] font-semibold text-ink-900">
                {w.name}
              </h2>
              <p className="mt-1 text-[13px] text-ink-500">
                {w.location ?? "No address specified"}
              </p>
              <p className="mt-4 text-[11px] text-ink-500">
                Added {formatDate(w.createdAt)}
              </p>
            </SurfaceCard>
          ))}
        </div>
      )}

      <Modal open={open} title="Create Warehouse" onClose={() => setOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          <Field label="Warehouse code">
            <input
              required
              className={inputClass}
              placeholder="WH-RAJ"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
            />
          </Field>
          <Field label="Warehouse name">
            <input
              required
              className={inputClass}
              placeholder="Rajshahi Regional Hub"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </Field>
          <Field label="Location">
            <input
              className={inputClass}
              placeholder="Shaheb Bazar, Rajshahi"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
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
              {saving ? "Saving..." : "Create Warehouse"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
