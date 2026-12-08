/** Pure helpers for scrubbing a chart with a pointer or the keyboard. No DOM access, so they are easy to test. */

export function clamp01(value: number): number {
  return Math.min(Math.max(value, 0), 1);
}

/** Rounds to a whole index and keeps it inside 0..count-1. */
export function clampIndex(index: number, count: number): number {
  return Math.min(Math.max(Math.round(index), 0), Math.max(count - 1, 0));
}

/** The nearest data index for a horizontal position expressed as 0..1 of the plot width (evenly spaced points). */
export function indexAtRatio(ratio: number, count: number): number {
  return clampIndex(clamp01(ratio) * (count - 1), count);
}

export function ratioFromClientX(clientX: number, rect: { readonly left: number; readonly width: number }): number {
  return rect.width <= 0 ? 0 : clamp01((clientX - rect.left) / rect.width);
}

/** The result of a key press: a new index, "clear" to drop the scrub and pin, or undefined when the key is not ours. */
export type StepResult = number | "clear" | undefined;

const PAGE_STEP = 5;

export function stepIndex(current: number, key: string, count: number): StepResult {
  switch (key) {
    case "ArrowRight":
    case "ArrowUp":
      return clampIndex(current + 1, count);
    case "ArrowLeft":
    case "ArrowDown":
      return clampIndex(current - 1, count);
    case "PageUp":
      return clampIndex(current + PAGE_STEP, count);
    case "PageDown":
      return clampIndex(current - PAGE_STEP, count);
    case "Home":
      return 0;
    case "End":
      return Math.max(count - 1, 0);
    case "Escape":
      return "clear";
    default:
      return undefined;
  }
}

/** Pakistan's fiscal year runs July to June and is named for the year it ends in. */
export function fiscalYearOfMonth(year: number, month: number): number {
  return month >= 7 ? year + 1 : year;
}

export interface MonthRange {
  readonly first: number;
  readonly last: number;
}

/** First and last index of the points whose month falls in the fiscal year, or null when none do. */
export function monthRangeForFiscalYear(path: readonly { readonly year: number; readonly month: number }[], fiscalYear: number): MonthRange | null {
  let first = -1;
  let last = -1;
  path.forEach((point, i) => {
    if (fiscalYearOfMonth(point.year, point.month) !== fiscalYear) return;
    if (first === -1) first = i;
    last = i;
  });
  return first === -1 ? null : { first, last };
}

/**
 * Pushes labels apart so neighbours are at least `minGap` px apart, keeping their order by position.
 * Returns the adjusted positions in the order of the input.
 */
export function dodgeLabels(positions: readonly number[], minGap: number): number[] {
  const order = positions.map((value, index) => ({ value, index })).sort((a, b) => a.value - b.value);
  const placed: number[] = [];
  for (const item of order) {
    const previous = placed.length > 0 ? placed[placed.length - 1] : Number.NEGATIVE_INFINITY;
    placed.push(Math.max(item.value, previous + minGap));
  }
  const result = new Array<number>(positions.length);
  order.forEach((item, rank) => {
    result[item.index] = placed[rank];
  });
  return result;
}
