"use client";

import { useId, useState } from "react";
import { formatPct, formatRupees, type OptionRow } from "@/lib/pensionfisc";
import { pvParts, type PvPartKey } from "@/lib/pensionfiscOptions";

const PART_COLOURS: Readonly<Record<PvPartKey, string>> = {
  lump: "bg-amber",
  pension: "bg-accent",
  restoration: "bg-sky",
};

interface PvBreakdownProps {
  readonly row: OptionRow;
  readonly restorationYears: number;
}

/**
 * The three present-value parts. Each row is a button: pointing at it, focusing it or tapping it shows what it covers
 * and its share of the total in a fixed slot below, so nothing is available only on hover.
 */
export function PvBreakdown({ row, restorationYears }: PvBreakdownProps) {
  const [openKey, setOpenKey] = useState<PvPartKey | null>(null);
  const slotId = useId();
  const parts = pvParts(row, restorationYears);
  const open = parts.find((part) => part.key === openKey);
  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col gap-1">
        {parts.map((part) => (
          <li key={part.key}>
            <button
              type="button"
              aria-pressed={openKey === part.key}
              aria-controls={slotId}
              onPointerEnter={(event) => event.pointerType === "mouse" && setOpenKey(part.key)}
              onFocus={() => setOpenKey(part.key)}
              onClick={() => setOpenKey(part.key)}
              className="grid w-full grid-cols-[minmax(0,1fr)_5rem] items-center gap-x-3 gap-y-1 rounded-md px-2 py-1.5 text-left text-sm aria-pressed:bg-line/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            >
              <span className="text-muted">{part.label}</span>
              <span className="text-right font-mono tabular-nums text-ink">{formatRupees(part.value)}</span>
              <span className="col-span-2 h-2 rounded-sm bg-line/60" aria-hidden="true">
                <span className={`block h-2 rounded-sm ${PART_COLOURS[part.key]}`} style={{ width: `${part.sharePct}%` }} />
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p id={slotId} data-testid="pv-part-meaning" className="min-h-16 px-2 text-sm leading-relaxed text-muted">
        {open
          ? <>{open.meaning} <span className="font-mono tabular-nums text-ink">{formatPct(open.sharePct, 0)}</span> of the lifetime total.</>
          : "Point at, focus or tap a row to see what it covers and its share of the total."}
      </p>
    </div>
  );
}
