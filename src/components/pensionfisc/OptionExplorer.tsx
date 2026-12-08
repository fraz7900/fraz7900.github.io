"use client";

import { useMemo, useState } from "react";
import { ChoiceGroup, type Choice } from "@/components/pensionfisc/ChoiceGroup";
import { ChangeAgainstCurrent, CostStrip } from "@/components/pensionfisc/OptionCostScale";
import { PvBreakdown } from "@/components/pensionfisc/PvBreakdown";
import {
  changePct, commutationCheck, currentRulesOption, findOption, formatPct, formatRupees, formatSignedPct,
  type OptionSelection, type OptionsPanel,
  ILLUSTRATIVE_NOTE,
  type IncreaseMethod,
} from "@/lib/pensionfisc";
import {
  costStripDomain, maxAbsChangeVsCurrent, previewOption, previewReadout, selectionSummary, type OptionKey,
} from "@/lib/pensionfiscOptions";

const COMMUTED: readonly Choice<number>[] = [
  { value: 0.35, label: "35% commuted", hint: "current rule" },
  { value: 0.25, label: "25% commuted", hint: "hypothetical option" },
];
const AVERAGING: readonly Choice<number>[] = [
  { value: 24, label: "24-month average", hint: "current rule" },
  { value: 36, label: "36-month average", hint: "hypothetical option" },
];
const RULES: readonly Choice<string>[] = [
  { value: "two_year_cpi", label: "Two-year average CPI", hint: "IMF-style rule" },
  { value: "scenario_80pct_three_year", label: "80% of three-year average CPI", hint: "scenario" },
];
const METHODS: readonly Choice<IncreaseMethod>[] = [
  { value: "baseline", label: "Increases add up", hint: "no baseline review" },
  { value: "baseline_review", label: "Add up, baseline reviewed every 3 years", hint: "an assumed reading of O.M. para (d)" },
  { value: "compounding", label: "Increases compound", hint: "upper bound" },
];
const CPI: readonly Choice<number>[] = [5, 7, 9].map((v) => ({ value: v, label: `${v}% a year` }));
const DISCOUNT: readonly Choice<number>[] = [0.08, 0.1, 0.12].map((v) => ({ value: v, label: formatPct(v * 100, 0) }));

function Stat({ label, value, caption }: { label: string; value: string; caption?: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-line bg-card p-4">
      <dt className="font-mono text-xs uppercase tracking-wide text-muted">{label}</dt>
      <dd className="font-display text-2xl font-semibold tabular-nums text-ink">{value}</dd>
      {caption && <dd className="text-xs leading-relaxed text-muted">{caption}</dd>}
    </div>
  );
}

interface Preview {
  readonly key: OptionKey;
  readonly value: OptionSelection[OptionKey];
}

