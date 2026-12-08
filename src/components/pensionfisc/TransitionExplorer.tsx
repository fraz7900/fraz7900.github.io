"use client";

import { useId, useMemo, useState } from "react";
import { ChoiceGroup } from "./ChoiceGroup";
import { ChartFrame } from "./chart/ChartFrame";
import { Crosshair, EndLabels, GridLines, LABEL_GAP_PCT, PLOT_GUTTERS, PlotSvg, XAxisLabels, YAxisLabels } from "./chart/PlotParts";
import { ReadoutPanel } from "./chart/ReadoutPanel";
import { LiveRegion, useLiveAnnounce } from "./chart/useLiveAnnounce";
import { useSharedYearLink } from "./chart/SharedYear";
import { useScrub } from "./chart/useScrub";
import { useTouchSeen } from "./chart/useTouchSeen";
import { dodgeLabels } from "@/lib/chartScrub";
import {
  fiscalYearLabel, formatPct, formatRsBn, milestones, niceCeiling, pathFromPoints, scaleSeries, transitionLabels,
  type TransitionPanel, type TransitionYear,
  ILLUSTRATIVE_NOTE,
} from "@/lib/pensionfisc";
import { TRANSITION_MILESTONES, isMilestone, transitionAnnouncement, transitionReadout } from "@/lib/pensionfiscFinancing";
import { linkedNote } from "@/lib/pensionfiscShared";

const BOX = 100;

const LABELS: Readonly<Record<string, string>> = {
  central: "Central case",
  "career_years=28": "Shorter careers (28 years)",
  "career_years=38": "Longer careers (38 years)",
  "other_exit_rate=0.0": "No other exits",
  "other_exit_rate=0.02": "Other exits 2% a year",
  "excluding Railways and Post": "Excluding Railways and Post",
};

function labelFor(key: string): string {
  return LABELS[key] ?? key;
}

function scaledRows(series: readonly TransitionYear[], ceiling: number) {
  return scaleSeries(series.map((r) => r.employer_contribution_pkr_bn), BOX, BOX, 0, ceiling);
}

interface Preview {
  readonly key: string;
  readonly visible: boolean;
}

