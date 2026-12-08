/** Pure helpers for the year marker shared between the Financing and Transition charts. */
import { fiscalYearLabel } from "@/lib/pensionfisc";

interface DatedRow {
  readonly fiscal_year: number;
}

/** The fiscal year at an index, or null when nothing is active or the index is outside the series. */
export function fiscalYearAtIndex(series: readonly DatedRow[], index: number | null): number | null {
  if (index === null) return null;
  return series[index]?.fiscal_year ?? null;
}

/** The index of a fiscal year in a series, or null when it is not covered (or no year is shared). */
export function indexOfFiscalYear(series: readonly DatedRow[], fiscalYear: number | null): number | null {
  if (fiscalYear === null) return null;
  const index = series.findIndex((row) => row.fiscal_year === fiscalYear);
  return index === -1 ? null : index;
}

/** Where a linked marker goes: the index to mark, or null when this chart is scrubbing itself or the year is out of range. */
export function linkedIndex(series: readonly DatedRow[], sharedFiscalYear: number | null, ownActive: number | null): number | null {
  if (ownActive !== null) return null;
  return indexOfFiscalYear(series, sharedFiscalYear);
}

/** The one-line note shown in the readout area while a marker is linked. */
export function linkedNote(fiscalYear: number): string {
  return `Linked to ${fiscalYearLabel(fiscalYear)} from the other chart`;
}