export function OptionExplorer({ panel }: { panel: OptionsPanel }) {
  const [selection, setSelection] = useState<OptionSelection>(panel.defaults);
  const [preview, setPreview] = useState<Preview | null>(null);
  const domain = useMemo(() => costStripDomain(panel.grid), [panel.grid]);
  const maxAbsChange = useMemo(() => maxAbsChangeVsCurrent(panel.grid), [panel.grid]);
  const row = findOption(panel.grid, selection);
  const reference = findOption(panel.grid, currentRulesOption(selection));
  const check = commutationCheck(panel.grid, selection);
  const set = <K extends keyof OptionSelection>(key: K) => (value: OptionSelection[K]) =>
    setSelection((current) => ({ ...current, [key]: value }));
  const previewing = <K extends OptionKey>(key: K) => (value: OptionSelection[K] | null) =>
    setPreview(value === null ? null : { key, value });

  if (!row || !reference) {
    return <p role="status" className="text-sm text-muted">That combination is not in the exported grid.</p>;
  }
  const vsCurrent = changePct(row.pv_total, reference.pv_total);
  const isCurrent = row.commuted_share === 0.35 && row.averaging_months === 24;
  const retiree = panel.retiree;
  const previewRow = preview === null ? undefined : previewOption(panel.grid, selection, preview.key, preview.value);
  const previewText = preview !== null && previewRow ? previewReadout(previewRow, row, preview.key) : null;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex flex-col gap-5 lg:self-start [@media(min-width:1024px)_and_(min-height:760px)]:sticky [@media(min-width:1024px)_and_(min-height:760px)]:top-24">
        <ChoiceGroup legend="Commuted share" choices={COMMUTED} value={selection.commuted_share} onChange={set("commuted_share")} onPreview={previewing("commuted_share")} />
        <ChoiceGroup legend="Pay used for the pension" choices={AVERAGING} value={selection.averaging_months} onChange={set("averaging_months")} onPreview={previewing("averaging_months")} />
        <ChoiceGroup legend="Indexation rule" choices={RULES} value={selection.indexation_rule} onChange={set("indexation_rule")} onPreview={previewing("indexation_rule")} />
        <ChoiceGroup legend="How increases accumulate" choices={METHODS} value={selection.increase_method} onChange={set("increase_method")} onPreview={previewing("increase_method")} />
        <ChoiceGroup legend="CPI inflation from FY27" choices={CPI} value={selection.long_run_cpi_pct} onChange={set("long_run_cpi_pct")} onPreview={previewing("long_run_cpi_pct")} />
        <ChoiceGroup legend="Discount rate" choices={DISCOUNT} value={selection.discount_rate} onChange={set("discount_rate")} onPreview={previewing("discount_rate")} />
      </div>

      <div className="flex min-w-0 flex-col gap-5">
        <p className="text-sm leading-relaxed text-muted">
          One retiree: {retiree.description}, retiring on {retiree.retirement_date}. Pay and pension are monthly rupees at retirement; the lifetime cost is discounted to the retirement date.
        </p>
        <dl className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
          <Stat label="Pensionable pay" value={formatRupees(row.pensionable_pay)} caption={`Average of the last ${row.averaging_months} months, a month`} />
          <Stat label="Gross pension" value={formatRupees(row.gross_pension)} caption={`${formatPct(retiree.replacement_rate * 100, 0)} of pensionable pay at ${retiree.service_years} years, a month`} />
          <Stat label="Lump sum" value={formatRupees(row.lump_sum)} caption={`${formatPct(row.commuted_share * 100, 0)} commuted at the age-60 factor of ${retiree.commutation_factor.toFixed(2)}`} />
          <Stat label="Net monthly pension" value={formatRupees(row.net_pension)} caption="After commutation, before any increase" />
        </dl>

        <section className="flex flex-col gap-3 rounded-xl border border-line bg-card p-5">
          <p aria-live="polite" aria-atomic="true" className="sr-only">
            {selectionSummary(row, vsCurrent, isCurrent)}
          </p>
          <h3 className="text-sm font-medium text-ink">Lifetime cost of one retiree&rsquo;s pension, discounted to the retirement date at the chosen rate</h3>
          <p className="font-display text-3xl font-semibold tabular-nums text-ink">{formatRupees(row.pv_total)}</p>
          <p className="text-sm text-muted">
            {isCurrent
              ? "This is the current-rules option; the other choices set the baseline."
              : `${formatSignedPct(vsCurrent)} against the current rules (35% commuted, 24-month average) under the same other choices.`}
          </p>
          <ChangeAgainstCurrent changePct={vsCurrent} maxAbs={maxAbsChange} isCurrent={isCurrent} />
          <CostStrip
            domain={domain}
            selectedValue={row.pv_total}
            currentValue={reference.pv_total}
            previewValue={preview?.key === "discount_rate" ? null : (previewRow?.pv_total ?? null)}
            previewText={previewText}
          />
          <PvBreakdown row={row} restorationYears={retiree.restoration_years} />
          <p className="border-t border-line pt-3 text-sm text-muted">
            Not included: the unverified retained increases and the medical allowance, worth about{" "}
            <span className="font-mono tabular-nums text-ink">{formatRupees(row.pv_unverified_extra)}</span> more under the
            engine&rsquo;s current assumptions. {panel.unverified_items_note}
          </p>
        </section>

        <p className="text-xs leading-relaxed text-muted">{ILLUSTRATIVE_NOTE}</p>

        {check && (
          <section className="rounded-xl border border-amber/60 bg-card p-5">
            <h3 className="text-sm font-medium text-ink">Does a 25% commuted share cost less than 35%?</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Cutting the share to 25% changes the lifetime cost by{" "}
              <span className="font-mono tabular-nums text-ink">{formatSignedPct(check.verified_change_pct)}</span> on verified rules, and by{" "}
              <span className="font-mono tabular-nums text-ink">{formatSignedPct(check.with_unverified_change_pct)}</span> once retained
              increases and the medical allowance, which are paid on the net pension, are added. Which of the two applies depends on rules that
              are not yet verified. On verified rules alone the result stays within about two percent either way across the other
              choices on this page and changes sign, so treat it as about zero. No saving is claimed.
            </p>
          </section>
        )}
      </div>

      <p aria-hidden="true" className="sticky bottom-3 z-10 rounded-lg border border-line-strong bg-card/95 px-4 py-2 text-sm text-ink shadow-lg backdrop-blur lg:hidden">
        {previewText !== null ? (
          <span className="italic">{previewText}</span>
        ) : (
          <>
            Lifetime cost <span className="font-mono tabular-nums">{formatRupees(row.pv_total)}</span>
            {!isCurrent && <span className="text-muted"> · {formatSignedPct(vsCurrent)} vs current rules</span>}
          </>
        )}
      </p>
    </div>
  );
}
