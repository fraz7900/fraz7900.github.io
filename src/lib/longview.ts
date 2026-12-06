/**
 * Longview public demo data: types, validation and formatting.
 *
 * The numbers come from the Longview Python engine (the numerical source of truth), exported with
 * `uv run longview export-demo` and copied to src/content/longview-demo.json. This module never
 * recomputes a valuation; it only validates and presents the exported values.
 */

export const SUPPORTED_SCHEMA = 1;

export interface Citation {
  readonly id: string;
  readonly label: string;
  readonly concept: string;
  readonly section: string;
  readonly row_label: string;
  readonly period_start: string;
  readonly period_end: string;
  readonly value: number;
  readonly unit: string;
  readonly form: string;
  readonly accession: string;
  readonly filed: string;
  readonly document_url: string;
  readonly filing_index_url: string;
}

export interface BridgeComponent {
  readonly role: "fiscal_year" | "current_ytd" | "prior_ytd";
  readonly value: number;
  readonly citation_id: string;
}

export interface BridgeLine {
  readonly id: string;
  readonly label: string;
  readonly trailing: number;
  readonly components: readonly BridgeComponent[];
}

export interface ScenarioValue {
  readonly id: string;
  readonly label: string;
  readonly growth: number;
  readonly value_per_share: number;
  readonly terminal_value_share: number;
  readonly valuation_gap: number;
}

export interface Preset {
  readonly id: string;
  readonly label: string;
  readonly discount_rate: number;
  readonly terminal_growth: number;
  readonly explicit_years: number;
  readonly implied_growth: number;
  readonly scenarios: readonly ScenarioValue[];
}

export interface PortfolioAction {
  readonly id: string;
  readonly label: string;
  readonly status: string;
  readonly trades: readonly { readonly buy: string; readonly sell: string; readonly weight: number }[];
  readonly weights: Readonly<Record<string, number>>;
  readonly volatility: number;
  readonly tracking_error: number;
  readonly beta: number;
  readonly max_drawdown: number;
  readonly change_vs_no_action: Readonly<Record<"volatility" | "tracking_error" | "beta" | "max_drawdown", number>> | null;
}

export interface LongviewDemo {
  readonly schema_version: number;
  readonly issuer: { readonly name: string; readonly ticker: string; readonly cik: string };
  readonly dates: {
    readonly evidence_cutoff: string;
    readonly trailing_period_start: string;
    readonly trailing_period_end: string;
    readonly latest_filing: string;
  };
  readonly reference_price: {
    readonly value: number;
    readonly currency: string;
    readonly date: string | null;
    readonly date_status: "confirmed" | "unconfirmed";
  };
  readonly shares: { readonly value: number; readonly basis: string; readonly as_of: string; readonly citation_id: string };
  readonly cash_bridge: {
    readonly unit: string;
    readonly period_start: string;
    readonly period_end: string;
    readonly lines: readonly BridgeLine[];
    readonly raw_proxy: number;
    readonly adjusted_proxy: number;
    readonly selected_proxy: string;
  };
  readonly default_preset: string;
  readonly presets: readonly Preset[];
  readonly citations: readonly Citation[];
  readonly portfolio: {
    readonly synthetic: boolean;
    readonly label: string;
    readonly window: { readonly start: string; readonly end: string; readonly observations: number };
    readonly benchmark: string;
    readonly estimator: string;
    readonly assets: readonly { readonly id: string; readonly description: string }[];
    readonly actions: readonly PortfolioAction[];
  };
  readonly methodology: readonly { readonly title: string; readonly body: string }[];
  readonly limitations: readonly string[];
}

export type DemoResult = { readonly ok: true; readonly demo: LongviewDemo } | { readonly ok: false; readonly reason: string };

const SEC_PREFIX = "https://www.sec.gov/Archives/edgar/data/";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isFiniteNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);

const isText = (value: unknown): value is string => typeof value === "string" && value !== "";
const isIsoDate = (value: unknown): boolean => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
const isNonEmptyList = (value: unknown): boolean =>
  Array.isArray(value) && value.length > 0 && value.every((v) => isText(v) || isRecord(v));

