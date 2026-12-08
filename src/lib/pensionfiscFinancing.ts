/**
 * Pure helpers for the Financing and Transition chart readouts. Every number shown comes from the exported
 * scenarios (selected, never recomputed) and uses the same precision as the milestone tables.
 */
import {
  fiscalYearLabel, findScenario, formatPct, formatRsBn, pathFromPoints,
  type FinancingScenario, type FinancingSelection, type FinancingYear, type Point, type TransitionYear,
} from "@/lib/pensionfisc";

export const BAND_LOW_GROWTH = 0.02;
export const BAND_HIGH_GROWTH = 0.05;

/** Fiscal years that have a row in the milestone tables. */
export const FINANCING_MILESTONES = [2027, 2037, 2047] as const;
export const TRANSITION_MILESTONES = [2027, 2030, 2035, 2045, 2057] as const;

export const BILL_LABEL = "Pension bill incl. employer DC payments";

export interface ReadoutLine {
  readonly label: string;
  readonly value: string;
}

export interface GrowthBand {
  readonly low: FinancingScenario;
  readonly high: FinancingScenario;
}

/** The 2% and 5% stock-growth scenarios with the same other choices, or null if the grid lacks either. */
export function growthBand(grid: readonly FinancingScenario[], selection: FinancingSelection): GrowthBand | null {
  const low = findScenario(grid, { ...selection, stock_growth: BAND_LOW_GROWTH });
  const high = findScenario(grid, { ...selection, stock_growth: BAND_HIGH_GROWTH });
  return low && high ? { low, high } : null;
}

/** A closed SVG path for the area between two lines that share their x positions. */
export function bandPath(upper: readonly Point[], lower: readonly Point[]): string {
  const back = [...lower].reverse().map((p) => `L${p.x.toFixed(2)} ${p.y.toFixed(2)}`);
  return `${pathFromPoints(upper)} ${back.join(" ")} Z`;
}

/** How many nested layers make the graded band; each adds a little opacity, so shading is densest on the selected line. */
export const BAND_LAYERS = 8;

/**
 * Nested closed paths for a band that fades toward its edges. Layer k spans the fraction k/layers of the distance
 * from the selected line to each edge, so the first path is the narrowest and the last reaches the 2% and 5% lines.
 * Stacking them with a low fill opacity makes the shading densest on the selected line and faintest at the edges,
 * which keeps the band from reading as a hard "inside / outside" boundary.
 */
export function gradedBandPaths(
  selected: readonly Point[], low: readonly Point[], high: readonly Point[], layers: number = BAND_LAYERS,
): readonly string[] {
  return Array.from({ length: layers }, (_, k) => {
    const share = (layers - k) / layers;
    const toward = (edge: number, mid: number) => mid + (edge - mid) * share;
    const upper = selected.map((p, i) => ({ x: p.x, y: toward(Math.min(low[i].y, high[i].y, p.y), p.y) }));
    const lower = selected.map((p, i) => ({ x: p.x, y: toward(Math.max(low[i].y, high[i].y, p.y), p.y) }));
    return bandPath(upper, lower);
  }).reverse();
}

export interface BandRange {
  readonly min: number;
  readonly max: number;
}

/** Spread of the share of net revenue across the band's two scenarios at one index. */
export function bandRangeAt(band: GrowthBand, index: number): BandRange | null {
  const a = band.low.series[index]?.pct_of_net_revenue;
  const b = band.high.series[index]?.pct_of_net_revenue;
  if (a === undefined || b === undefined) return null;
  return { min: Math.min(a, b), max: Math.max(a, b) };
}

/** "2%–5% stock growth: 7.4–7.6% of revenue" (the same precision as the table). Not a likelihood range. */
export function bandSentence(range: BandRange): string {
  const lo = formatPct(range.min);
  const hi = formatPct(range.max);
  const body = lo === hi ? hi : `${lo.replace("%", "")}–${hi}`;
  return `2%–5% stock growth: ${body} of revenue`;
}

export interface FinancingReadout {
  readonly title: string;
  readonly rows: readonly ReadoutLine[];
  readonly bandNote: string | null;
  /** One sentence for the slider's aria-valuetext. */
  readonly valueText: string;
}

