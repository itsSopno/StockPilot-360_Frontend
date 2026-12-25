import { Card, Separator } from "@heroui/react";

interface LedgerEntry {
  label: string;
  value: string;
  docRef?: string;
  detailPrefix?: string;
  detail: string;
}

const LEDGER_ENTRIES: LedgerEntry[] = [
  {
    label: "Received",
    value: "+100",
    docRef: "PO-1042",
    detail: "adds cartons at ৳1,450 each",
  },
  {
    label: "Reserved",
    value: "30",
    docRef: "SO-2358",
    detail: "holds them so nobody else can",
  },
  {
    label: "Dispatched",
    value: "−30",
    detailPrefix: "Cost of goods sold:",
    detail: "৳43,500",
  },
  {
    label: "On hand",
    value: "70",
    detailPrefix: "Stock value:",
    detail: "৳101,500",
  },
];

/**
 * Sample stock-movement cycle card overlapping the desktop hero seam
 * and stacking as hairline-separated ledger rows on mobile.
 */
export function HeroLedger() {
  return (
    <>
      {/* Desktop / Tablet: single floating white card split into 4 equal ledger columns */}
      <Card
        variant="default"
        className="hidden border border-ink-900/10 bg-white p-0 shadow-[0_1px_2px_rgba(13,30,27,0.04),0_12px_32px_rgba(13,30,27,0.08)] sm:block"
      >
        <div className="grid grid-cols-2 lg:grid-cols-4">
          {LEDGER_ENTRIES.map((entry, idx) => (
            <div
              key={entry.label}
              className={`flex flex-col gap-2 px-6 py-6 lg:px-7 ${
                idx > 0 ? "border-t border-ink-900/10 lg:border-t-0" : ""
              } ${
                idx % 2 === 1 ? "border-l border-ink-900/10" : ""
              } ${idx >= 2 ? "lg:border-l lg:border-ink-900/10" : ""} ${
                idx === 1 ? "sm:border-t-0" : ""
              }`}
            >
              <span className="text-[12px] leading-4 font-medium text-ink-500">
                {entry.label}
              </span>
              <span className="text-[32px] leading-none font-medium tracking-[-0.02em] text-ink-900 tabular-nums">
                {entry.value}
              </span>
              <p className="mt-1 text-[13px] leading-[1.45] text-ink-500 tabular-nums">
                {entry.docRef ? (
                  <>
                    <span className="font-mono text-[12px] font-medium text-ink-700">
                      {entry.docRef}
                    </span>{" "}
                    {entry.detail}
                  </>
                ) : (
                  <>
                    {entry.detailPrefix}{" "}
                    <span className="font-medium text-ink-700">
                      {entry.detail}
                    </span>
                  </>
                )}
              </p>
            </div>
          ))}
        </div>
      </Card>

      {/* Mobile: clean stone-surface stacked ledger list matching the mobile reference */}
      <div className="sm:hidden">
        {LEDGER_ENTRIES.map((entry, idx) => (
          <div key={entry.label}>
            {idx > 0 && <Separator className="bg-ink-900/10" />}
            <div className="flex flex-col gap-1.5 py-5">
              <span className="text-[12px] leading-4 font-medium text-ink-500">
                {entry.label}
              </span>
              <div className="grid grid-cols-[88px_1fr] items-center gap-4">
                <span className="text-[28px] leading-none font-medium tracking-[-0.02em] text-ink-900 tabular-nums">
                  {entry.value}
                </span>
                <p className="text-[13px] leading-[1.45] text-ink-500 tabular-nums">
                  {entry.docRef ? (
                    <>
                      <span className="font-mono text-[12px] font-medium text-ink-700">
                        {entry.docRef}
                      </span>{" "}
                      {entry.detail}
                    </>
                  ) : (
                    <>
                      {entry.detailPrefix}{" "}
                      <span className="font-medium text-ink-700">
                        {entry.detail}
                      </span>
                    </>
                  )}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
