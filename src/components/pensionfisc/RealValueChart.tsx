"use client";

import { useMemo } from "react";
import { ChartFrame } from "@/components/pensionfisc/chart/ChartFrame";
import { ReadoutPanel, type ReadoutRow } from "@/components/pensionfisc/chart/ReadoutPanel";
import type { ScrubState, ScrubSurfaceProps } from "@/components/pensionfisc/chart/useScrub";
import { fiscalYearLabel, formatMonth, formatPct, pathFromPoints, realValueChange, scaleSeries, type RealValuePoint } from "@/lib/pensionfisc";
import { fiscalYearAtIndex, fiscalYearReadout, monthReadout, realValueTicks, type FiscalYearReadout } from "@/lib/pensionfiscIndexation";

const PLOT = { width: 520, height: 180 } as const;
const PAD_TOP = 20;
const PAD_BOTTOM = 8;
const VIEW_HEIGHT = PLOT.height + PAD_TOP + PAD_BOTTOM;
const BASE_INDEX = 100;
const DESCRIPTION_ID = "real-value-desc";

interface RealValueChartProps {
  readonly path: readonly RealValuePoint[];
  readonly scrub: ScrubState;
  /** Set while a fiscal-year row (not the chart) drives the view: shades that year and rings July. */
  readonly fiscalYear: FiscalYearReadout | null;
  readonly surface: ScrubSurfaceProps;
  readonly onClear?: () => void;
}

function readoutFor(path: readonly RealValuePoint[], shown: number, fiscalYear: FiscalYearReadout | null) {
  if (fiscalYear) {
    const rows: readonly ReadoutRow[] = [
      { label: fiscalYear.startLabel, value: fiscalYear.start },
      { label: fiscalYear.endLabel, value: fiscalYear.end },
      { label: "Change over the months shown", value: fiscalYear.change },
    ];
    const partial = fiscalYear.partialNote ? ` Fiscal year not complete: ${fiscalYear.partialNote}.` : "";
    return { title: fiscalYear.title, rows, note: `The ringed point is July, the month the increase lands.${partial}` };
  }
  const month = monthReadout(path, shown);
  if (!month) return { title: "", rows: [] as readonly ReadoutRow[], note: undefined };
  const rows: readonly ReadoutRow[] = [
    { label: "Month", value: month.month },
    { label: "Real value index", value: month.index },
    { label: "Fiscal year", value: month.fiscalYear },
  ];
  return { title: month.title, rows, note: "Move along the chart, or point at a fiscal year above, to see where its increase lands." };
}