function financingRows(year: FinancingYear): readonly ReadoutLine[] {
  return [
    { label: "Year", value: fiscalYearLabel(year.fiscal_year) },
    { label: BILL_LABEL, value: formatRsBn(year.total_pkr_bn) },
    { label: "% of net revenue", value: formatPct(year.pct_of_net_revenue) },
    { label: "% of GDP", value: formatPct(year.pct_of_gdp, 2) },
    { label: "Real value of an FY27 pension", value: year.real_value_index.toFixed(2) },
  ];
}

export function financingReadout(scenario: FinancingScenario, band: GrowthBand | null, index: number): FinancingReadout | null {
  const year = scenario.series[index];
  if (!year) return null;
  const range = band ? bandRangeAt(band, index) : null;
  const bandNote = range ? bandSentence(range) : null;
  const rows = financingRows(year);
  const spoken = `${year.pct_of_net_revenue.toFixed(1)} percent of net revenue; bill ${Math.round(year.total_pkr_bn).toLocaleString("en-US")} billion rupees; ${year.pct_of_gdp.toFixed(2)} percent of GDP; real value of an FY27 pension ${year.real_value_index.toFixed(2)}`;
  return {
    title: `${fiscalYearLabel(year.fiscal_year)} · scenario`,
    rows,
    bandNote,
    valueText: `${fiscalYearLabel(year.fiscal_year)}: ${spoken}.`,
  };
}

/** Whether a fiscal year has a milestone table row. */
export function isMilestone(fiscalYear: number, milestoneYears: readonly number[]): boolean {
  return milestoneYears.includes(fiscalYear);
}

/** What a screen reader hears after a radio change in Financing. */
export function financingAnnouncement(scenario: FinancingScenario): string {
  const first = scenario.series[0];
  const last = scenario.series[scenario.series.length - 1];
  return `Pension bill ${formatPct(first.pct_of_net_revenue)} of net revenue in ${fiscalYearLabel(first.fiscal_year)}, ${formatPct(last.pct_of_net_revenue)} in ${fiscalYearLabel(last.fiscal_year)}.`;
}

export interface TransitionReadout {
  readonly title: string;
  readonly rows: readonly ReadoutLine[];
  readonly valueText: string;
}

const SAME_AS_CENTRAL_BN = 0.005;

/** "Rs3.40 bn more than central case", "Rs3.40 bn less than central case" or "Same as central case". */
export function centralDifference(selected: number, central: number): string {
  const diff = selected - central;
  if (Math.abs(diff) < SAME_AS_CENTRAL_BN) return "Same as central case";
  return `${formatRsBn(Math.abs(diff))} ${diff > 0 ? "more" : "less"} than central case`;
}

/** Readout for one fiscal year of a transition scenario against the central case (matched by fiscal year). */
export function transitionReadout(
  rows: readonly TransitionYear[], centralRows: readonly TransitionYear[], index: number,
): TransitionReadout | null {
  const row = rows[index];
  const central = row && centralRows.find((r) => r.fiscal_year === row.fiscal_year);
  if (!row || !central) return null;
  const lines: readonly ReadoutLine[] = [
    { label: "Selected scenario", value: formatRsBn(row.employer_contribution_pkr_bn) },
    { label: "Central case", value: formatRsBn(central.employer_contribution_pkr_bn) },
    { label: "Against central case", value: centralDifference(row.employer_contribution_pkr_bn, central.employer_contribution_pkr_bn) },
    { label: "% of pay bill", value: formatPct(row.contribution_share_of_pay_bill * 100, 2) },
  ];
  const label = fiscalYearLabel(row.fiscal_year);
  return {
    title: `${label} · scenario (2026 pay scales)`,
    rows: lines,
    valueText: `${label} scenario at 2026 pay scales: employer payments ${lines[0].value}; central case ${lines[1].value}; ${lines[2].value}; ${lines[3].value} of the pay bill.`,
  };
}

/** What a screen reader hears after a radio change in Transition. */
export function transitionAnnouncement(label: string, rows: readonly TransitionYear[]): string {
  const first = rows[0];
  const last = rows[rows.length - 1];
  return `${label}: ${formatRsBn(first.employer_contribution_pkr_bn)} in ${fiscalYearLabel(first.fiscal_year)}, ${formatRsBn(last.employer_contribution_pkr_bn)} in ${fiscalYearLabel(last.fiscal_year)}.`;
}
