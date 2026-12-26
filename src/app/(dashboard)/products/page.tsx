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
} from "@/components/ui-primitives";
import { ApiClientError, apiRequest, formatMoney, formatQty } from "@/lib/api";

interface Category {
  id: string;
  name: string;
  parentId: string | null;
}

interface Product {
  id: string;
  sku: string;
  name: string;
  unit: string;
  categoryId: string | null;
  costPrice: string;
  wacCost: string;
  sellingPrice: string;
  minStock: string;
  maxStock: string;
  isActive: boolean;
}

export default function ProductsPage() {
  const { organization } = useAuth();
  const currency = organization?.currency ?? "BDT";

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [productForm, setProductForm] = useState({
    sku: "",
    name: "",
    unit: "UNIT",
    categoryId: "",
    costPrice: "0",
    sellingPrice: "0",
    minStock: "10",
    maxStock: "100",
  });
  const [catName, setCatName] = useState("");

  const limit = 10;

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      if (search.trim()) qs.set("search", search.trim());

      const [prodRes, catRes] = await Promise.all([
        apiRequest<{
          data: Product[];
          pagination: { page: number; limit: number; total: number };
        }>(`/products?${qs.toString()}`),
        apiRequest<{ data: Category[] }>("/products/categories"),
      ]);

      setProducts(prodRes.data);
      setTotal(prodRes.pagination.total);
      setCategories(catRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load products.");
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadData();
    }, 200);
    return () => clearTimeout(t);
  }, [loadData]);

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await apiRequest("/products", {
        method: "POST",
        body: JSON.stringify({
          sku: productForm.sku.trim(),
          name: productForm.name.trim(),
          unit: productForm.unit.trim() || "UNIT",
          categoryId: productForm.categoryId || undefined,
          costPrice: Number(productForm.costPrice),
          sellingPrice: Number(productForm.sellingPrice),
          minStock: Number(productForm.minStock),
          maxStock: Number(productForm.maxStock),
        }),
      });
      setProductModalOpen(false);
      setProductForm({
        sku: "",
        name: "",
        unit: "UNIT",
        categoryId: "",
        costPrice: "0",
        sellingPrice: "0",
        minStock: "10",
        maxStock: "100",
      });
      setSuccess("Product created successfully.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Failed to create product.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await apiRequest("/products/categories", {
        method: "POST",
        body: JSON.stringify({ name: catName.trim() }),
      });
      setCatName("");
      setCategoryModalOpen(false);
      setSuccess("Category created successfully.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create category.");
    } finally {
      setSaving(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div>
      <PageHeader
        title="Products Catalog"
        description="Search SKUs, manage categories, WAC cost, selling prices, and min/max thresholds."
        actions={
          <>
            <button
              type="button"
              onClick={() => setCategoryModalOpen(true)}
              className={secondaryBtnClass}
            >
              + Category
            </button>
            <button
              type="button"
              onClick={() => setProductModalOpen(true)}
              className={primaryBtnClass}
            >
              + New Product
            </button>
          </>
        }
      />

      {error && <ErrorBanner message={error} onRetry={loadData} />}
      {success && <SuccessBanner message={success} />}

      {/* Search bar */}
      <SurfaceCard className="mb-4 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search by product name, SKU, or barcode..."
            className={`${inputClass} sm:max-w-sm`}
          />
          <span className="text-[12px] text-ink-500">
            {total} product{total === 1 ? "" : "s"} · {categories.length} categories
          </span>
        </div>
      </SurfaceCard>

      {loading ? (
        <TableSkeleton rows={6} cols={6} />
      ) : products.length === 0 ? (
        <EmptyState
          title="No products found"
          description={
            search
              ? `No products matched "${search}". Try clearing your search filter.`
              : "Add your first product to start tracking inventory balances and valuation."
          }
          action={
            search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                className={secondaryBtnClass}
              >
                Clear search
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setProductModalOpen(true)}
                className={primaryBtnClass}
              >
                + New Product
              </button>
            )
          }
        />
      ) : (
        <SurfaceCard className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[13px]">
              <thead className="border-b border-ink-900/10 bg-stone-50 text-[11px] font-semibold tracking-wider text-ink-500 uppercase">
                <tr>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Unit</th>
                  <th className="px-4 py-3 text-right">WAC Cost</th>
                  <th className="px-4 py-3 text-right">Selling Price</th>
                  <th className="px-4 py-3 text-right">Min / Max</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-900/8">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-stone-50/60">
                    <td className="px-4 py-3 font-mono text-[12px] font-medium text-ink-900">
                      {p.sku}
                    </td>
                    <td className="px-4 py-3 font-medium text-ink-900">{p.name}</td>
                    <td className="px-4 py-3 text-ink-500">{p.unit}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-ink-700">
                      {formatMoney(p.wacCost, currency)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums font-medium text-ink-900">
                      {formatMoney(p.sellingPrice, currency)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-ink-500">
                      {formatQty(p.minStock)} / {formatQty(p.maxStock)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={p.isActive ? "success" : "neutral"}>
                        {p.isActive ? "ACTIVE" : "INACTIVE"}
                      </StatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-ink-900/10 px-4 py-3 text-[12px] text-ink-500">
            <span>
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className={`${secondaryBtnClass} h-8 px-3 text-[12px]`}
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className={`${secondaryBtnClass} h-8 px-3 text-[12px]`}
              >
                Next
              </button>
            </div>
          </div>
        </SurfaceCard>
      )}

      {/* Create Product Modal */}
      <Modal
        open={productModalOpen}
        title="Create Product"
        onClose={() => setProductModalOpen(false)}
      >
        <form onSubmit={handleCreateProduct} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <Field label="SKU">
              <input
                required
                className={inputClass}
                placeholder="SKU-NEW-001"
                value={productForm.sku}
                onChange={(e) => setProductForm({ ...productForm, sku: e.target.value })}
              />
            </Field>
            <Field label="Unit">
              <input
                required
                className={inputClass}
                placeholder="UNIT / BOX / KG"
                value={productForm.unit}
                onChange={(e) => setProductForm({ ...productForm, unit: e.target.value })}
              />
            </Field>
          </div>
          <Field label="Product name">
            <input
              required
              className={inputClass}
              placeholder="Sugar (1kg Pack)"
              value={productForm.name}
              onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
            />
          </Field>
          <Field label="Category (optional)">
            <select
              className={inputClass}
              value={productForm.categoryId}
              onChange={(e) =>
                setProductForm({ ...productForm, categoryId: e.target.value })
              }
            >
              <option value="">No category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Cost price">
              <input
                type="number"
                step="0.01"
                min="0"
                className={inputClass}
                value={productForm.costPrice}
                onChange={(e) =>
                  setProductForm({ ...productForm, costPrice: e.target.value })
                }
              />
            </Field>
            <Field label="Selling price">
              <input
                type="number"
                step="0.01"
                min="0"
                className={inputClass}
                value={productForm.sellingPrice}
                onChange={(e) =>
                  setProductForm({ ...productForm, sellingPrice: e.target.value })
                }
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Min stock">
              <input
                type="number"
                min="0"
                className={inputClass}
                value={productForm.minStock}
                onChange={(e) =>
                  setProductForm({ ...productForm, minStock: e.target.value })
                }
              />
            </Field>
            <Field label="Max stock">
              <input
                type="number"
                min="0"
                className={inputClass}
                value={productForm.maxStock}
                onChange={(e) =>
                  setProductForm({ ...productForm, maxStock: e.target.value })
                }
              />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setProductModalOpen(false)}
              className={secondaryBtnClass}
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className={primaryBtnClass}>
              {saving ? "Saving..." : "Create Product"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Create Category Modal */}
      <Modal
        open={categoryModalOpen}
        title="Create Category"
        onClose={() => setCategoryModalOpen(false)}
      >
        <form onSubmit={handleCreateCategory} className="space-y-4">
          <Field label="Category name">
            <input
              required
              minLength={2}
              className={inputClass}
              placeholder="Frozen Foods"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCategoryModalOpen(false)}
              className={secondaryBtnClass}
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className={primaryBtnClass}>
              {saving ? "Saving..." : "Save Category"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
