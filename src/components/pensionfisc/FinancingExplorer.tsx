"use client";

import { useId, useMemo, useState } from "react";
import { ChoiceGroup, type Choice } from "@/components/pensionfisc/ChoiceGroup";
import { ChartFrame } from "@/components/pensionfisc/chart/ChartFrame";
import { Crosshair, EndLabels, GridLines, LABEL_GAP_PCT, PLOT_GUTTERS, PlotSvg, XAxisLabels, YAxisLabels } from "@/components/pensionfisc/chart/PlotParts";
import { ReadoutPanel } from "@/components/pensionfisc/chart/ReadoutPanel";
import { LiveRegion, useLiveAnnounce } from "@/components/pensionfisc/chart/useLiveAnnounce";
import { useSharedYearLink } from "@/components/pensionfisc/chart/SharedYear";
import { useScrub } from "@/components/pensionfisc/chart/useScrub";
import { useTouchSeen } from "@/components/pensionfisc/chart/useTouchSeen";
import { dodgeLabels } from "@/lib/chartScrub";
import {
  fiscalYearLabel, findScenario, formatPct, formatRsBn, niceCeiling, pathFromPoints, scaleSeries, yearAt,
  type FinancingPanel, type FinancingScenario, type FinancingSelection,
  ILLUSTRATIVE_NOTE,
  type IncreaseMethod,
} from "@/lib/pensionfisc";
import {
  BAND_HIGH_GROWTH, BAND_LOW_GROWTH, FINANCING_MILESTONES, financingAnnouncement, financingReadout, gradedBandPaths, growthBand, isMilestone,
} from "@/lib/pensionfiscFinancing";
import { linkedNote } from "@/lib/pensionfiscShared";

const BOX = 100;
/** Opacity of each of the stacked band layers: the centre line sits under all of them, the 2% and 5% edges under one. */
const BAND_LAYER_OPACITY = 0.03;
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
const GROWTH: readonly Choice<number>[] = [
  { value: 0.02, label: "2% a year", hint: "low" },
  { value: 0.035, label: "3.5% a year", hint: "central, FY20–FY26 average" },
  { value: 0.05, label: "5% a year", hint: "high" },
];

interface Preview {
  readonly selection: FinancingSelection;
  readonly visible: boolean;
}

function percentOf(scenario: FinancingScenario): readonly number[] {
  return scenario.series.map((year) => year.pct_of_net_revenue);
}

