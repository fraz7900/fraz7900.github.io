/**
 * Pure helpers for the design-options panel: the cost strip, the change-against-current-rules bar, the
 * hover preview and the present-value breakdown. They only select and format precomputed rows; the one
 * arithmetic exception is `changePct` on two precomputed totals, which the panel already uses.
 */

import {
  changePct, currentRulesOption, findOption, formatRupees, formatSignedPct,
  type OptionRow, type OptionSelection,
} from "@/lib/pensionfisc";

export type OptionKey = keyof OptionSelection;

export interface StripDomain {
  readonly min: number;
  readonly max: number;
}

/** The lowest and highest lifetime cost across every exported combination, so the strip never rescales. */
export function costStripDomain(grid: readonly OptionRow[]): StripDomain {
  if (grid.length === 0) throw new Error("the option grid is empty");
  const totals = grid.map((row) => row.pv_total);
  return { min: Math.min(...totals), max: Math.max(...totals) };
}

/** Where a value sits on the strip, 0 at the minimum and 1 at the maximum. */
export function stripRatio(value: number, domain: StripDomain): number {
  const span = domain.max - domain.min;
  if (span <= 0) return 0;
  return Math.min(Math.max((value - domain.min) / span, 0), 1);
}

/** The largest change against current rules, in percent (absolute), over every row of the grid. */
export function maxAbsChangeVsCurrent(grid: readonly OptionRow[]): number {
  let largest = 0;
  for (const row of grid) {
    const reference = findOption(grid, currentRulesOption(row));
    if (!reference) continue;
    largest = Math.max(largest, Math.abs(changePct(row.pv_total, reference.pv_total)));
  }
  return largest;
}

export interface ChangeBar {
  /** Left edge of the bar as a percentage of the track; the zero line is at 50. */
  readonly left: number;
  /** Width of the bar as a percentage of the track. */
  readonly width: number;
}

const HALF_TRACK = 50;

/** A bar that grows from the centre line: left for a lower cost, right for a higher one, on a fixed ±maxAbs scale. */
export function changeBar(change: number, maxAbs: number): ChangeBar {
  if (!(maxAbs > 0)) return { left: HALF_TRACK, width: 0 };
  const width = Math.min(Math.abs(change) / maxAbs, 1) * HALF_TRACK;
  return { left: change < 0 ? HALF_TRACK - width : HALF_TRACK, width };
}

/** The option row that would be selected if one group switched to `value`; undefined when that is already selected. */
export function previewOption<K extends OptionKey>(
  grid: readonly OptionRow[], selection: OptionSelection, key: K, value: OptionSelection[K],
): OptionRow | undefined {
  if (selection[key] === value) return undefined;
  return findOption(grid, { ...selection, [key]: value });
}

/** "Preview: Rs11.6 m (−1.6% vs selected)". A different discount rate is not a change in cost, so no percentage is given. */
export function previewReadout(preview: OptionRow, selected: OptionRow, key: OptionKey): string {
  const value = formatRupees(preview.pv_total);
  if (key === "discount_rate") return `Preview: ${value} (different discount rate: not a change in cost)`;
  return `Preview: ${value} (${formatSignedPct(changePct(preview.pv_total, selected.pv_total))} vs selected)`;
}

/** The sentence the screen-reader live region speaks after a choice is committed. */
export function selectionSummary(row: OptionRow, vsCurrentPct: number, isCurrent: boolean): string {
  return `Lifetime cost ${formatRupees(row.pv_total)}. ${isCurrent ? "This is the current-rules option." : `${formatSignedPct(vsCurrentPct)} against the current rules.`}`;
}

export type PvPartKey = "lump" | "pension" | "restoration";

export interface PvPart {
  readonly key: PvPartKey;
  readonly label: string;
  readonly value: number;
  /** One line saying what the part is and how it is valued. */
  readonly meaning: string;
  /** The part as a percentage of the total, 0 to 100. */
  readonly sharePct: number;
}

export function shareOfTotal(part: number, total: number): number {
  return total > 0 ? (part / total) * 100 : 0;
}

/** The three present-value parts of one option row, with their meanings and shares of the total. */
export function pvParts(row: OptionRow, restorationYears: number): readonly PvPart[] {
  const share = (value: number) => shareOfTotal(value, row.pv_total);
  return [
    {
      key: "lump", label: "Lump sum at retirement", value: row.pv_lump_sum, sharePct: share(row.pv_lump_sum),
      meaning: "The lump sum paid at retirement, undiscounted.",
    },
    {
      key: "pension", label: "Pension for life (and widow)", value: row.pv_pension, sharePct: share(row.pv_pension),
      meaning: "The pension for life plus the widow’s pension, discounted to the retirement date at the chosen rate.",
    },
    {
      key: "restoration", label: `Commuted portion restored after ${restorationYears} years`, value: row.pv_restoration, sharePct: share(row.pv_restoration),
      meaning: `The commuted portion restored after ${restorationYears} years, discounted to the retirement date at the chosen rate.`,
    },
  ];
}
