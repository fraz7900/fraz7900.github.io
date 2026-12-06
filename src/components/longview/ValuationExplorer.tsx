"use client";

import { useId, useState } from "react";
import { EvidenceLink } from "@/components/longview/EvidenceLink";
import { ScenarioChart } from "@/components/longview/ScenarioChart";
import { SectionLabel } from "@/components/SectionLabel";
import { formatDate, formatPercent, formatPerShare, formatShares, formatUsdMillions, type Preset } from "@/lib/longview";

interface ValuationExplorerProps {
  readonly presets: readonly Preset[];
  readonly defaultPresetId: string;
  readonly price: number;
  /** Server-rendered caption for the price date (carries the publish-blocking marker if unconfirmed). */
  readonly priceDate: React.ReactNode;
  readonly adjustedProxy: number;
  readonly shares: number;
  readonly trailingEnd: string;
  /** Evidence disclosures for every line of the cash-flow proxy. */
  readonly proxyEvidenceIds: readonly string[];
  readonly sharesEvidenceId: string;
  /** Server-rendered evidence panel for the right-hand column. */
  readonly evidence: React.ReactNode;
}

function Metric({ label, value, caption }: { label: string; value: string; caption: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-line bg-card p-4">
      <dt className="font-mono text-xs uppercase tracking-wide text-muted">{label}</dt>
      <dd className="font-display text-3xl font-semibold tabular-nums text-ink">{value}</dd>
      <dd className="text-xs leading-relaxed text-muted">{caption}</dd>
    </div>
  );
}

function changedFrom(current: number, reference: number): string | null {
  return Math.abs(current - reference) < 1e-12 ? null : `changed from ${formatPercent(reference)}`;
}

export function ValuationExplorer(props: ValuationExplorerProps) {
  const { presets, defaultPresetId, price } = props;
  const reference = presets.find((p) => p.id === defaultPresetId) ?? presets[0];
  const [presetId, setPresetId] = useState(reference.id);
  const preset = presets.find((p) => p.id === presetId) ?? reference;
  const base = preset.scenarios.find((s) => s.id === "base") ?? preset.scenarios[0];
  const name = useId();
  const assumptionRows = [
    { label: "Discount rate", value: formatPercent(preset.discount_rate), change: changedFrom(preset.discount_rate, reference.discount_rate) },
    { label: "Terminal growth", value: formatPercent(preset.terminal_growth), change: changedFrom(preset.terminal_growth, reference.terminal_growth) },
    { label: "Explicit years", value: String(preset.explicit_years), change: null },
  ];

  return (
    <div className="flex flex-col gap-10">
      <section aria-labelledby="overview-heading" className="flex flex-col gap-4">
        <h2 id="overview-heading" className="sr-only">Overview</h2>
        <dl className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Metric label="Reference close" value={formatPerShare(price)} caption={props.priceDate} />
          <Metric
            label="Base scenario value"
            value={formatPerShare(base.value_per_share)}
            caption={`Per share, ${formatPercent(base.growth, 0)} a year for ${preset.explicit_years} years (${preset.label.toLowerCase()} assumptions)`}
          />
          <Metric
            label="Price-implied growth"
            value={formatPercent(preset.implied_growth)}
            caption={`Annual cash-flow growth for ${preset.explicit_years} years that the reference price implies, at a ${formatPercent(preset.discount_rate)} discount rate and ${formatPercent(preset.terminal_growth)} terminal growth`}
          />
          <Metric
            label="Adjusted cash-flow proxy"
            value={formatUsdMillions(props.adjustedProxy)}
            caption={
              <>
                Trailing twelve months to {formatDate(props.trailingEnd)} ·{" "}
                <EvidenceLink targets={props.proxyEvidenceIds}>see the four SEC lines</EvidenceLink>
              </>
            }
          />
        </dl>
        <p aria-live="polite" className="text-sm text-muted">
          Showing {preset.label.toLowerCase()} assumptions: base value {formatPerShare(base.value_per_share)} per share;
          the reference price implies {formatPercent(preset.implied_growth)} annual growth.
        </p>
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <section aria-labelledby="valuation-heading" className="flex min-w-0 flex-col gap-5">
          <SectionLabel index="01">valuation</SectionLabel>
          <h2 id="valuation-heading" className="font-display text-2xl font-semibold text-ink">
            What the price assumes
          </h2>
          <ScenarioChart scenarios={preset.scenarios} price={price} years={preset.explicit_years} headingId="valuation-heading" />

          <fieldset className="flex flex-col gap-3">
            <legend className="mb-2 text-sm font-medium text-ink">Assumption preset</legend>
            <div className="flex flex-wrap gap-2">
              {presets.map((option) => (
                <label
                  key={option.id}
                  className="flex cursor-pointer items-center gap-2 rounded-lg border border-line bg-card px-3 py-2 text-sm text-ink has-[:checked]:border-accent has-[:checked]:bg-accent-soft has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent"
                >
                  <input
                    type="radio"
                    name={name}
                    value={option.id}
                    checked={option.id === preset.id}
                    onChange={() => setPresetId(option.id)}
                    className="accent-accent"
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="rounded-xl border border-line bg-card p-4">
            <h3 className="mb-3 text-sm font-medium text-ink">Assumptions in use</h3>
            <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2 text-sm">
              {assumptionRows.map((row) => (
                <div key={row.label} className="contents">
                  <dt className="text-muted">{row.label}</dt>
                  <dd className="text-right font-mono tabular-nums text-ink">
                    {row.value}
                    {row.change && <span className="ml-2 font-sans text-xs text-amber">{row.change}</span>}
                  </dd>
                </div>
              ))}
              <dt className="text-muted">Cash-flow base</dt>
              <dd className="text-right font-mono tabular-nums text-ink">
                <EvidenceLink targets={props.proxyEvidenceIds}>{formatUsdMillions(props.adjustedProxy)}</EvidenceLink>
              </dd>
              <dt className="text-muted">Shares</dt>
              <dd className="text-right font-mono tabular-nums text-ink">
                <EvidenceLink targets={[props.sharesEvidenceId]}>{formatShares(props.shares)}</EvidenceLink>
              </dd>
            </dl>
          </div>

          <p className="text-xs leading-relaxed text-muted">
            The gap is the difference between a scenario’s value and the reference price. It is not a projected return:
            it ignores dividends, the time to any re-rating, and costs.
          </p>
        </section>

        <section aria-labelledby="evidence-heading" className="flex min-w-0 flex-col gap-5">
          <SectionLabel index="02">evidence</SectionLabel>
          <h2 id="evidence-heading" className="font-display text-2xl font-semibold text-ink">
            SEC filing evidence
          </h2>
          {props.evidence}
        </section>
      </div>
    </div>
  );
}
