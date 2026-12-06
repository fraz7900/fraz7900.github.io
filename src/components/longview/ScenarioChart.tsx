import { formatPercent, formatPerShare, type ScenarioValue } from "@/lib/longview";

interface ScenarioChartProps {
  readonly scenarios: readonly ScenarioValue[];
  readonly price: number;
  readonly years: number;
  readonly headingId: string;
}

/** Headroom so the longest bar and the reference marker never touch the edge. */
const SCALE_HEADROOM = 1.12;

function gapText(gap: number): string {
  if (Math.abs(gap) < 0.0005) return "equal to the reference price";
  return `${formatPercent(Math.abs(gap))} ${gap < 0 ? "below" : "above"} the reference price`;
}

/**
 * Three horizontal bars (value per share per scenario) with an amber reference-price marker.
 * Values are printed as text beside each bar, so nothing depends on reading the bar length or colour.
 */
export function ScenarioChart({ scenarios, price, years, headingId }: ScenarioChartProps) {
  const max = Math.max(price, ...scenarios.map((s) => s.value_per_share)) * SCALE_HEADROOM;
  const percent = (value: number) => `${((value / max) * 100).toFixed(2)}%`;

  return (
    <figure aria-labelledby={headingId} className="rounded-xl border border-line bg-card p-5 sm:p-6">
      <ul className="flex flex-col gap-5">
        {scenarios.map((scenario) => {
          const isBase = scenario.id === "base";
          return (
            <li key={scenario.id} className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <span className="text-sm text-ink">
                  <span className={isBase ? "font-semibold text-accent" : "font-medium"}>{scenario.label}</span>
                  <span className="text-muted"> · {formatPercent(scenario.growth, 0)} a year for {years} years</span>
                </span>
                <span className="font-mono text-sm tabular-nums text-ink">
                  {formatPerShare(scenario.value_per_share)}
                  <span className="sr-only"> per share, {gapText(scenario.valuation_gap)}</span>
                </span>
              </div>
              <div aria-hidden="true" className="relative h-3 rounded-sm bg-paper">
                <div
                  className={`h-full rounded-sm ${isBase ? "bg-accent" : "bg-line-strong"}`}
                  style={{ width: percent(scenario.value_per_share) }}
                />
                <div className="absolute -inset-y-1 w-0.5 bg-amber" style={{ left: percent(price) }} />
              </div>
              <p aria-hidden="true" className="font-mono text-xs text-muted">
                {gapText(scenario.valuation_gap)}
              </p>
            </li>
          );
        })}
      </ul>
      <figcaption className="mt-5 flex items-center gap-2 border-t border-line pt-4 text-xs text-muted">
        <span aria-hidden="true" className="inline-block h-3 w-0.5 bg-amber" />
        <span>
          Amber marker: reference price {formatPerShare(price)}. Bars show value per share; the base case is
          teal. Scenarios are hypothetical paths, not probabilities.
        </span>
      </figcaption>
    </figure>
  );
}