export function TransitionExplorer({ panel }: { panel: TransitionPanel }) {
  const keys = transitionLabels(panel);
  const [selected, setSelected] = useState(keys[0]);
  const [preview, setPreview] = useState<Preview | null>(null);
  const name = useId();
  const { message, announce } = useLiveAnnounce(500);
  const touch = useTouchSeen();
  const central = panel.scenarios.central;
  const rows = panel.scenarios[selected] ?? central;
  const count = rows.length;
  const scrub = useScrub({ count, fallback: count - 1 });
  const linkedAt = useSharedYearLink(rows, scrub.active);
  // One shared scale so switching scenarios moves the line against a fixed frame.
  const ceiling = useMemo(
    () => niceCeiling(Math.max(...Object.values(panel.scenarios).flatMap((r) => r.map((y) => y.employer_contribution_pkr_bn)))),
    [panel.scenarios],
  );
  const previewRows = preview ? panel.scenarios[preview.key] : undefined;

  const selectedScale = useMemo(() => scaledRows(rows, ceiling), [rows, ceiling]);
  const centralScale = useMemo(() => scaledRows(central, ceiling), [central, ceiling]);
  const centralPath = useMemo(() => pathFromPoints(centralScale.points), [centralScale]);
  const linePath = useMemo(() => pathFromPoints(selectedScale.points), [selectedScale]);
  const previewPath = useMemo(() => (previewRows ? pathFromPoints(scaledRows(previewRows, ceiling).points) : null), [previewRows, ceiling]);

  const commit = (key: string) => {
    setSelected(key);
    setPreview((current) => (current ? { ...current, visible: false } : current));
    announce(transitionAnnouncement(labelFor(key), panel.scenarios[key] ?? central));
  };
  const previewOf = (key: string | null) => {
    setPreview((current) => (key === null ? (current ? { ...current, visible: false } : current) : { key, visible: true }));
  };

  const { points, y } = selectedScale;
  const first = rows[0];
  const last = rows[rows.length - 1];
  const readout = transitionReadout(rows, central, scrub.shown);
  const rowsAt = milestones(rows, TRANSITION_MILESTONES);
  const marked = scrub.active ?? scrub.pinned;
  const markedYear = marked === null ? null : rows[marked]?.fiscal_year ?? null;
  const shownPoint = points[scrub.shown];
  const showCentral = selected !== "central";
  const centralEndY = centralScale.points[central.length - 1].y;
  const [selectedLabelY, centralLabelY] = dodgeLabels([points[points.length - 1].y, centralEndY], LABEL_GAP_PCT);
  const ticks = [0, ceiling / 2, ceiling].map((tick) => ({ text: String(Number(tick.toFixed(2))), y: y(tick) }));
  const canClear = scrub.pinned !== null || touch.touched;
  const clear = () => {
    scrub.clear();
    touch.resetTouched();
  };
  const ghostClass = "motion-safe:transition-opacity motion-safe:duration-150";

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-4">
        <ChoiceGroup legend="Scenario" choices={keys.map((key) => ({ value: key, label: labelFor(key) }))} value={selected} onChange={commit} onPreview={previewOf} />
        <figure className="flex flex-col gap-4 rounded-xl border border-line bg-card p-4 sm:p-6">
          <LiveRegion message={message} />
          <p id={`${name}-t`} className="sr-only">Employer defined-contribution payments by fiscal year</p>
          <p id={`${name}-d`} className="sr-only">
            {labelFor(selected)}: {formatRsBn(first.employer_contribution_pkr_bn)} in {fiscalYearLabel(first.fiscal_year)}
            {" "}rising to {formatRsBn(last.employer_contribution_pkr_bn)} in {fiscalYearLabel(last.fiscal_year)}. Use the arrow keys to read each year against the central case.
          </p>
          {readout && <ReadoutPanel title={readout.title} rows={readout.rows} linkedNote={linkedAt === null ? null : linkedNote(rows[linkedAt].fiscal_year)} onClear={canClear ? clear : undefined} />}
          <div className={PLOT_GUTTERS} onPointerDownCapture={touch.onPointerDownCapture}>
            <ChartFrame
              label="Employer defined-contribution payments by fiscal year, Rs bn" count={count} index={scrub.shown}
              valueText={readout?.valueText ?? ""} describedBy={`${name}-d`} heightClass="h-56 sm:h-64" surface={scrub.surfaceProps}
            >
              <PlotSvg>
                <GridLines ys={ticks.map((tick) => tick.y)} />
                <path
                  d={centralPath} fill="none" vectorEffect="non-scaling-stroke" strokeWidth="1.5" strokeDasharray="4 4" data-ghost="central"
                  className={`stroke-muted ${ghostClass} ${showCentral ? "opacity-60" : "opacity-0"}`}
                />
                {previewPath && (
                  <path
                    d={previewPath} fill="none" vectorEffect="non-scaling-stroke" strokeWidth="1.5" strokeDasharray="6 4" data-ghost="preview"
                    className={`stroke-ink ${ghostClass} ${preview?.visible ? "opacity-70" : "opacity-0"}`}
                  />
                )}
                <path d={linePath} fill="none" vectorEffect="non-scaling-stroke" strokeWidth="2.5" className="stroke-accent" />
              </PlotSvg>
              <YAxisLabels labels={ticks} />
              <XAxisLabels start={fiscalYearLabel(first.fiscal_year)} end={fiscalYearLabel(last.fiscal_year)} />
              <EndLabels
                labels={[
                  { text: formatRsBn(last.employer_contribution_pkr_bn), y: selectedLabelY, className: "text-accent" },
                  ...(showCentral ? [{ text: "Central", y: centralLabelY, className: "text-muted" }] : []),
                ]}
              />
              <Crosshair shownX={shownPoint.x} pinnedX={scrub.pinned === null ? null : points[scrub.pinned].x} dotY={shownPoint.y} />
              {linkedAt !== null && <Crosshair passive shownX={points[linkedAt].x} pinnedX={null} dotY={points[linkedAt].y} />}
            </ChartFrame>
          </div>
          <figcaption className="text-xs leading-relaxed text-muted">
            {labelFor(selected)}: employer payments grow from{" "}
            <span className="font-mono tabular-nums text-ink">{formatRsBn(first.employer_contribution_pkr_bn)}</span> in{" "}
            {fiscalYearLabel(first.fiscal_year)} to{" "}
            <span className="font-mono tabular-nums text-ink">{formatRsBn(last.employer_contribution_pkr_bn)}</span> in{" "}
            {fiscalYearLabel(last.fiscal_year)}, at a {formatPct(panel.employer_rate * 100, 0)} employer rate, in rupees at 2026 pay scales (not inflated)
            and a flat headcount. The vertical scale (Rs bn a year) is fixed across scenarios. The faint dashed line is the central case; a
            brighter dashed line previews a scenario while the pointer is over it. Move along the chart or use the arrow keys to read a year;
            click or press Enter to pin it, Escape to clear. {ILLUSTRATIVE_NOTE}
          </figcaption>
        </figure>
      </div>
      <div className="flex flex-col gap-3">
        <div role="region" aria-label="Employer payment milestones" tabIndex={0} className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <caption className="mb-2 text-left text-sm font-medium text-ink">Milestones, {labelFor(selected).toLowerCase()}</caption>
          <thead className="font-mono text-xs uppercase tracking-wide text-muted">
            <tr>
              <th scope="col" className="py-1 pr-2 font-normal">Year</th>
              <th scope="col" className="py-1 pr-2 text-right font-normal">Employer pays</th>
              <th scope="col" className="py-1 pr-2 text-right font-normal">% of pay bill</th>
              <th scope="col" className="py-1 text-right font-normal">% of FY27 DB budget</th>
            </tr>
          </thead>
          <tbody>
            {rowsAt.map((row) => {
              const highlighted = markedYear === row.fiscal_year && isMilestone(row.fiscal_year, TRANSITION_MILESTONES);
              return (
                <tr key={row.fiscal_year} aria-current={highlighted ? "true" : undefined} className={`border-t border-line ${highlighted ? "bg-accent-soft" : ""}`}>
                  <th scope="row" className="py-1.5 pr-2 font-normal text-ink">{fiscalYearLabel(row.fiscal_year)}</th>
                  <td className="py-1.5 pr-2 text-right font-mono tabular-nums text-ink">{formatRsBn(row.employer_contribution_pkr_bn)}</td>
                  <td className="py-1.5 pr-2 text-right font-mono tabular-nums text-ink">{formatPct(row.contribution_share_of_pay_bill * 100, 2)}</td>
                  <td className="py-1.5 text-right font-mono tabular-nums text-ink">{formatPct(row.pct_of_fy27_civil_db_budget, 1)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>
        <p className="text-xs leading-relaxed text-muted">
          The central case has {Math.round(central[0].members).toLocaleString("en-US")} members in FY25. The percentage of the FY27 civil defined-benefit budget uses Rs
          {panel.civil_db_budget_fy27_pkr_bn.toLocaleString("en-US")} bn (Budget in Brief 2026-27). Headcount basis: {panel.workforce_basis}.
        </p>
      </div>
    </div>
  );
}