/** The proxy and share basis this page labels; data on another basis would be mislabelled. */
export const PRESENTED_PROXY = "adjusted_proxy";
export const PRESENTED_SHARE_BASIS = "diluted_weighted_average_latest_quarter";
export const NO_ACTION_ID = "no-action";

type Check = (raw: Record<string, unknown>) => string | null;

const checkHeader: Check = (raw) => {
  if (raw.schema_version !== SUPPORTED_SCHEMA) {
    return `data schema ${String(raw.schema_version)} is not supported (expected ${SUPPORTED_SCHEMA})`;
  }
  const issuer = raw.issuer;
  if (!isRecord(issuer) || !isText(issuer.name) || !isText(issuer.ticker)) return "issuer is missing";
  const dates = raw.dates;
  const dateKeys = ["evidence_cutoff", "trailing_period_end", "latest_filing"];
  if (!isRecord(dates) || !dateKeys.every((k) => isIsoDate(dates[k]))) return "evidence dates are missing";
  const price = raw.reference_price;
  if (!isRecord(price) || !isFiniteNumber(price.value) || price.value <= 0 || !isText(price.currency)) {
    return "reference price is missing";
  }
  if (!isNonEmptyList(raw.methodology) || !isNonEmptyList(raw.limitations)) return "methodology or limitations are missing";
  return null;
};

const isCompleteScenario = (s: unknown): boolean =>
  isRecord(s) && ["growth", "value_per_share", "valuation_gap"].every((k) => isFiniteNumber(s[k]));

const checkPresets: Check = (raw) => {
  const presets = raw.presets;
  if (!Array.isArray(presets) || presets.length === 0) return "no valuation presets in the data";
  if (!presets.some((p) => isRecord(p) && p.id === raw.default_preset)) return "default preset is missing";
  for (const preset of presets) {
    if (!isRecord(preset) || !Array.isArray(preset.scenarios) || preset.scenarios.length === 0) return "a preset has no scenarios";
    const numbers = [preset.implied_growth, preset.discount_rate, preset.terminal_growth, preset.explicit_years];
    if (!numbers.every(isFiniteNumber)) return `preset ${String(preset.id)} is incomplete`;
    if (!preset.scenarios.every(isCompleteScenario)) return "a scenario value is missing";
  }
  return null;
};

const isCompleteCitation = (c: unknown): boolean =>
  isRecord(c) &&
  [c.id, c.row_label, c.section, c.form, c.accession, c.concept].every(isText) &&
  isFiniteNumber(c.value) &&
  ["period_start", "period_end", "filed"].every((k) => isIsoDate(c[k])) &&
  typeof c.document_url === "string" &&
  c.document_url.startsWith(SEC_PREFIX);

const checkBridgeLines = (lines: unknown[], ids: ReadonlySet<unknown>): string | null => {
  for (const line of lines) {
    if (!isRecord(line) || !isFiniteNumber(line.trailing) || !Array.isArray(line.components) || line.components.length === 0) {
      return "a cash-bridge line is incomplete";
    }
    if (!line.components.every((c) => isRecord(c) && ids.has(c.citation_id))) return "a cash-bridge citation does not resolve";
  }
  return null;
};

const checkEvidence: Check = (raw) => {
  const citations = raw.citations;
  if (!Array.isArray(citations) || citations.length === 0) return "no evidence citations in the data";
  if (!citations.every(isCompleteCitation)) return "a citation is incomplete or does not point to an SEC filing";
  const ids = new Set(citations.map((c: Record<string, unknown>) => c.id));
  const bridge = raw.cash_bridge;
  if (!isRecord(bridge) || !Array.isArray(bridge.lines) || bridge.lines.length === 0) return "cash bridge is missing";
  if (bridge.selected_proxy !== PRESENTED_PROXY || !isFiniteNumber(bridge.adjusted_proxy) || !isFiniteNumber(bridge.raw_proxy)) {
    return `the page presents the ${PRESENTED_PROXY} only`;
  }
  const lineProblem = checkBridgeLines(bridge.lines, ids);
  if (lineProblem !== null) return lineProblem;
  const shares = raw.shares;
  if (!isRecord(shares) || !isFiniteNumber(shares.value) || shares.basis !== PRESENTED_SHARE_BASIS) {
    return "share count is missing or on another basis";
  }
  return ids.has(shares.citation_id) ? null : "the share-count citation does not resolve";
};

