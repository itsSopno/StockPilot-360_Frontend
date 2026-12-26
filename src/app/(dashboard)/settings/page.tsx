"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import {
  ErrorBanner,
  Field,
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

interface Plan {
  id: string;
  code: string;
  name: string;
  monthlyPrice: string;
  maxUsers: number;
  maxWarehouses: number;
  maxProducts: number;
}

interface CurrentSub {
  status: string;
  currentPeriodEnd: string | null;
  trialEndsAt: string | null;
  plan: Plan;
  usage: { users: number; warehouses: number; products: number };
}

export default function SettingsPage() {
  const { organization, refreshSession } = useAuth();

  const [plans, setPlans] = useState<Plan[]>([]);
  const [sub, setSub] = useState<CurrentSub | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [orgForm, setOrgForm] = useState({
    name: "",
    currency: "BDT",
    timezone: "Asia/Dhaka",
    taxRate: "0",
    brandColor: "#2563eb",
  });

  useEffect(() => {
    if (organization) {
      setOrgForm({
        name: organization.name,
        currency: organization.currency,
        timezone: organization.timezone,
        taxRate: organization.taxRate,
        brandColor: organization.brandColor,
      });
    }
  }, [organization]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [plansRes, subRes] = await Promise.all([
        apiRequest<{ data: Plan[] }>("/subscriptions/plans", { auth: false }),
        apiRequest<{ data: CurrentSub }>("/subscriptions/current"),
      ]);
      setPlans(plansRes.data);
      setSub(subRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await apiRequest("/organizations/settings", {
        method: "PATCH",
        body: JSON.stringify({
          name: orgForm.name.trim(),
          currency: orgForm.currency,
          timezone: orgForm.timezone,
          taxRate: Number(orgForm.taxRate),
          brandColor: orgForm.brandColor,
        }),
      });
      await refreshSession();
      setSuccess("Organization settings updated.");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to update settings.");
    } finally {
      setSaving(false);
    }
  };

  const handleChangePlan = async (planCode: string) => {
    if (!window.confirm(`Switch subscription plan to ${planCode}?`)) return;
    setError(null);
    setSuccess(null);
    try {
      await apiRequest("/subscriptions/change-plan", {
        method: "POST",
        body: JSON.stringify({ planCode }),
      });
      setSuccess(`Subscription updated to ${planCode}.`);
      await loadData();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Plan change failed.");
    }
  };

  return (
    <div>
      <PageHeader
        title="Settings & Subscription"
        description="Configure organization defaults, branding, and manage subscription plan limits."
      />

      {error && <ErrorBanner message={error} onRetry={loadData} />}
      {success && <SuccessBanner message={success} />}

      {loading ? (
        <TableSkeleton rows={4} cols={3} />
      ) : (
        <div className="space-y-6">
          {/* Org Settings */}
          <SurfaceCard className="p-6">
            <h2 className="mb-4 text-[16px] font-semibold text-ink-900">
              Organization Settings
            </h2>
            <form onSubmit={handleSaveSettings} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Organization name">
                <input
                  required
                  className={inputClass}
                  value={orgForm.name}
                  onChange={(e) => setOrgForm({ ...orgForm, name: e.target.value })}
                />
              </Field>
              <Field label="Currency">
                <select
                  className={inputClass}
                  value={orgForm.currency}
                  onChange={(e) => setOrgForm({ ...orgForm, currency: e.target.value })}
                >
                  <option value="BDT">BDT</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                </select>
              </Field>
              <Field label="Timezone">
                <input
                  className={inputClass}
                  value={orgForm.timezone}
                  onChange={(e) => setOrgForm({ ...orgForm, timezone: e.target.value })}
                />
              </Field>
              <Field label="Tax rate (%)">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  className={inputClass}
                  value={orgForm.taxRate}
                  onChange={(e) => setOrgForm({ ...orgForm, taxRate: e.target.value })}
                />
              </Field>
              <Field label="Brand color">
                <input
                  className={inputClass}
                  value={orgForm.brandColor}
                  onChange={(e) => setOrgForm({ ...orgForm, brandColor: e.target.value })}
                />
              </Field>
              <div className="flex items-end">
                <button type="submit" disabled={saving} className={primaryBtnClass}>
                  {saving ? "Saving..." : "Save Settings"}
                </button>
              </div>
            </form>
          </SurfaceCard>

          {/* Current Usage */}
          {sub && (
            <SurfaceCard className="p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-[16px] font-semibold text-ink-900">
                    Current Plan: {sub.plan.name}
                  </h2>
                  <p className="text-[12px] text-ink-500">
                    {sub.status === "TRIAL"
                      ? `Trial ends ${formatDate(sub.trialEndsAt)}`
                      : `Renews ${formatDate(sub.currentPeriodEnd)}`}
                  </p>
                </div>
                <StatusBadge tone={statusToTone(sub.status)}>{sub.status}</StatusBadge>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {[
                  { label: "Users", used: sub.usage.users, max: sub.plan.maxUsers },
                  { label: "Warehouses", used: sub.usage.warehouses, max: sub.plan.maxWarehouses },
                  { label: "Products", used: sub.usage.products, max: sub.plan.maxProducts },
                ].map((u) => {
                  const pct = Math.min(100, Math.round((u.used / Math.max(1, u.max)) * 100));
                  return (
                    <div key={u.label} className="rounded-[12px] border border-ink-900/10 p-4">
                      <div className="flex justify-between text-[13px]">
                        <span className="font-medium text-ink-700">{u.label}</span>
                        <span className="tabular-nums text-ink-500">
                          {u.used} / {u.max}
                        </span>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-ink-900/8">
                        <div
                          className={`h-full rounded-full ${pct >= 90 ? "bg-rose-600" : "bg-teal-700"}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </SurfaceCard>
          )}

          {/* Plan Comparison */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {plans.map((p) => {
              const isCurrent = sub?.plan.code === p.code;
              return (
                <SurfaceCard
                  key={p.id}
                  className={`flex flex-col p-6 ${isCurrent ? "border-teal-700 ring-1 ring-teal-700/30" : ""}`}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-[17px] font-semibold text-ink-900">{p.name}</h3>
                    {isCurrent && <StatusBadge tone="success">CURRENT</StatusBadge>}
                  </div>
                  <p className="mt-2 text-[28px] font-semibold tabular-nums text-ink-900">
                    ${p.monthlyPrice}
                    <span className="text-[13px] font-normal text-ink-500">/mo</span>
                  </p>
                  <ul className="mt-4 flex-1 space-y-2 text-[13px] text-ink-700">
                    <li>Up to {p.maxUsers} users</li>
                    <li>Up to {p.maxWarehouses} warehouses</li>
                    <li>Up to {p.maxProducts} products</li>
                  </ul>
                  <button
                    type="button"
                    disabled={isCurrent}
                    onClick={() => void handleChangePlan(p.code)}
                    className={`mt-5 w-full ${isCurrent ? secondaryBtnClass : primaryBtnClass}`}
                  >
                    {isCurrent ? "Active Plan" : `Switch to ${p.name}`}
                  </button>
                </SurfaceCard>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
