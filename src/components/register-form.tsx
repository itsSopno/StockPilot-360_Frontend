"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/auth-provider";
import {
  ErrorBanner,
  Field,
  SurfaceCard,
  inputClass,
  primaryBtnClass,
} from "@/components/ui-primitives";
import { ApiClientError } from "@/lib/api";

export function RegisterView() {
  const router = useRouter();
  const { registerOrg } = useAuth();
  const [form, setForm] = useState({
    organizationName: "",
    organizationEmail: "",
    businessType: "DISTRIBUTOR",
    currency: "BDT",
    ownerName: "",
    ownerEmail: "",
    password: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await registerOrg(form);
      router.push("/dashboard");
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError("Could not register organization. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid w-full grid-cols-1 items-center gap-12 lg:grid-cols-[1fr_480px] lg:gap-16">
      <div className="flex flex-col items-start gap-5">
        <span className="rounded-full border border-teal-700/20 bg-teal-700/10 px-3 py-1 text-[11px] font-semibold tracking-wider text-teal-700 uppercase">
          14-day Free Trial
        </span>
        <h1 className="max-w-[18ch] text-[32px] leading-[1.1] font-medium tracking-[-0.02em] text-ink-900 sm:text-[40px]">
          Onboard your organization in under a minute
        </h1>
        <p className="max-w-[40ch] text-[15px] leading-[1.55] text-ink-700">
          Creates your isolated tenant workspace, starts a 14-day FREE_TRIAL
          subscription, and provisions your Organization Owner account.
        </p>
        <p className="text-[13px] text-ink-500">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-teal-700 hover:underline">
            Sign in
          </Link>
        </p>
      </div>

      <SurfaceCard className="p-6 sm:p-8 shadow-[0_1px_2px_rgba(13,30,27,0.04),0_8px_24px_rgba(13,30,27,0.06)]">
        <h2 className="text-[20px] font-semibold tracking-[-0.015em] text-ink-900">
          Create organization
        </h2>
        <p className="mt-1 mb-5 text-[13px] text-ink-500">
          Connected directly to <code className="font-mono text-[12px]">POST /api/v1/auth/register-org</code>
        </p>

        {error && <ErrorBanner message={error} />}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Organization name">
            <input
              required
              minLength={2}
              className={inputClass}
              placeholder="Apex Traders Ltd"
              value={form.organizationName}
              onChange={(e) => setForm({ ...form, organizationName: e.target.value })}
            />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Organization email">
              <input
                required
                type="email"
                className={inputClass}
                placeholder="org@company.com"
                value={form.organizationEmail}
                onChange={(e) =>
                  setForm({ ...form, organizationEmail: e.target.value })
                }
              />
            </Field>
            <Field label="Business type">
              <select
                className={inputClass}
                value={form.businessType}
                onChange={(e) => setForm({ ...form, businessType: e.target.value })}
              >
                <option value="RETAIL">Retail</option>
                <option value="DISTRIBUTOR">Distributor</option>
                <option value="WHOLESALER">Wholesaler</option>
                <option value="MANUFACTURER">Manufacturer</option>
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Owner full name">
              <input
                required
                minLength={2}
                className={inputClass}
                placeholder="Arif Rahman"
                value={form.ownerName}
                onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
              />
            </Field>
            <Field label="Currency">
              <select
                className={inputClass}
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value })}
              >
                <option value="BDT">BDT (৳)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
              </select>
            </Field>
          </div>

          <Field label="Owner email">
            <input
              required
              type="email"
              className={inputClass}
              placeholder="owner@company.com"
              value={form.ownerEmail}
              onChange={(e) => setForm({ ...form, ownerEmail: e.target.value })}
            />
          </Field>

          <Field label="Password (min 8 characters)">
            <input
              required
              type="password"
              minLength={8}
              className={inputClass}
              placeholder="Create a strong password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </Field>

          <button type="submit" disabled={submitting} className={`${primaryBtnClass} w-full h-11`}>
            {submitting ? "Creating workspace..." : "Create organization"}
          </button>
        </form>
      </SurfaceCard>
    </div>
  );
}
