/**
 * Pure helpers for the indexation panel's linked views: the fiscal-year readout, the month readout and the
 * value-axis ticks. They select and format precomputed values only.
 */

import { fiscalYearOfMonth, monthRangeForFiscalYear, type MonthRange } from "@/lib/chartScrub";
import {
  changePct, fiscalYearLabel, formatMonth, formatPct, formatPoints, formatSignedPct,
  type IndexationYear, type RealValuePoint,
} from "@/lib/pensionfisc";

const TICK_STEP = 5;
const BASE_INDEX = 100;
const MONTHS_IN_YEAR = 12;
const JULY = 7;

/** Axis ticks every 5 index points, from a data-derived floor up to 100. */
export function realValueTicks(path: readonly RealValuePoint[]): readonly number[] {
  const floor = Math.floor(Math.min(...path.map((p) => p.real_index)) / TICK_STEP) * TICK_STEP;
  return Array.from({ length: Math.round((BASE_INDEX - floor) / TICK_STEP) + 1 }, (_, i) => floor + i * TICK_STEP);
}

/** "Granted −3.2 pp below the rule". Describes the grant against the rule, never who gained or lost. */
export function gapSentence(gapPp: number): string {
  if (gapPp === 0) return "Granted equal to the rule";
  return `Granted ${formatPoints(gapPp)} ${gapPp < 0 ? "below" : "above"} the rule`;
}

export interface IncreaseReadout {
  readonly title: string;
  readonly granted: string;
  readonly rule: string;
  /** "n/a" when the scenario rule needs a year of data the export does not have. */
  readonly scenarioRule: string;
  readonly gap: string;
  readonly sentence: string;
}

export function increaseReadout(year: IndexationYear): IncreaseReadout {
  return {
    title: `${fiscalYearLabel(year.fiscal_year)} · granted against the rule`,
    granted: formatPct(year.granted_pct),
    rule: formatPct(year.rule_pct),
    scenarioRule: year.scenario_rule_pct === null ? "n/a" : formatPct(year.scenario_rule_pct),
    gap: formatPoints(year.gap_pp),
    sentence: gapSentence(year.gap_pp),
  };
}

export function fiscalYearAtIndex(path: readonly RealValuePoint[], index: number): number | null {
  const point = path[index];
  return point === undefined ? null : fiscalYearOfMonth(point.year, point.month);
}

export interface MonthReadout {
  readonly title: string;
  readonly month: string;
  readonly index: string;
  readonly fiscalYear: string;
  /** The sentence a screen reader speaks as the slider value. */
  readonly valueText: string;
}

export function monthReadout(path: readonly RealValuePoint[], index: number): MonthReadout | null {
  const point = path[index];
  if (point === undefined) return null;
  const month = formatMonth(point.year, point.month);
  const fiscalYear = fiscalYearLabel(fiscalYearOfMonth(point.year, point.month));
  const value = point.real_index.toFixed(1);
  return { title: month, month, index: value, fiscalYear, valueText: `${month}: real value index ${value}, ${fiscalYear}` };
}

export interface FiscalYearReadout {
  readonly title: string;
  readonly range: MonthRange;
  readonly startLabel: string;
  readonly start: string;
  readonly endLabel: string;
  readonly end: string;
  readonly change: string;
  /** Index of the July point, the month the increase lands, or null if the year has none in the data. */
  readonly julyIndex: number | null;
  /** "data to Sep 2026" when the fiscal year is not complete in the data, otherwise null. */
  readonly partialNote: string | null;
}

export function fiscalYearReadout(path: readonly RealValuePoint[], fiscalYear: number): FiscalYearReadout | null {
  const range = monthRangeForFiscalYear(path, fiscalYear);
  if (range === null) return null;
  const first = path[range.first];
  const last = path[range.last];
  const firstLabel = formatMonth(first.year, first.month);
  const lastLabel = formatMonth(last.year, last.month);
  const complete = range.last - range.first + 1 >= MONTHS_IN_YEAR;
  const julyOffset = path.slice(range.first, range.last + 1).findIndex((p) => p.month === JULY);
  return {
    title: `${fiscalYearLabel(fiscalYear)} · ${firstLabel} to ${lastLabel}`,
    range,
    startLabel: `Index in ${firstLabel}`,
    start: first.real_index.toFixed(1),
    endLabel: `Index in ${lastLabel}`,
    end: last.real_index.toFixed(1),
    change: formatSignedPct(changePct(last.real_index, first.real_index)),
    julyIndex: julyOffset === -1 ? null : range.first + julyOffset,
    partialNote: complete ? null : `data to ${lastLabel}`,
  };
}
