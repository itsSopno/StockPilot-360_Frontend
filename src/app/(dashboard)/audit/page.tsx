"use client";

import { useCallback, useEffect, useState } from "react";
import {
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

interface StaffUser {
  id: string;
  fullName: string;
  email: string;
  role: string;
  isActive: boolean;
  lastLoginAt: string | null;
}

interface AuditEntry {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  status: string;
  createdAt: string;
}

export default function AuditPage() {
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    role: "INVENTORY_MANAGER",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const results = await Promise.allSettled([
        apiRequest<{ data: StaffUser[] }>("/users"),
        apiRequest<{ data: AuditEntry[] }>("/audit"),
      ]);
      if (results[0].status === "fulfilled") setUsers(results[0].value.data);
      if (results[1].status === "fulfilled") setLogs(results[1].value.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load team & audit.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await apiRequest("/users", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setInviteOpen(false);
      setForm({ fullName: "", email: "", password: "", role: "INVENTORY_MANAGER" });
      setSuccess("Staff user created.");
      await loadData();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to invite user.");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (user: StaffUser) => {
    const actionLabel = user.isActive ? "deactivate" : "activate";
    if (!window.confirm(`Are you sure you want to ${actionLabel} ${user.fullName}?`)) {
      return;
    }
    setError(null);
    try {
      await apiRequest(`/users/${user.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      setSuccess(`User ${user.fullName} ${actionLabel}d.`);
      await loadData();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Status update failed.");
    }
  };

  return (
    <div>
      <PageHeader
        title="Team & Audit Trail"
        description="Manage RBAC staff accounts (enforces subscription limits) and review immutable audit logs."
        actions={
          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            className={primaryBtnClass}
          >
            + Add Staff User
          </button>
        }
      />

      {error && <ErrorBanner message={error} onRetry={loadData} />}
      {success && <SuccessBanner message={success} />}

      {loading ? (
        <TableSkeleton rows={6} cols={5} />
      ) : (
        <div className="space-y-6">
          {/* Team Table */}
          {users.length > 0 && (
            <SurfaceCard className="overflow-hidden">
              <div className="border-b border-ink-900/10 px-5 py-3.5">
                <h2 className="text-[15px] font-semibold text-ink-900">
                  Organization Users ({users.length})
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-[13px]">
                  <thead className="border-b border-ink-900/10 bg-stone-50 text-[11px] font-semibold tracking-wider text-ink-500 uppercase">
                    <tr>
                      <th className="px-4 py-3">Name</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Last Login</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink-900/8">
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="px-4 py-3 font-medium text-ink-900">{u.fullName}</td>
                        <td className="px-4 py-3 text-ink-500">{u.email}</td>
                        <td className="px-4 py-3">
                          <StatusBadge tone="info">{u.role}</StatusBadge>
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge tone={u.isActive ? "success" : "danger"}>
                            {u.isActive ? "ACTIVE" : "INACTIVE"}
                          </StatusBadge>
                        </td>
                        <td className="px-4 py-3 text-ink-500">
                          {formatDate(u.lastLoginAt)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => void toggleStatus(u)}
                            className={`${secondaryBtnClass} h-8 px-3 text-[12px]`}
                          >
                            {u.isActive ? "Deactivate" : "Activate"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </SurfaceCard>
          )}

          {/* Audit Logs */}
          <SurfaceCard className="overflow-hidden">
            <div className="border-b border-ink-900/10 px-5 py-3.5">
              <h2 className="text-[15px] font-semibold text-ink-900">
                Audit Logs ({logs.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-[13px]">
                <thead className="border-b border-ink-900/10 bg-stone-50 text-[11px] font-semibold tracking-wider text-ink-500 uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Action</th>
                    <th className="px-4 py-2.5">Entity</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-900/8">
                  {logs.map((l) => (
                    <tr key={l.id}>
                      <td className="px-4 py-2.5 font-mono text-[12px] font-medium text-ink-900">
                        {l.action}
                      </td>
                      <td className="px-4 py-2.5 text-ink-700">{l.entity}</td>
                      <td className="px-4 py-2.5">
                        <StatusBadge tone={statusToTone(l.status)}>
                          {l.status}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-2.5 text-ink-500">
                        {formatDate(l.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SurfaceCard>
        </div>
      )}

      <Modal open={inviteOpen} title="Add Staff User" onClose={() => setInviteOpen(false)}>
        <form onSubmit={handleInvite} className="space-y-3.5">
          <Field label="Full name">
            <input required className={inputClass} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          </Field>
          <Field label="Email">
            <input required type="email" className={inputClass} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <Field label="Temporary password (min 8 chars)">
            <input required type="password" minLength={8} className={inputClass} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </Field>
          <Field label="Role">
            <select className={inputClass} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="ORG_ADMIN">Organization Admin</option>
              <option value="INVENTORY_MANAGER">Inventory Manager</option>
              <option value="WAREHOUSE_MANAGER">Warehouse Manager</option>
              <option value="PROCUREMENT_OFFICER">Procurement Officer</option>
              <option value="SALES_MANAGER">Sales Manager</option>
              <option value="FINANCE_OFFICER">Finance Officer</option>
              <option value="AUDITOR">Viewer / Auditor</option>
            </select>
          </Field>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setInviteOpen(false)} className={secondaryBtnClass}>Cancel</button>
            <button type="submit" disabled={saving} className={primaryBtnClass}>{saving ? "Creating..." : "Create User"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
