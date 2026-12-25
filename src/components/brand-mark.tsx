import Link from "next/link";

interface BrandMarkProps {
  tone?: "light" | "dark";
  href?: string;
  className?: string;
}

/**
 * Minimal stacked-carton mark paired with the StockPilot 360 wordmark.
 */
export function BrandMark({
  tone = "dark",
  href = "/",
  className = "",
}: BrandMarkProps) {
  const colorClass =
    tone === "dark" ? "text-dark-ink-100" : "text-ink-900";
  const focusClass =
    tone === "dark"
      ? "focus-visible:outline-dark-ink-100"
      : "focus-visible:outline-teal-700";

  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-2.5 rounded-[6px] outline-none transition-opacity duration-150 hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 ${colorClass} ${focusClass} ${className}`}
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 20 20"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="2"
          y="2.5"
          width="7"
          height="6.5"
          rx="1.25"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <rect
          x="11"
          y="2.5"
          width="7"
          height="6.5"
          rx="1.25"
          fill="currentColor"
          fillOpacity="0.22"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <rect
          x="2"
          y="11"
          width="16"
          height="6.5"
          rx="1.25"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <line
          x1="7"
          y1="14.25"
          x2="13"
          y2="14.25"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      <span className="text-[16px] leading-none font-semibold tracking-[-0.015em] whitespace-nowrap">
        StockPilot 360
      </span>
    </Link>
  );
}