const checkPortfolio: Check = (raw) => {
  const portfolio = raw.portfolio;
  if (!isRecord(portfolio) || portfolio.synthetic !== true || !Array.isArray(portfolio.actions)) {
    return "portfolio data must be present and marked synthetic";
  }
  if (!Array.isArray(portfolio.assets) || !isRecord(portfolio.window)) return "portfolio assets or window are missing";
  if (!portfolio.actions.every((a) => isRecord(a) && a.status === "ok")) return "a portfolio action failed in the engine";
  if (!portfolio.actions.some((a) => isRecord(a) && a.id === NO_ACTION_ID)) return "the no-action baseline is missing";
  return null;
};

/** Checks every field the page reads, so malformed data shows an explanation instead of crashing. */
function findProblem(raw: Record<string, unknown>): string | null {
  for (const check of [checkHeader, checkPresets, checkEvidence, checkPortfolio]) {
    const problem = check(raw);
    if (problem !== null) return problem;
  }
  return null;
}

export function parseLongviewDemo(raw: unknown): DemoResult {
  if (!isRecord(raw) || Object.keys(raw).length === 0) return { ok: false, reason: "the demo data is empty" };
  const problem = findProblem(raw);
  return problem === null ? { ok: true, demo: raw as unknown as LongviewDemo } : { ok: false, reason: problem };
}

export function findCitation(demo: LongviewDemo, id: string): Citation | undefined {
  return demo.citations.find((citation) => citation.id === id);
}

export function presetById(demo: LongviewDemo, id: string): Preset {
  return demo.presets.find((preset) => preset.id === id) ?? demo.presets[0];
}

const usdCents = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 });
const millions = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Per-share dollars, e.g. "$317.64". */
export function formatPerShare(value: number): string {
  return usdCents.format(value);
}

/** Whole-dollar amounts in millions, e.g. 195878000000 → "$195,878 million". */
export function formatUsdMillions(value: number): string {
  const formatted = `$${millions.format(Math.abs(value) / 1e6)} million`;
  return value < 0 ? `−${formatted}` : formatted;
}

/** Share counts in millions, e.g. 7446000000 → "7,446 million shares". */
export function formatShares(value: number): string {
  return `${millions.format(value / 1e6)} million shares`;
}

/** A fraction as a percentage with a fixed number of decimals, e.g. 0.2268 → "22.7%". */
export function formatPercent(value: number, decimals = 1): string {
  const text = `${(Math.abs(value) * 100).toFixed(decimals)}%`;
  return value < 0 ? `−${text}` : text;
}

/** A change in a fraction, in percentage points with an explicit sign, e.g. "+1.05 pp". */
export function formatPointChange(value: number, decimals = 2): string {
  const points = value * 100;
  if (Math.abs(points) < 0.5 * 10 ** -decimals) return `${(0).toFixed(decimals)} pp`;
  return `${points > 0 ? "+" : "−"}${Math.abs(points).toFixed(decimals)} pp`;
}

/** A signed plain-number change, e.g. "+0.08". */
export function formatSignedDecimal(value: number, decimals = 2): string {
  if (Math.abs(value) < 0.5 * 10 ** -decimals) return (0).toFixed(decimals);
  return `${value > 0 ? "+" : "−"}${Math.abs(value).toFixed(decimals)}`;
}

/** ISO date to "30 Sep 2026" without time-zone drift. */
export function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

/** ISO year-month to "Nov 2021". */
export function formatMonth(isoMonth: string): string {
  const [year, month] = isoMonth.split("-").map(Number);
  return `${MONTHS[month - 1]} ${year}`;
}

export const ROLE_LABEL: Record<BridgeComponent["role"], string> = {
  fiscal_year: "Fiscal year",
  current_ytd: "Current year-to-date",
  prior_ytd: "Prior year-to-date (subtracted)",
};
