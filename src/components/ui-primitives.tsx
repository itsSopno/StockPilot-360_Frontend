"use client";

import { useEffect } from "react";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-[24px] leading-tight font-semibold tracking-[-0.02em] text-ink-900 sm:text-[28px]">
          {title}
        </h1>
        {description && (
          <p className="mt-1 text-[14px] leading-5 text-ink-500">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export type BadgeTone = "neutral" | "success" | "warning" | "danger" | "info";

const BADGE_STYLES: Record<BadgeTone, string> = {
  neutral:
    "bg-ink-900/6 text-ink-700 border-ink-900/12",
  success:
    "bg-emerald-600/10 text-emerald-700 dark:text-emerald-300 border-emerald-600/20",
  warning:
    "bg-amber-600/12 text-amber-800 dark:text-amber-300 border-amber-600/25",
  danger:
    "bg-rose-600/10 text-rose-700 dark:text-rose-300 border-rose-600/20",
  info:
    "bg-teal-700/10 text-teal-700 dark:text-teal-300 border-teal-700/20",
};

export function StatusBadge({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${BADGE_STYLES[tone]}`}
    >
      {children}
    </span>
  );
}

export function statusToTone(status: string): BadgeTone {
  const s = status.toUpperCase();
  if (
    ["ACTIVE", "RECEIVED", "FULFILLED", "SUCCESS", "APPROVED", "OK", "ALLOWED"].includes(
      s,
    )
  ) {
    return "success";
  }
  if (
    [
      "PARTIALLY_RECEIVED",
      "PARTIALLY_FULFILLED",
      "RESERVED",
      "DISPATCHED",
      "TRIAL",
      "ORDERED",
      "REQUESTED",
      "NEAR_EXPIRY",
      "WARNING",
    ].includes(s)
  ) {
    return "warning";
  }
  if (
    ["SUSPENDED", "CANCELLED", "EXPIRED", "FAILED", "LOW_STOCK", "BLOCKED"].includes(s)
  ) {
    return "danger";
  }
  return "neutral";
}

export function SurfaceCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-[16px] border border-ink-900/10 bg-paper shadow-[0_1px_2px_rgba(13,30,27,0.03)] ${className}`}
    >
      {children}
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="mb-4 flex flex-col gap-3 rounded-[12px] border border-rose-600/25 bg-rose-600/8 px-4 py-3 text-[13px] text-rose-800 dark:text-rose-200 sm:flex-row sm:items-center sm:justify-between"
    >
      <span>{message}</span>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="cursor-pointer self-start rounded-[6px] border border-rose-600/30 bg-paper px-3 py-1 text-[12px] font-medium text-rose-700 hover:bg-rose-600/10 dark:text-rose-200 sm:self-auto"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function SuccessBanner({ message }: { message: string }) {
  return (
    <div
      role="status"
      className="mb-4 rounded-[12px] border border-emerald-600/25 bg-emerald-600/10 px-4 py-3 text-[13px] text-emerald-800 dark:text-emerald-200"
    >
      {message}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[16px] border border-dashed border-ink-900/15 bg-paper px-6 py-12 text-center">
      <h3 className="text-[15px] font-semibold text-ink-900">{title}</h3>
      <p className="mt-1 max-w-md text-[13px] text-ink-500">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function TableSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="overflow-hidden rounded-[16px] border border-ink-900/10 bg-paper p-4">
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
            {Array.from({ length: cols }).map((__, c) => (
              <div
                key={c}
                className="h-5 animate-pulse rounded-[6px] bg-ink-900/8"
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-pine-950/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-lg rounded-[16px] border border-ink-900/12 bg-paper p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-ink-900/10 pb-3">
          <h2 className="text-[17px] font-semibold text-ink-900">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-[6px] px-2 py-1 text-[13px] text-ink-500 hover:bg-ink-900/6 hover:text-ink-900"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[12px] font-medium text-ink-700">{label}</span>
      {children}
      {error && <span className="text-[12px] text-rose-600">{error}</span>}
    </label>
  );
}

export const inputClass =
  "h-10 w-full rounded-[8px] border border-ink-900/16 bg-paper px-3 text-[14px] text-ink-900 placeholder:text-ink-500/70 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15";

export const primaryBtnClass =
  "inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[8px] bg-teal-700 px-4 text-[13px] font-medium text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50";

export const secondaryBtnClass =
  "inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[8px] border border-ink-900/16 bg-paper px-4 text-[13px] font-medium text-ink-900 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-50";

export const dangerBtnClass =
  "inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-[8px] bg-rose-600 px-3.5 text-[13px] font-medium text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50";
