"use client";

import { useState, type PointerEvent } from "react";
import { IncreasesChart } from "@/components/pensionfisc/IncreasesChart";
import { RealValueChart } from "@/components/pensionfisc/RealValueChart";
import { useScrub, type ScrubSurfaceProps } from "@/components/pensionfisc/chart/useScrub";
import { fiscalYearLabel, formatPct, summarizeIndexation, type IndexationPanel } from "@/lib/pensionfisc";
import { fiscalYearAtIndex, fiscalYearReadout } from "@/lib/pensionfiscIndexation";

/**
 * Holds the state the two charts share: which fiscal year is active (from a row, or from the month being scrubbed)
 * and which month the real-value slider is on. Pointing at a row shades its months; scrubbing a month lights its row.
 */
export function IndexationTracker({ panel }: { panel: IndexationPanel }) {
  const path = panel.real_value_path;
  const [hoveredFy, setHoveredFy] = useState<number | null>(null);
  const [pinnedFy, setPinnedFy] = useState<number | null>(null);
  const [monthIndex, setMonthIndex] = useState<number | null>(null);
  const [touchHeld, setTouchHeld] = useState(false);
  const scrub = useScrub({ count: path.length, fallback: path.length - 1, index: monthIndex, onIndexChange: setMonthIndex });

  const scrubbedMonth = scrub.active ?? scrub.pinned;
  const monthFy = scrubbedMonth === null ? null : fiscalYearAtIndex(path, scrubbedMonth);
  const rowFy = hoveredFy ?? pinnedFy;
  const candidate = hoveredFy ?? monthFy ?? pinnedFy;
  const activeFy = candidate !== null && panel.years.some((y) => y.fiscal_year === candidate) ? candidate : null;
  const fiscalYear = scrub.active === null && rowFy !== null ? fiscalYearReadout(path, rowFy) : null;

  const holdsValue = scrub.pinned !== null || pinnedFy !== null || (touchHeld && scrub.active !== null);
  const clearAll = () => {
    scrub.clear();
    setPinnedFy(null);
    setTouchHeld(false);
  };
  const surface: ScrubSurfaceProps = {
    ...scrub.surfaceProps,
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
      setTouchHeld(event.pointerType === "touch");
      scrub.surfaceProps.onPointerDown(event);
    },
  };
  const togglePin = (fy: number) => setPinnedFy((current) => (current === fy ? null : fy));

  const summary = summarizeIndexation(panel.years);
  const names = (years: readonly number[]) => years.map(fiscalYearLabel).join(", ");
  return (
    <div className="flex flex-col gap-6">
      <p className="max-w-3xl text-sm leading-relaxed text-muted">
        Granted increases were below the two-year CPI rule in {summary.below.length} of {summary.total} fiscal years (
        {names(summary.below)}){summary.above.length > 0 ? ` and above it in ${names(summary.above)}` : ""}. From 1 January 2025 each increase is a share of a
        fixed baseline pension rather than compounding, so the {fiscalYearLabel(panel.baseline_example.fiscal_year)} headline{" "}
        {formatPct(panel.baseline_example.headline_pct, 0)} is about {formatPct(panel.baseline_example.share_of_pension_drawn_pct)} of
        the pension being drawn.
      </p>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <IncreasesChart
          panel={panel}
          activeFiscalYear={activeFy}
          pinnedFiscalYear={pinnedFy}
          onHover={setHoveredFy}
          onTogglePin={togglePin}
        />
        <RealValueChart path={path} scrub={scrub} fiscalYear={fiscalYear} surface={surface} onClear={holdsValue ? clearAll : undefined} />
      </div>
    </div>
  );
}