export function RealValueChart({ path, scrub, fiscalYear, surface, onClear }: RealValueChartProps) {
  const geometry = useMemo(() => {
    const ticks = realValueTicks(path);
    const { points, y } = scaleSeries(path.map((p) => p.real_index), PLOT.width, PLOT.height, ticks[0], BASE_INDEX);
    const yUnits = (value: number) => PAD_TOP + y(value);
    const yPct = (value: number) => (yUnits(value) / VIEW_HEIGHT) * 100;
    const shifted = points.map((p) => ({ x: p.x, y: p.y + PAD_TOP }));
    return { ticks, yUnits, yPct, d: pathFromPoints(shifted), change: realValueChange(path) };
  }, [path]);
  const { ticks, yUnits, yPct, d, change } = geometry;
  const last = path.length - 1;
  const xPct = (index: number) => (index / last) * 100;
  const from = formatMonth(change.from.year, change.from.month);
  const to = formatMonth(change.to.year, change.to.month);
  const readout = readoutFor(path, scrub.shown, fiscalYear);
  const sliderText = fiscalYear
    ? `${fiscalYear.title}: real value index ${fiscalYear.start} to ${fiscalYear.end}`
    : (monthReadout(path, scrub.shown)?.valueText ?? "");
  const julyIndex = fiscalYear?.julyIndex ?? null;
  const tailFiscalYear = fiscalYearAtIndex(path, last);
  const tailNote = tailFiscalYear === null ? null : fiscalYearReadout(path, tailFiscalYear)?.partialNote ?? null;

  return (
    <figure aria-labelledby="real-value-heading" className="flex flex-col gap-3 self-start rounded-xl border border-line bg-card p-5 sm:p-6">
      <h3 id="real-value-heading" className="text-sm font-medium text-ink">Real value of an existing pension</h3>
      <div data-testid="real-value-readout">
        <ReadoutPanel title={readout.title} rows={readout.rows} note={readout.note} onClear={onClear} />
      </div>
      <p id={DESCRIPTION_ID} className="sr-only">
        Index of 100 in {from}, adjusted for CPI. It ends at {change.to.real_index.toFixed(1)} in {to}. Use the arrow keys to move
        between months, Home and End to jump to the ends, and Escape to clear.
      </p>
      <ChartFrame
        label="Real value of an existing federal pension, by month"
        count={path.length}
        index={scrub.shown}
        valueText={sliderText}
        describedBy={DESCRIPTION_ID}
        heightClass="h-56 sm:h-64"
        surface={surface}
      >
        <svg viewBox={`0 0 ${PLOT.width} ${VIEW_HEIGHT}`} preserveAspectRatio="none" aria-hidden="true" focusable="false" className="absolute inset-0 h-full w-full">
          {ticks.map((tick) => {
            const top = yUnits(tick);
            return (
              <line key={tick} x1="0" x2={PLOT.width} y1={top} y2={top} vectorEffect="non-scaling-stroke"
                className="stroke-line-strong" strokeDasharray={tick === BASE_INDEX ? undefined : "2 4"} />
            );
          })}
          <path d={d} fill="none" vectorEffect="non-scaling-stroke" className="stroke-accent" strokeWidth="2" />
        </svg>
        {ticks.map((tick) => (
          <span key={tick} aria-hidden="true" style={{ top: `${yPct(tick)}%` }}
            className="absolute left-0 -translate-y-full rounded-sm bg-card/80 px-1 text-xs leading-4 text-muted">
            {tick}
          </span>
        ))}
        {fiscalYear && (
          <div aria-hidden="true" data-testid="real-value-shade" className="absolute inset-y-0 bg-accent/15"
            style={{ left: `${xPct(fiscalYear.range.first)}%`, width: `${xPct(fiscalYear.range.last) - xPct(fiscalYear.range.first)}%` }} />
        )}
        {julyIndex !== null && (
          <span aria-hidden="true" data-testid="real-value-july"
            className="absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-amber bg-transparent"
            style={{ left: `${xPct(julyIndex)}%`, top: `${yPct(path[julyIndex].real_index)}%` }} />
        )}
        {!fiscalYear && (
          <>
            <span aria-hidden="true" className="absolute inset-y-0 w-px bg-ink/40" style={{ left: `${xPct(scrub.shown)}%` }} />
            <span aria-hidden="true" className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent ring-2 ring-card"
              style={{ left: `${xPct(scrub.shown)}%`, top: `${yPct(path[scrub.shown].real_index)}%` }} />
          </>
        )}
      </ChartFrame>
      <div aria-hidden="true" className="flex justify-between text-xs text-muted">
        <span>{from}</span>
        <span>{to}</span>
      </div>
      <figcaption className="text-xs leading-relaxed text-muted">
        Index, {from} = 100: the headline increases applied to the whole pension, deflated by monthly national CPI. By {to} the
        real value had changed by <span className="text-ink">{formatPct(change.change_pct)}</span>. {tailFiscalYear !== null && tailNote !== null && `${fiscalYearLabel(tailFiscalYear)} is partial: ${tailNote}. `}
        The medical allowance is not included. Illustrative scenario tool built from public data; not an official estimate.
      </figcaption>
    </figure>
  );
}
