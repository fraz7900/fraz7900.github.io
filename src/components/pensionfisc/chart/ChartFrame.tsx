"use client";

import type { ReactNode } from "react";
import type { ScrubSurfaceProps } from "./useScrub";

interface ChartFrameProps {
  /** Accessible name of the chart, for example "Pension bill as a share of net revenue, by fiscal year". */
  readonly label: string;
  readonly count: number;
  /** Index shown now (aria-valuenow). */
  readonly index: number;
  /** The readout as one sentence; screen readers speak it as the slider's value. */
  readonly valueText: string;
  readonly describedBy?: string;
  /** Height classes for the plot, e.g. "h-56 sm:h-64". */
  readonly heightClass: string;
  readonly surface: ScrubSurfaceProps;
  readonly children: ReactNode;
}

/**
 * A focusable chart surface that works as a slider. Place a stretched, aria-hidden SVG (preserveAspectRatio="none",
 * vector-effect="non-scaling-stroke" on paths) and HTML overlays (positioned with left/top percentages) inside it,
 * so text stays at a readable size at any width.
 */
export function ChartFrame({ label, count, index, valueText, describedBy, heightClass, surface, children }: ChartFrameProps) {
  return (
    <div
      {...surface}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.max(count - 1, 0)}
      aria-valuenow={index}
      aria-valuetext={valueText}
      aria-describedby={describedBy}
      className={`relative w-full touch-pan-y select-none rounded-md focus-visible:outline focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${heightClass}`}
    >
      {children}
    </div>
  );
}
