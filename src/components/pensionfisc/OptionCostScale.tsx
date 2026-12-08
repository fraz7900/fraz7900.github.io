"use client";

import { formatRupees, formatSignedPct } from "@/lib/pensionfisc";
import { changeBar, stripRatio, type StripDomain } from "@/lib/pensionfiscOptions";

interface CostStripProps {
  readonly domain: StripDomain;
  readonly selectedValue: number;
  readonly currentValue: number;
  /** The lifetime cost of the option under the pointer, or null when no unselected choice is hovered. */
  readonly previewValue: number | null;
  /** The fixed preview line, for example "Preview: Rs11.6 m (−1.6% vs selected)". */
  readonly previewText: string | null;
}

const toPct = (ratio: number) => `${ratio * 100}%`;

/** Lifetime cost on a fixed scale: lowest to highest of all exported combinations. Marks current rules, the selection and a hover preview. */
export function CostStrip({ domain, selectedValue, currentValue, previewValue, previewText }: CostStripProps) {
  const selectedAt = stripRatio(selectedValue, domain);
  const ghostAt = previewValue === null ? selectedAt : stripRatio(previewValue, domain);
  return (
    <div className="flex flex-col gap-2">
      <p data-testid="option-preview" className="min-h-5 text-sm italic text-muted">{previewText}</p>
      <div aria-hidden="true" className="relative mx-2 h-6">
        <span className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-sm bg-line/60" />
        <span data-testid="cost-current-tick" className="absolute top-1/2 h-5 w-0.5 -translate-x-1/2 -translate-y-1/2 bg-amber" style={{ left: toPct(stripRatio(currentValue, domain)) }} />
        <span
          data-testid="cost-ghost"
          className={`absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-accent bg-transparent motion-safe:transition-opacity motion-safe:duration-150 ${previewValue === null ? "opacity-0" : "opacity-100"}`}
          style={{ left: toPct(ghostAt) }}
        />
        <span data-testid="cost-selected-dot" className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent ring-2 ring-card" style={{ left: toPct(selectedAt) }} />
      </div>
      <div aria-hidden="true" className="flex justify-between text-xs text-muted">
        <span>{formatRupees(domain.min)}</span>
        <span>{formatRupees(domain.max)}</span>
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        <li className="flex items-center gap-1.5"><span aria-hidden="true" className="h-3 w-0.5 bg-amber" />Current rules</li>
        <li className="flex items-center gap-1.5"><span aria-hidden="true" className="size-2.5 rounded-full bg-accent" />Selected</li>
        <li className="flex items-center gap-1.5"><span aria-hidden="true" className="size-3 rounded-full border-2 border-accent" />Preview (point at an unselected choice)</li>
      </ul>
      <p className="text-xs leading-relaxed text-muted">
        Fixed scale: the lowest to the highest lifetime cost across all exported combinations, including all three discount rates.
      </p>
    </div>
  );
}

interface ChangeAgainstCurrentProps {
  readonly changePct: number;
  /** The largest absolute change over the whole grid, so the scale does not move between choices. */
  readonly maxAbs: number;
  readonly isCurrent: boolean;
}

/** A bar from zero: left when the option costs less than the current rules, right when it costs more. */
export function ChangeAgainstCurrent({ changePct, maxAbs, isCurrent }: ChangeAgainstCurrentProps) {
  const bar = changeBar(isCurrent ? 0 : changePct, maxAbs);
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-3 text-xs">
        <span className="text-muted">Change against current rules</span>
        <span className="font-mono tabular-nums text-ink">{isCurrent ? "0.0%" : formatSignedPct(changePct)}</span>
      </div>
      <div aria-hidden="true" className="relative h-2 rounded-sm bg-line/60">
        <span className="absolute -inset-y-1 left-1/2 w-px bg-ink/60" />
        <span className="absolute inset-y-0 rounded-sm bg-accent" style={{ left: `${bar.left}%`, width: `${bar.width}%` }} />
      </div>
      <div aria-hidden="true" className="flex justify-between text-xs text-muted">
        <span>{formatSignedPct(-maxAbs)}</span>
        <span>0</span>
        <span>{formatSignedPct(maxAbs)}</span>
      </div>
    </div>
  );
}
