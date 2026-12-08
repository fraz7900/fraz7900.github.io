"use client";

import { memo, type ReactNode } from "react";

/** Padding around a ChartFrame that leaves room for the HTML axis labels (left) and end-of-line labels (right). */
export const PLOT_GUTTERS = "pb-8 pl-12 pr-20 pt-2 sm:pr-24";

/** Minimum gap between end-of-line labels, in percent of the plot height (about 15 px at the 224 px mobile height). */
export const LABEL_GAP_PCT = 7;

/** A stretched, decorative SVG in a 0-100 box: x and y are percentages of the plot, which also place HTML overlays. */
export function PlotSvg({ children }: { readonly children: ReactNode }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
      {children}
    </svg>
  );
}

/** Horizontal rules at y percentages; the baseline (100) is solid and the others dotted. */
export function GridLines({ ys }: { readonly ys: readonly number[] }) {
  return (
    <>
      {ys.map((y) => (
        <line
          key={y} x1="0" x2="100" y1={y} y2={y} vectorEffect="non-scaling-stroke"
          className="stroke-line-strong" strokeWidth="1" strokeDasharray={y === 100 ? undefined : "2 4"}
        />
      ))}
    </>
  );
}

const LABEL_BASE = "pointer-events-none absolute whitespace-nowrap font-mono text-xs leading-none tabular-nums";

export interface AxisLabel {
  readonly text: string;
  /** Percent from the top of the plot. */
  readonly y: number;
}

export function YAxisLabels({ labels }: { readonly labels: readonly AxisLabel[] }) {
  return (
    <>
      {labels.map((label) => (
        <span key={label.text} style={{ top: `${label.y}%` }} className={`${LABEL_BASE} right-full -translate-y-1/2 pr-2 text-muted`}>
          {label.text}
        </span>
      ))}
    </>
  );
}

export function XAxisLabels({ start, end }: { readonly start: string; readonly end: string }) {
  return (
    <>
      <span className={`${LABEL_BASE} left-0 top-full pt-2 text-muted`}>{start}</span>
      <span className={`${LABEL_BASE} right-0 top-full pt-2 text-muted`}>{end}</span>
    </>
  );
}

export interface EndLabelProps {
  readonly text: string;
  readonly y: number;
  readonly className: string;
}

/** A direct label just right of the plot, vertically centred on y (pass positions already dodged). */
export function EndLabels({ labels }: { readonly labels: readonly EndLabelProps[] }) {
  return (
    <>
      {labels.map((label) => (
        <span key={label.text} style={{ top: `${label.y}%` }} className={`${LABEL_BASE} left-full -translate-y-1/2 pl-2 ${label.className}`}>
          {label.text}
        </span>
      ))}
    </>
  );
}

interface CrosshairProps {
  /** Percent from the left for the shown index. */
  readonly shownX: number;
  /** Percent from the left of the pinned index, or null. */
  readonly pinnedX: number | null;
  /** Percent from the top of the selected line at the shown index. */
  readonly dotY: number;
  /** A marker linked from another chart: a thin dashed rule and a small hollow dot. Never pins, never announced. */
  readonly passive?: boolean;
}

/** A snapping vertical rule (solid when pinned, dashed while scrubbing) with a dot on the selected line. No motion. */
export const Crosshair = memo(function Crosshair({ shownX, pinnedX, dotY, passive = false }: CrosshairProps) {
  if (passive) {
    return (
      <span data-testid="shared-marker" aria-hidden="true">
        <span data-scrub-rule="shared" style={{ left: `${shownX}%` }} className="pointer-events-none absolute inset-y-0 w-0 -translate-x-1/2 border-l border-dotted border-sky" />
        <span
          data-shared-dot="" style={{ left: `${shownX}%`, top: `${dotY}%` }}
          className="pointer-events-none absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-sky bg-card"
        />
      </span>
    );
  }
  return (
    <>
      {pinnedX !== null && (
        <span aria-hidden="true" data-scrub-rule="pinned" style={{ left: `${pinnedX}%` }} className="pointer-events-none absolute inset-y-0 w-px -translate-x-1/2 bg-ink/70" />
      )}
      {shownX !== pinnedX && (
        <span aria-hidden="true" data-scrub-rule="hover" style={{ left: `${shownX}%` }} className="pointer-events-none absolute inset-y-0 w-0 -translate-x-1/2 border-l border-dashed border-ink/60" />
      )}
      <span
        aria-hidden="true" data-scrub-dot="" style={{ left: `${shownX}%`, top: `${dotY}%` }}
        className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent ring-2 ring-card"
      />
    </>
  );
});
