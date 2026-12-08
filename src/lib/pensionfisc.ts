/**
 * pensionfisc public demo: types, validation and presentation helpers.
 *
 * The numbers come from the pensionfisc Python engine (public sources only), exported with
 * `python scripts/export_site_data.py` and copied to src/content/pensionfisc-demo.json. This module never
 * recomputes a pension cost; it only validates, selects and formats the exported values.
 */

export const SUPPORTED_SCHEMA = 2;

export interface IndexationYear {
  readonly fiscal_year: number;
  readonly granted_pct: number;
  readonly rule_pct: number;
  readonly gap_pp: number;
  readonly three_year_average_cpi_pct: number | null;
  readonly scenario_rule_pct: number | null;
}

export interface RealValuePoint {
  readonly year: number;
  readonly month: number;
  readonly nominal_index: number;
  readonly cpi_index: number;
  readonly real_index: number;
}

export interface BaselineExample {
  readonly fiscal_year: number;
  readonly headline_pct: number;
  /** The headline increase as a share of the pension actually being drawn, in percent. */
  readonly share_of_pension_drawn_pct: number;
}

export interface IndexationPanel {
  readonly scenario_rule_label: string;
  readonly scenario_share: number;
  readonly baseline_example: BaselineExample;
  readonly years: readonly IndexationYear[];
  readonly real_value_path: readonly RealValuePoint[];
}

export interface TransitionYear {
  readonly fiscal_year: number;
  readonly members: number;
  readonly employer_contribution_pkr_bn: number;
  readonly contribution_share_of_pay_bill: number;
  readonly pct_of_fy27_civil_db_budget: number;
}

export interface TransitionPanel {
  readonly employer_rate: number;
  readonly civil_db_budget_fy27_pkr_bn: number;
  readonly workforce_basis: string;
  readonly scenarios: Readonly<Record<string, readonly TransitionYear[]>>;
}

/** How July increases accumulate: on a fixed baseline, on a baseline reviewed every three years, or compounding. */
export type IncreaseMethod = "baseline" | "baseline_review" | "compounding";
export const INCREASE_METHODS: readonly IncreaseMethod[] = ["baseline", "baseline_review", "compounding"];

export interface OptionRow {
  readonly commuted_share: number;
  readonly averaging_months: number;
  readonly indexation_rule: string;
  readonly long_run_cpi_pct: number;
  readonly increase_method: IncreaseMethod;
  readonly discount_rate: number;
  readonly pensionable_pay: number;
  readonly gross_pension: number;
  readonly net_pension: number;
  readonly lump_sum: number;
  readonly pv_lump_sum: number;
  readonly pv_pension: number;
  readonly pv_restoration: number;
  readonly pv_total: number;
  readonly pv_unverified_extra: number;
  readonly pv_total_with_unverified_items: number;
}

export type OptionSelection = Pick<
  OptionRow,
  "commuted_share" | "averaging_months" | "indexation_rule" | "long_run_cpi_pct" | "increase_method" | "discount_rate"
>;

export interface OptionsPanel {
  readonly retiree: {
    readonly description: string;
    readonly retirement_date: string;
    readonly service_years: number;
    readonly married_share: number;
    readonly life_expectancy_at_birth: number;
    readonly replacement_rate: number;
    readonly commutation_factor: number;
    readonly restoration_years: number;
  };
  readonly defaults: OptionSelection;
  readonly unverified_items_note: string;
  readonly grid: readonly OptionRow[];
}

export interface FinancingYear {
  readonly fiscal_year: number;
  readonly total_pkr_bn: number;
  readonly pct_of_net_revenue: number;
  readonly pct_of_gdp: number;
  readonly real_value_index: number;
}

export interface FinancingScenario {
  readonly indexation_rule: string;
  readonly long_run_cpi_pct: number;
  readonly increase_method: IncreaseMethod;
  readonly stock_growth: number;
  readonly series: readonly FinancingYear[];
}

export type FinancingSelection = Pick<
  FinancingScenario,
  "indexation_rule" | "long_run_cpi_pct" | "increase_method" | "stock_growth"
>;

export interface FinancingPanel {
  readonly first_fy: number;
  readonly last_fy: number;
  readonly jump_off: {
    readonly fiscal_year: number;
    readonly pension_bill_pkr_bn: number;
    readonly net_revenue_pkr_bn: number;
    readonly source: string;
  };
  readonly baseline_level_fy27: number;
  readonly stock_growth_calibration: readonly {
    readonly start_fy: number;
    readonly end_fy: number;
    readonly stock_growth: number;
  }[];
  readonly defaults: FinancingSelection;
  readonly grid: readonly FinancingScenario[];
}

