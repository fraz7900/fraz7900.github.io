"use client";

import { createContext, useCallback, useContext, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { fiscalYearAtIndex, linkedIndex } from "@/lib/pensionfiscShared";

/** A year a chart is being scrubbed at, tagged with the chart that published it. The most recent entry is last. */
interface Entry {
  readonly source: string;
  readonly year: number;
}

export interface SharedYear {
  readonly entries: readonly Entry[];
  /** Publishes (or, with null, withdraws) this source's scrubbed year. A source only ever changes its own entry. */
  readonly publish: (source: string, fiscalYear: number | null) => void;
}

const OUTSIDE_PROVIDER: SharedYear = { entries: [], publish: () => undefined };

const SharedYearContext = createContext<SharedYear>(OUTSIDE_PROVIDER);

/** Holds the fiscal years being scrubbed in each chart so a sibling chart can mark the latest one. Renders no DOM. */
export function SharedYearProvider({ children }: { readonly children: ReactNode }) {
  const [entries, setEntries] = useState<readonly Entry[]>([]);
  const publish = useCallback((source: string, year: number | null) => {
    setEntries((current) => {
      const others = current.filter((entry) => entry.source !== source);
      if (year === null) return others.length === current.length ? current : others;
      const last = current[current.length - 1];
      if (last && last.source === source && last.year === year) return current;
      return [...others, { source, year }];
    });
  }, []);
  const value = useMemo(() => ({ entries, publish }), [entries, publish]);
  return <SharedYearContext.Provider value={value}>{children}</SharedYearContext.Provider>;
}

export function useSharedYear(): SharedYear {
  return useContext(SharedYearContext);
}

interface DatedRow {
  readonly fiscal_year: number;
}

/**
 * Publishes this chart's scrubbed year (mouse, touch or keyboard) and returns the index at which to draw a passive
 * marker for a year published by the other chart, or null. Publishes only when the year changes, clears when the scrub
 * ends and on unmount, and never clears a year it did not publish.
 */
export function useSharedYearLink(series: readonly DatedRow[], activeIndex: number | null): number | null {
  const { entries, publish } = useSharedYear();
  const id = useId();
  const ownYear = fiscalYearAtIndex(series, activeIndex);
  const published = useRef<number | null>(null);

  // Layout effects run before paint, so a chart never flashes its own year back at itself after a scrub ends.
  useLayoutEffect(() => {
    if (ownYear === published.current) return;
    published.current = ownYear;
    publish(id, ownYear);
  }, [ownYear, publish, id]);

  useLayoutEffect(
    () => () => {
      if (published.current === null) return;
      published.current = null;
      publish(id, null);
    },
    [publish, id],
  );

  const latestOther = [...entries].reverse().find((entry) => entry.source !== id)?.year ?? null;
  return linkedIndex(series, latestOther, activeIndex);
}