export function FinancingExplorer({ panel }: { panel: FinancingPanel }) {
  const [selection, setSelection] = useState<FinancingSelection>(panel.defaults);
  const [preview, setPreview] = useState<Preview | null>(null);
  const name = useId();
  const { message, announce } = useLiveAnnounce(500);
  const touch = useTouchSeen();
  const scenario = findScenario(panel.grid, selection);
  const band = useMemo(() => growthBand(panel.grid, selection), [panel.grid, selection]);
  const count = scenario?.series.length ?? 0;
  const scrub = useScrub({ count, fallback: count - 1 });
  const linkedAt = useSharedYearLink(scenario?.series ?? [], scrub.active);
  // One fixed axis for the whole grid, so no radio change rescales the plot.
  const ceiling = useMemo(() => niceCeiling(Math.max(...panel.grid.flatMap(percentOf))), [panel.grid]);
  const ghostScenario = preview ? findScenario(panel.grid, preview.selection) : undefined;

  const geometry = useMemo(() => {
    if (!scenario || !band) return null;
    const scale = (s: FinancingScenario) => scaleSeries(percentOf(s), BOX, BOX, 0, ceiling);
    const main = scale(scenario);
    const low = scale(band.low).points;
    const high = scale(band.high).points;
    return { main, low, high, bandLayers: gradedBandPaths(main.points, low, high), line: pathFromPoints(main.points) };
  }, [scenario, band, ceiling]);
  const ghostPath = useMemo(
    () => (ghostScenario ? pathFromPoints(scaleSeries(percentOf(ghostScenario), BOX, BOX, 0, ceiling).points) : null),
    [ghostScenario, ceiling],
  );

  if (!scenario || !band || !geometry) {
    return <p role="status" className="text-sm text-muted">That combination is not in the exported grid.</p>;
  }

  const commit = <K extends keyof FinancingSelection>(key: K) => (value: FinancingSelection[K]) => {
    const next = { ...selection, [key]: value };
    setSelection(next);
    setPreview((current) => (current ? { ...current, visible: false } : current));
    const nextScenario = findScenario(panel.grid, next);
    if (nextScenario) announce(financingAnnouncement(nextScenario));
  };
  const previewOf = <K extends keyof FinancingSelection>(key: K) => (value: FinancingSelection[K] | null) => {
    setPreview((current) => (value === null ? (current ? { ...current, visible: false } : current) : { selection: { ...selection, [key]: value }, visible: true }));
  };

  const start = scenario.series[0];
  const end = scenario.series[scenario.series.length - 1];
  const readout = financingReadout(scenario, band, scrub.shown);
  const marked = scrub.pinned ?? scrub.active;
  const markedYear = marked === null ? null : scenario.series[marked]?.fiscal_year ?? null;
  const { main } = geometry;
  const shownPoint = main.points[scrub.shown];
  const lastIndex = count - 1;
  const [highY, selectedY, lowY] = dodgeLabels(
    [geometry.high[lastIndex].y, main.points[lastIndex].y, geometry.low[lastIndex].y], LABEL_GAP_PCT,
  );
  const ticks = [0, ceiling / 2, ceiling].map((tick) => ({ text: `${Number(tick.toFixed(2))}%`, y: main.y(tick) }));
  const canClear = scrub.pinned !== null || touch.touched;
  const clear = () => {
    scrub.clear();
    touch.resetTouched();
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex flex-col gap-5 lg:self-start">
        <ChoiceGroup legend="Indexation rule" choices={RULES} value={selection.indexation_rule} onChange={commit("indexation_rule")} onPreview={previewOf("indexation_rule")} />
        <ChoiceGroup legend="How increases accumulate" choices={METHODS} value={selection.increase_method} onChange={commit("increase_method")} onPreview={previewOf("increase_method")} />
        <ChoiceGroup legend="CPI inflation after FY27" choices={CPI} value={selection.long_run_cpi_pct} onChange={commit("long_run_cpi_pct")} onPreview={previewOf("long_run_cpi_pct")} />
        <ChoiceGroup legend="Growth of the pension stock beyond indexation" choices={GROWTH} value={selection.stock_growth} onChange={commit("stock_growth")} onPreview={previewOf("stock_growth")} />
        <div className="rounded-xl border border-line bg-card p-4">
          <h3 className="text-sm font-medium text-ink">Where the central growth rate comes from</h3>
          <table className="mt-2 w-full text-sm">
            <caption className="sr-only">Residual growth of the federal pension bill after indexation, from public actuals</caption>
            <thead className="font-mono text-xs uppercase tracking-wide text-muted">
              <tr>
                <th scope="col" className="py-1 text-left font-normal">Window</th>
                <th scope="col" className="py-1 text-right font-normal">Residual growth</th>
              </tr>
            </thead>
            <tbody>
              {panel.stock_growth_calibration.map((c) => (
                <tr key={`${c.start_fy}-${c.end_fy}`} className="border-t border-line">
                  <th scope="row" className="py-1 text-left font-normal text-ink">{fiscalYearLabel(c.start_fy)} to {fiscalYearLabel(c.end_fy)}</th>
                  <td className="py-1 text-right font-mono tabular-nums text-ink">{formatPct(c.stock_growth * 100, 2)} a year</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            Bill growth left after removing the effect of granted increases. The FY21 classification break and a provisional
            FY26 make these windows volatile, so the choices span 2% to 5%.
          </p>
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-5">
        <figure className="flex flex-col gap-4 rounded-xl border border-line bg-card p-4 sm:p-6">
          <LiveRegion message={message} />
          <p id={`${name}-t`} className="sr-only">Federal pension bill as a share of net federal revenue</p>
          <p id={`${name}-d`} className="sr-only">
            {formatPct(start.pct_of_net_revenue)} in {fiscalYearLabel(start.fiscal_year)} to {formatPct(end.pct_of_net_revenue)} in{" "}
            {fiscalYearLabel(end.fiscal_year)} in the selected scenario. Use the arrow keys to read each year; the shaded band spans 2% to 5% stock growth and fades toward its edges.
          </p>
          {readout && <ReadoutPanel title={readout.title} rows={readout.rows} note={readout.bandNote ?? undefined} linkedNote={linkedAt === null ? null : linkedNote(scenario.series[linkedAt].fiscal_year)} onClear={canClear ? clear : undefined} />}
          <div className={PLOT_GUTTERS} onPointerDownCapture={touch.onPointerDownCapture}>
            <ChartFrame
              label="Pension bill as a share of net federal revenue, by fiscal year" count={count} index={scrub.shown}
              valueText={readout?.valueText ?? ""} describedBy={`${name}-d`} heightClass="h-56 sm:h-64" surface={scrub.surfaceProps}
            >
              <PlotSvg>
                <GridLines ys={ticks.map((tick) => tick.y)} />
                <g data-testid="growth-band" className="fill-accent stroke-none" fillOpacity={BAND_LAYER_OPACITY}>
                  {geometry.bandLayers.map((d) => <path key={d} d={d} data-band-layer="" />)}
                </g>
                <path d={pathFromPoints(geometry.low)} fill="none" vectorEffect="non-scaling-stroke" strokeWidth="1" strokeDasharray="2 3" data-band-edge="low" className="stroke-muted" />
                <path d={pathFromPoints(geometry.high)} fill="none" vectorEffect="non-scaling-stroke" strokeWidth="1" strokeDasharray="2 3" data-band-edge="high" className="stroke-muted" />
                {ghostPath && (
                  <path
                    d={ghostPath} fill="none" vectorEffect="non-scaling-stroke" strokeWidth="1.5" strokeDasharray="6 4" data-ghost=""
                    className={`stroke-ink motion-safe:transition-opacity motion-safe:duration-150 ${preview?.visible ? "opacity-70" : "opacity-0"}`}
                  />
                )}
                <path d={geometry.line} fill="none" vectorEffect="non-scaling-stroke" strokeWidth="2.5" className="stroke-accent" />
              </PlotSvg>
              <YAxisLabels labels={ticks} />
              <XAxisLabels start={fiscalYearLabel(start.fiscal_year)} end={fiscalYearLabel(end.fiscal_year)} />
              <EndLabels
                labels={[
                  { text: `${BAND_HIGH_GROWTH * 100}% growth`, y: highY, className: "text-muted" },
                  { text: formatPct(end.pct_of_net_revenue), y: selectedY, className: "text-accent" },
                  { text: `${BAND_LOW_GROWTH * 100}% growth`, y: lowY, className: "text-muted" },
                ]}
              />
              <Crosshair shownX={shownPoint.x} pinnedX={scrub.pinned === null ? null : main.points[scrub.pinned].x} dotY={shownPoint.y} />
              {linkedAt !== null && <Crosshair passive shownX={main.points[linkedAt].x} pinnedX={null} dotY={main.points[linkedAt].y} />}
            </ChartFrame>
          </div>
          <figcaption className="text-xs leading-relaxed text-muted">
            Pension bill (defined benefit plus employer DC payments) as a share of net federal revenue:{" "}
            <span className="font-mono tabular-nums text-ink">{formatPct(start.pct_of_net_revenue)}</span> in {fiscalYearLabel(start.fiscal_year)}
            {" "}to <span className="font-mono tabular-nums text-ink">{formatPct(end.pct_of_net_revenue)}</span> in {fiscalYearLabel(end.fiscal_year)}.
            Solid teal line = selected scenario. The shaded band shows the spread between 2% and 5% stock growth with the same other choices;
            the dotted edges are the 2% and 5% cases. The shading fades with distance from the selected line only to keep that line readable;
            values near the line are not more likely, and the band is not a confidence interval. A dashed grey line previews a choice while the pointer is over it. Move along the chart or use
            the arrow keys to read a year; click or press Enter to pin it, Escape to clear. {ILLUSTRATIVE_NOTE}
          </figcaption>
        </figure>

        <div role="region" aria-label="Pension bill milestones" tabIndex={0} className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <caption className="mb-2 text-left text-sm font-medium text-ink">Milestones, selected scenario</caption>
          <thead className="font-mono text-xs uppercase tracking-wide text-muted">
            <tr>
              <th scope="col" className="py-1 pr-2 font-normal">Year</th>
              <th scope="col" className="py-1 pr-2 text-right font-normal">Pension bill</th>
              <th scope="col" className="py-1 pr-2 text-right font-normal">% net revenue</th>
              <th scope="col" className="py-1 pr-2 text-right font-normal">% GDP</th>
              <th scope="col" className="py-1 text-right font-normal">Real value*</th>
            </tr>
          </thead>
          <tbody>
            {FINANCING_MILESTONES.flatMap((fy) => {
              const row = yearAt(scenario.series, fy);
              return row ? [row] : [];
            }).map((row) => {
              const highlighted = markedYear !== null && markedYear === row.fiscal_year && isMilestone(markedYear, FINANCING_MILESTONES);
              return (
                <tr key={row.fiscal_year} aria-current={highlighted ? "true" : undefined} className={`border-t border-line ${highlighted ? "bg-accent-soft" : ""}`}>
                  <th scope="row" className="py-1.5 pr-2 font-normal text-ink">{fiscalYearLabel(row.fiscal_year)}</th>
                  <td className="py-1.5 pr-2 text-right font-mono tabular-nums text-ink">{formatRsBn(row.total_pkr_bn)}</td>
                  <td className="py-1.5 pr-2 text-right font-mono tabular-nums text-ink">{formatPct(row.pct_of_net_revenue)}</td>
                  <td className="py-1.5 pr-2 text-right font-mono tabular-nums text-ink">{formatPct(row.pct_of_gdp, 2)}</td>
                  <td className="py-1.5 text-right font-mono tabular-nums text-ink">{row.real_value_index.toFixed(2)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>
        <p className="text-xs leading-relaxed text-muted">
          *Real value of a pension drawn in FY27 (1.00), after CPI. Starting point: Rs{panel.jump_off.pension_bill_pkr_bn.toLocaleString("en-US")} bn
          for pensions in the FY27 budget against Rs{panel.jump_off.net_revenue_pkr_bn.toLocaleString("en-US")} bn net revenue ({panel.jump_off.source}).
          Net revenue is held at a constant share of GDP, which grows with IMF projections to FY31 and at 4.5% real after. This is a
          cash-flow scenario, not a forecast or a valuation; when increases add up rather than compound, the result partly
          reflects pensions losing real value, less so if the baseline is reviewed.
        </p>
      </div>
    </div>
  );
}
