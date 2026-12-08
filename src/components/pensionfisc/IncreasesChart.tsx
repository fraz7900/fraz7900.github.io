"use client";

import { ReadoutPanel } from "@/components/pensionfisc/chart/ReadoutPanel";
import { fiscalYearLabel, formatPct, type IndexationPanel, type IndexationYear } from "@/lib/pensionfisc";
import { gapSentence, increaseReadout } from "@/lib/pensionfiscIndexation";

const BAR_HEADROOM = 1.08;

interface Bar {
  readonly key: string;
  readonly label: string;
  readonly value: number | null;
  readonly className: string;
}

function Bars({ bars, max, faded }: { bars: readonly Bar[]; max: number; faded: boolean }) {
  return (
    <ul className="flex flex-col gap-1">
      {bars.map((bar) => (
        <li key={bar.key} className="grid grid-cols-[8.5rem_minmax(0,1fr)_3.5rem] items-center gap-2 text-xs">
          <span className="text-muted">{bar.label}</span>
          <span className="h-2 rounded-sm bg-line/60" aria-hidden="true">
            {bar.value !== null && (
              <span className={`block h-2 rounded-sm motion-safe:transition-opacity motion-safe:duration-150 ${bar.className} ${faded ? "opacity-40" : ""}`} style={{ width: `${(bar.value / max) * 100}%` }} />
            )}
          </span>
          <span className="text-right font-mono tabular-nums text-ink">
            {bar.value === null ? "n/a" : formatPct(bar.value)}
          </span>
        </li>
      ))}
    </ul>
  );
}

interface YearRowProps {
  readonly year: IndexationYear;
  readonly panel: IndexationPanel;
  readonly max: number;
  readonly faded: boolean;
  readonly pinned: boolean;
  readonly onHover: (fiscalYear: number | null) => void;
  readonly onTogglePin: (fiscalYear: number) => void;
}

function YearRow({ year, panel, max, faded, pinned, onHover, onTogglePin }: YearRowProps) {
  const fiscalYear = year.fiscal_year;
  return (
    <li
      data-fiscal-year={fiscalYear}
      onPointerEnter={(event) => event.pointerType === "mouse" && onHover(fiscalYear)}
      onPointerLeave={(event) => event.pointerType === "mouse" && onHover(null)}
      className="flex flex-col gap-2"
    >
      <button
        type="button"
        aria-pressed={pinned}
        onFocus={() => onHover(fiscalYear)}
        onBlur={() => onHover(null)}
        onClick={() => onTogglePin(fiscalYear)}
        className="flex w-full flex-wrap items-baseline justify-between gap-x-4 rounded-sm text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <span className="text-sm font-medium text-ink">{fiscalYearLabel(fiscalYear)}</span>
        <span className={`text-xs ${year.gap_pp < 0 ? "text-amber" : "text-accent"}`}>{gapSentence(year.gap_pp)}</span>
      </button>
      <Bars
        faded={faded}
        max={max}
        bars={[
          { key: "granted", label: "Granted (headline)", value: year.granted_pct, className: "bg-accent" },
          { key: "rule", label: "Two-year CPI rule", value: year.rule_pct, className: "bg-sky" },
          { key: "scenario", label: `Scenario: ${Math.round(panel.scenario_share * 100)}% × 3-yr`, value: year.scenario_rule_pct, className: "bg-amber" },
        ]}
      />
    </li>
  );
}

interface IncreasesChartProps {
  readonly panel: IndexationPanel;
  /** The fiscal year whose row is highlighted (hovered, focused, pinned or scrubbed to), if any. */
  readonly activeFiscalYear: number | null;
  readonly pinnedFiscalYear: number | null;
  readonly onHover: (fiscalYear: number | null) => void;
  readonly onTogglePin: (fiscalYear: number) => void;
}

export function IncreasesChart({ panel, activeFiscalYear, pinnedFiscalYear, onHover, onTogglePin }: IncreasesChartProps) {
  const max = BAR_HEADROOM * Math.max(...panel.years.flatMap((y) => [y.granted_pct, y.rule_pct, y.scenario_rule_pct ?? 0]));
  const shownYear = panel.years.find((y) => y.fiscal_year === activeFiscalYear) ?? panel.years[panel.years.length - 1];
  const readout = increaseReadout(shownYear);
  return (
    <figure aria-labelledby="indexation-heading" className="flex flex-col gap-5 rounded-xl border border-line bg-card p-5 sm:p-6">
      <div data-testid="increases-readout">
        <ReadoutPanel
          title={readout.title}
          rows={[
            { label: "Granted (headline)", value: readout.granted },
            { label: "Two-year CPI rule", value: readout.rule },
            { label: "Scenario rule (hypothetical)", value: readout.scenarioRule },
            { label: "Gap", value: readout.gap },
          ]}
          note={`${readout.sentence}. The scenario rule is a hypothetical comparison, not a rule in force.`}
        />
      </div>
      <ul className="flex flex-col gap-5">
        {panel.years.map((y) => (
          <YearRow
            key={y.fiscal_year}
            year={y}
            panel={panel}
            max={max}
            faded={activeFiscalYear !== null && activeFiscalYear !== y.fiscal_year}
            pinned={pinnedFiscalYear === y.fiscal_year}
            onHover={onHover}
            onTogglePin={onTogglePin}
          />
        ))}
      </ul>
      <figcaption className="text-xs leading-relaxed text-muted">
        Granted = headline increase from 1 July of the fiscal year (Finance Division O.M.s). Two-year CPI rule = average
        CPI inflation of the two prior fiscal years. {panel.scenario_rule_label}. Illustrative scenario tool built from
        public data; not an official estimate.
      </figcaption>
    </figure>
  );
}
