import {
  NO_ACTION_ID,
  formatMonth,
  formatPercent,
  formatPointChange,
  formatSignedDecimal,
  type LongviewDemo,
  type PortfolioAction,
} from "@/lib/longview";

type Metric = "volatility" | "tracking_error" | "beta" | "max_drawdown";

const METRICS: readonly { key: Metric; label: string; isRatio: boolean }[] = [
  { key: "volatility", label: "Volatility (annualised)", isRatio: true },
  { key: "tracking_error", label: "Tracking error vs benchmark", isRatio: true },
  { key: "beta", label: "Beta to benchmark", isRatio: false },
  { key: "max_drawdown", label: "Largest peak-to-trough fall (size)", isRatio: true },
];

/** Drawdowns are stored as negative returns; show their size so "+" always means more risk. */
const shown = (action: PortfolioAction, key: Metric) =>
  key === "max_drawdown" ? Math.abs(action[key]) : action[key];

const value = (action: PortfolioAction, metric: (typeof METRICS)[number]) =>
  metric.isRatio ? formatPercent(shown(action, metric.key), 2) : shown(action, metric.key).toFixed(2);

function funding(action: PortfolioAction): string {
  if (action.trades.length === 0) return "Nothing bought or sold";
  return action.trades
    .map((t) => `Sells ${formatPercent(t.weight, 0)} of portfolio in ${t.sell} to buy ${t.buy}`)
    .join("; ");
}

function change(action: PortfolioAction, baseline: PortfolioAction, metric: (typeof METRICS)[number]): string {
  const delta = shown(action, metric.key) - shown(baseline, metric.key);
  return metric.isRatio ? formatPointChange(delta) : formatSignedDecimal(delta);
}

export function PortfolioComparison({ demo }: { demo: LongviewDemo }) {
  const { portfolio } = demo;
  // parseLongviewDemo guarantees every action is ok and the no-action baseline exists.
  const current = portfolio.actions.find((a) => a.id === NO_ACTION_ID) ?? portfolio.actions[0];
  const proposed = portfolio.actions.filter((a) => a !== current);
  const actions = [current, ...proposed];
  const assets = portfolio.assets;

  return (
    <div className="flex flex-col gap-4">
      <p className="flex flex-wrap items-center gap-3 text-sm text-muted">
        <span className="rounded-full border border-amber/70 px-2.5 py-0.5 font-mono text-xs text-amber">Synthetic data</span>
        {portfolio.label}. {formatMonth(portfolio.window.start)} to {formatMonth(portfolio.window.end)},{" "}
        {portfolio.window.observations} months. Benchmark: {portfolio.benchmark}.
      </p>
      <div role="region" aria-label="Portfolio comparison table, scrolls sideways on small screens" tabIndex={0} className="overflow-x-auto rounded-xl border border-line bg-card">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <caption className="sr-only">
            Synthetic portfolio before and after each action, with the change from taking no action
          </caption>
          <thead className="border-b border-line font-mono text-xs text-muted">
            <tr>
              <th scope="col" className="p-3 font-normal">Measure</th>
              {actions.map((action) => (
                <th key={action.id} scope="col" className="p-3 font-normal">{action.label}</th>
              ))}
              {proposed.map((action) => (
                <th key={`${action.id}-change`} scope="col" className="p-3 font-normal">Change: {action.label.toLowerCase()}</th>
              ))}
            </tr>
          </thead>
          <tbody className="tabular-nums">
            <tr className="border-b border-line">
              <th scope="row" className="p-3 font-normal text-muted">Funded by</th>
              {actions.map((action) => (
                <td key={action.id} className="p-3 text-ink">{funding(action)}</td>
              ))}
              {proposed.map((action) => <td key={`${action.id}-change`} className="p-3 text-muted">—</td>)}
            </tr>
            {assets.map((asset) => (
              <tr key={asset.id} className="border-b border-line">
                <th scope="row" className="p-3 font-normal text-muted">
                  <span className="font-mono text-xs text-ink">{asset.id}</span>
                  <span className="block text-xs">{asset.description}</span>
                </th>
                {actions.map((action) => (
                  <td key={action.id} className="p-3 font-mono text-ink">{formatPercent(action.weights[asset.id] ?? 0, 0)}</td>
                ))}
                {proposed.map((action) => (
                  <td key={`${action.id}-change`} className="p-3 font-mono text-ink">
                    {formatPointChange((action.weights[asset.id] ?? 0) - (current.weights[asset.id] ?? 0), 0)}
                  </td>
                ))}
              </tr>
            ))}
            {METRICS.map((metric) => (
              <tr key={metric.key} className="border-b border-line last:border-b-0">
                <th scope="row" className="p-3 font-normal text-muted">{metric.label}</th>
                {actions.map((action) => (
                  <td key={action.id} className="p-3 font-mono text-ink">{value(action, metric)}</td>
                ))}
                {proposed.map((action) => (
                  <td key={`${action.id}-change`} className="p-3 font-mono text-ink">{change(action, current, metric)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs leading-relaxed text-muted">
        {portfolio.estimator}. The technology holding is an invented stand-in, not Microsoft’s return history, so
        these figures say nothing about real performance. Overlap with fund holdings is not shown: no verified fund
        look-through data is in this export.
      </p>
    </div>
  );
}