export interface PensionfiscDemo {
  readonly schema: number;
  readonly status: string;
  readonly indexation: IndexationPanel;
  readonly transition: TransitionPanel;
  readonly options: OptionsPanel;
  readonly financing: FinancingPanel;
}

export type DemoResult = { readonly ok: true; readonly demo: PensionfiscDemo } | { readonly ok: false; readonly reason: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function allFinite(row: unknown, keys: readonly string[], nullable: readonly string[] = []): boolean {
  if (!isRecord(row)) return false;
  return keys.every((key) => {
    const value = row[key];
    if (value === null) return nullable.includes(key);
    return typeof value === "number" && Number.isFinite(value);
  });
}

const INDEXATION_KEYS = ["fiscal_year", "granted_pct", "rule_pct", "gap_pp", "three_year_average_cpi_pct", "scenario_rule_pct"];
const REAL_KEYS = ["year", "month", "nominal_index", "cpi_index", "real_index"];
const TRANSITION_KEYS = [
  "fiscal_year", "members", "employer_contribution_pkr_bn", "contribution_share_of_pay_bill", "pct_of_fy27_civil_db_budget",
];
const OPTION_NUMERIC = [
  "commuted_share", "averaging_months", "long_run_cpi_pct", "discount_rate", "pensionable_pay", "gross_pension",
  "net_pension", "lump_sum", "pv_lump_sum", "pv_pension", "pv_restoration", "pv_total", "pv_unverified_extra",
  "pv_total_with_unverified_items",
];
const FINANCING_YEAR_KEYS = ["fiscal_year", "total_pkr_bn", "pct_of_net_revenue", "pct_of_gdp", "real_value_index"];
const OPTION_KEYS = ["commuted_share", "averaging_months", "indexation_rule", "long_run_cpi_pct", "increase_method", "discount_rate"];
const FINANCING_KEYS = ["indexation_rule", "long_run_cpi_pct", "increase_method", "stock_growth"];
/** Grid values the components look up by name, so they must exist. */
const REQUIRED_COMMUTED = [0.25, 0.35];
const REQUIRED_AVERAGING = [24, 36];
const REQUIRED_STOCK_GROWTH = [0.02, 0.05];

function isIncreaseMethod(value: unknown): value is IncreaseMethod {
  return INCREASE_METHODS.some((m) => m === value);
}

function sameSelection(row: unknown, selection: unknown, keys: readonly string[]): boolean {
  if (!isRecord(row) || !isRecord(selection)) return false;
  return keys.every((key) => selection[key] !== undefined && row[key] === selection[key]);
}

function ascending(values: readonly unknown[]): boolean {
  return values.every((v, i) => typeof v === "number" && (i === 0 || v > (values[i - 1] as number)));
}

/** The grid is a full factorial: one row per combination of the distinct values of each option. */
function isFullFactorial(rows: readonly Record<string, unknown>[], keys: readonly string[]): boolean {
  const distinct = keys.map((key) => new Set(rows.map((row) => row[key])).size);
  const expected = distinct.reduce((product, n) => product * n, 1);
  const seen = new Set(rows.map((row) => keys.map((key) => String(row[key])).join("|")));
  return seen.size === rows.length && rows.length === expected;
}

function hasAll(rows: readonly Record<string, unknown>[], key: string, required: readonly (number | string)[]): boolean {
  return required.every((value) => rows.some((row) => row[key] === value));
}

function indexationProblem(indexation: unknown): string | null {
  if (!isRecord(indexation) || !Array.isArray(indexation.years) || indexation.years.length === 0) return "no indexation years";
  if (typeof indexation.scenario_rule_label !== "string" || typeof indexation.scenario_share !== "number") return "scenario rule is not described";
  if (!allFinite(indexation.baseline_example, ["fiscal_year", "headline_pct", "share_of_pension_drawn_pct"])) return "baseline example is missing";
  if (!indexation.years.every((row) => allFinite(row, INDEXATION_KEYS, ["three_year_average_cpi_pct", "scenario_rule_pct"]))) {
    return "an indexation row has a missing or non-numeric value";
  }
  if (!Array.isArray(indexation.real_value_path) || indexation.real_value_path.length < 2) return "no real-value path";
  if (!indexation.real_value_path.every((row) => allFinite(row, REAL_KEYS))) return "a real-value point is not numeric";
  return null;
}

function transitionProblem(transition: unknown): string | null {
  if (!isRecord(transition) || !isRecord(transition.scenarios) || !Array.isArray(transition.scenarios.central)) {
    return "no central transition scenario";
  }
  if (!allFinite(transition, ["employer_rate", "civil_db_budget_fy27_pkr_bn"]) || typeof transition.workforce_basis !== "string") {
    return "transition anchors are missing";
  }
  for (const [label, rows] of Object.entries(transition.scenarios)) {
    const usable = Array.isArray(rows) && rows.length >= 2 && rows.every((row) => allFinite(row, TRANSITION_KEYS));
    if (!usable || !ascending(rows.map((row: Record<string, unknown>) => row.fiscal_year))) return `transition scenario "${label}" is malformed`;
    if (!rows.some((row: Record<string, unknown>) => (row.employer_contribution_pkr_bn as number) > 0)) return `transition scenario "${label}" has no payments`;
  }
  return null;
}

function optionsProblem(options: unknown): string | null {
  if (!isRecord(options) || !Array.isArray(options.grid) || options.grid.length === 0) return "no option grid";
  const grid = options.grid as Record<string, unknown>[];
  const wellFormed = grid.every(
    (row) => allFinite(row, OPTION_NUMERIC) && isIncreaseMethod(row.increase_method) && typeof row.indexation_rule === "string" && (row.pv_total as number) > 0,
  );
  if (!wellFormed) return "an option row is malformed";
  const retiree = options.retiree;
  const retireeOk = isRecord(retiree) && typeof retiree.description === "string" && typeof retiree.retirement_date === "string" &&
    allFinite(retiree, ["service_years", "married_share", "life_expectancy_at_birth", "replacement_rate", "commutation_factor", "restoration_years"]);
  if (!retireeOk || typeof options.unverified_items_note !== "string") return "option notes are missing";
  if (!isFullFactorial(grid, OPTION_KEYS)) return "the option grid is not a full set of combinations";
  if (!hasAll(grid, "increase_method", INCREASE_METHODS)) return "the option grid lacks one of the three increase methods";
  if (!hasAll(grid, "commuted_share", REQUIRED_COMMUTED) || !hasAll(grid, "averaging_months", REQUIRED_AVERAGING)) {
    return "the option grid lacks the 25%/35% or 24/36-month values";
  }
  if (!grid.some((row) => sameSelection(row, options.defaults, OPTION_KEYS))) return "the default option is not in the grid";
  return null;
}

function financingProblem(financing: unknown): string | null {
  if (!isRecord(financing) || !Array.isArray(financing.grid) || financing.grid.length === 0) return "no financing grid";
  const grid = financing.grid as Record<string, unknown>[];
  for (const scenario of grid) {
    const series = scenario.series;
    if (!Array.isArray(series) || series.length < 2) return "a financing scenario has no series";
    if (!series.every((row) => allFinite(row, FINANCING_YEAR_KEYS))) return "a financing year is not numeric";
    if (!ascending(series.map((row: Record<string, unknown>) => row.fiscal_year))) return "financing years are not in order";
    if (!series.some((row: Record<string, unknown>) => (row.pct_of_net_revenue as number) > 0)) return "a financing scenario has no positive share";
    const typed = isIncreaseMethod(scenario.increase_method) && typeof scenario.indexation_rule === "string" &&
      typeof scenario.stock_growth === "number" && typeof scenario.long_run_cpi_pct === "number";
    if (!typed) return "a financing scenario is malformed";
  }
  if (!isFullFactorial(grid, FINANCING_KEYS)) return "the financing grid is not a full set of combinations";
  if (!hasAll(grid, "stock_growth", REQUIRED_STOCK_GROWTH)) return "the financing grid lacks the 2% and 5% stock growth";
  if (!hasAll(grid, "increase_method", INCREASE_METHODS)) return "the financing grid lacks one of the three increase methods";
  if (!grid.some((s) => sameSelection(s, financing.defaults, FINANCING_KEYS))) return "the default scenario is not in the grid";
  const jump = financing.jump_off;
  if (!isRecord(jump) || !allFinite(jump, ["fiscal_year", "pension_bill_pkr_bn", "net_revenue_pkr_bn"]) || typeof jump.source !== "string") {
    return "financing anchors are missing";
  }
  const calibration = financing.stock_growth_calibration;
  if (!Array.isArray(calibration) || !calibration.every((row) => allFinite(row, ["start_fy", "end_fy", "stock_growth"]))) {
    return "the stock-growth calibration is malformed";
  }
  return null;
}

function findProblem(raw: Record<string, unknown>): string | null {
  if (raw.schema !== SUPPORTED_SCHEMA) return `unsupported schema ${String(raw.schema)}`;
  if (typeof raw.status !== "string" || raw.status === "") return "missing status statement";
  return indexationProblem(raw.indexation) ?? transitionProblem(raw.transition) ?? optionsProblem(raw.options) ?? financingProblem(raw.financing);
}

export function parsePensionfiscDemo(raw: unknown): DemoResult {
  if (!isRecord(raw) || Object.keys(raw).length === 0) return { ok: false, reason: "the demo data is empty" };
  const problem = findProblem(raw);
  return problem === null ? { ok: true, demo: raw as unknown as PensionfiscDemo } : { ok: false, reason: problem };
}

/** Closing line for every panel caption, so a screenshot carries its own caveat. */
export const ILLUSTRATIVE_NOTE = "Illustrative scenario tool built from public data; not an official estimate.";

const MINUS = "\u2212";

/** Prefixes a true minus sign when the value rounds to something non-zero and negative. */
function signed(value: number, decimals: number, body: string): string {
  return value < 0 && Number(Math.abs(value).toFixed(decimals)) !== 0 ? `${MINUS}${body}` : body;
}

/** A percentage already in percent units, e.g. 17.5 → "17.5%", with a true minus sign. */
export function formatPct(value: number, decimals = 1): string {
  return signed(value, decimals, `${Math.abs(value).toFixed(decimals)}%`);
}

/** A signed gap in percentage points, e.g. -3.17 → "−3.2 pp", 1.23 → "+1.2 pp". */
export function formatPoints(value: number, decimals = 1): string {
  const abs = Math.abs(value).toFixed(decimals);
  if (Number(abs) === 0) return `${abs} pp`;
  return `${value < 0 ? MINUS : "+"}${abs} pp`;
}

/** Rupees in billions, e.g. 1.698 → "Rs1.70 bn"; large values drop the decimals and gain separators. */
export function formatRsBn(value: number): string {
  const decimals = Math.abs(value) >= 100 ? 0 : Math.abs(value) >= 10 ? 1 : 2;
  const body = `Rs${Math.abs(value).toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })} bn`;
  return signed(value, decimals, body);
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatMonth(year: number, month: number): string {
  const name = MONTHS[month - 1];
  if (name === undefined) throw new RangeError(`month must be 1-12, got ${month}`);
  return `${name} ${year}`;
}

/** Pakistan's fiscal year is named by the year it ends: 2027 → "FY27". */
export function fiscalYearLabel(fiscalYear: number): string {
  return `FY${String(fiscalYear % 100).padStart(2, "0")}`;
}

export interface Point {
  readonly x: number;
  readonly y: number;
}

/**
 * Maps values to SVG coordinates (y grows downward). The domain always includes `floor` and `ceiling` when
 * given, so a line can sit on a meaningful baseline. `y` maps any value on the same scale.
 */
export function scaleSeries(
  values: readonly number[], width: number, height: number, floor?: number, ceiling?: number,
): { readonly points: readonly Point[]; readonly min: number; readonly max: number; readonly y: (value: number) => number } {
  if (values.length < 2) throw new Error("a series needs at least two values");
  const lo = floor === undefined ? Math.min(...values) : Math.min(floor, ...values);
  const hi = ceiling === undefined ? Math.max(...values) : Math.max(ceiling, ...values);
  const span = hi - lo || 1;
  const y = (value: number) => height - ((value - lo) / span) * height;
  const points = values.map((value, i) => ({ x: (i / (values.length - 1)) * width, y: y(value) }));
  return { points, min: lo, max: hi, y };
}

export function pathFromPoints(points: readonly Point[]): string {
  return points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(" ");
}

/** The transition rows at the given fiscal years (missing years are skipped). */
export function milestones(rows: readonly TransitionYear[], fiscalYears: readonly number[]): readonly TransitionYear[] {
  return fiscalYears.flatMap((fy) => rows.filter((row) => row.fiscal_year === fy));
}

export function transitionLabels(panel: TransitionPanel): readonly string[] {
  return ["central", ...Object.keys(panel.scenarios).filter((label) => label !== "central")];
}

export interface IndexationSummary {
  readonly below: readonly number[];
  readonly above: readonly number[];
  readonly total: number;
}

/** Fiscal years where the granted increase fell below / rose above the two-year CPI rule. */
export function summarizeIndexation(years: readonly IndexationYear[]): IndexationSummary {
  return {
    below: years.filter((y) => y.gap_pp < 0).map((y) => y.fiscal_year),
    above: years.filter((y) => y.gap_pp > 0).map((y) => y.fiscal_year),
    total: years.length,
  };
}

export interface RealValueChange {
  readonly from: RealValuePoint;
  readonly to: RealValuePoint;
  /** Change in the real value between the two points, in percent. */
  readonly change_pct: number;
}

export function realValueChange(path: readonly RealValuePoint[]): RealValueChange {
  const from = path[0];
  const to = path[path.length - 1];
  return { from, to, change_pct: (to.real_index / from.real_index - 1) * 100 };
}

const CEILING_STEPS = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10] as const;

/** The smallest step (1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8 or 10) × 10^n at or above the value, for an axis maximum. */
export function niceCeiling(value: number): number {
  if (!(value > 0)) throw new Error("value must be positive");
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const step = CEILING_STEPS.find((m) => m * magnitude >= value * (1 - 1e-12)) ?? 10;
  return step * magnitude;
}

export function findOption(grid: readonly OptionRow[], selection: OptionSelection): OptionRow | undefined {
  return grid.find(
    (row) =>
      row.commuted_share === selection.commuted_share &&
      row.averaging_months === selection.averaging_months &&
      row.indexation_rule === selection.indexation_rule &&
      row.long_run_cpi_pct === selection.long_run_cpi_pct &&
      row.increase_method === selection.increase_method &&
      row.discount_rate === selection.discount_rate,
  );
}

export function findScenario(grid: readonly FinancingScenario[], selection: FinancingSelection): FinancingScenario | undefined {
  return grid.find(
    (s) =>
      s.indexation_rule === selection.indexation_rule &&
      s.long_run_cpi_pct === selection.long_run_cpi_pct &&
      s.increase_method === selection.increase_method &&
      s.stock_growth === selection.stock_growth,
  );
}

/** The option set the current rules describe: 35% commuted, 24-month average, with the other choices unchanged. */
export const CURRENT_RULES = { commuted_share: 0.35, averaging_months: 24 } as const;

export function currentRulesOption(selection: OptionSelection): OptionSelection {
  return { ...selection, ...CURRENT_RULES };
}

/** Change of a value against a reference, in percent (positive = costs more). */
export function changePct(value: number, reference: number): number {
  return (value / reference - 1) * 100;
}

export interface CommutationCheck {
  /** 25% against 35% commuted, same other choices, verified rules only. */
  readonly verified_change_pct: number;
  /** The same comparison once retained increases and the medical allowance are added. */
  readonly with_unverified_change_pct: number;
}

/** Whether cutting the commuted share from 35% to 25% raises or lowers the cost, on both bases. */
export function commutationCheck(grid: readonly OptionRow[], selection: OptionSelection): CommutationCheck | null {
  const low = findOption(grid, { ...selection, commuted_share: 0.25 });
  const high = findOption(grid, { ...selection, commuted_share: 0.35 });
  if (!low || !high) return null;
  return {
    verified_change_pct: changePct(low.pv_total, high.pv_total),
    with_unverified_change_pct: changePct(low.pv_total_with_unverified_items, high.pv_total_with_unverified_items),
  };
}

/** Distinct values of one numeric option in ascending order. */
export function distinctValues(grid: readonly OptionRow[], key: "long_run_cpi_pct" | "discount_rate" | "commuted_share" | "averaging_months"): readonly number[] {
  return [...new Set(grid.map((row) => row[key]))].sort((a, b) => a - b);
}

export function yearAt(series: readonly FinancingYear[], fiscalYear: number): FinancingYear | undefined {
  return series.find((row) => row.fiscal_year === fiscalYear);
}

const rupees = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** Rupees: monthly amounts in full ("Rs70,513"), larger sums in millions ("Rs11.6 m"). */
export function formatRupees(value: number): string {
  const abs = Math.abs(value);
  const body = Math.round(abs) >= 1e6 || abs >= 999_950 ? `Rs${(abs / 1e6).toFixed(1)} m` : `Rs${rupees.format(abs)}`;
  return signed(value, abs >= 999_950 ? 1 : 0, body);
}

/** A signed percentage change, e.g. -2.7 → "−2.7%", 3.1 → "+3.1%". */
export function formatSignedPct(value: number, decimals = 1): string {
  const abs = Math.abs(value).toFixed(decimals);
  if (Number(abs) === 0) return `${abs}%`;
  return `${value < 0 ? MINUS : "+"}${abs}%`;
}
