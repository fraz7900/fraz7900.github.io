import { describe, expect, it } from "vitest";
import {
  clampIndex, dodgeLabels, fiscalYearOfMonth, indexAtRatio, monthRangeForFiscalYear, ratioFromClientX, stepIndex,
} from "./chartScrub";

describe("indexAtRatio", () => {
  it("maps the ends and the midpoint of evenly spaced points", () => {
    expect(indexAtRatio(0, 21)).toBe(0);
    expect(indexAtRatio(1, 21)).toBe(20);
    expect(indexAtRatio(0.5, 21)).toBe(10);
  });
  it("clamps ratios outside 0..1", () => {
    expect(indexAtRatio(-0.4, 21)).toBe(0);
    expect(indexAtRatio(3, 21)).toBe(20);
  });
  it("copes with a single point", () => {
    expect(indexAtRatio(0.7, 1)).toBe(0);
  });
});

describe("clampIndex and ratioFromClientX", () => {
  it("rounds and bounds an index", () => {
    expect(clampIndex(4.6, 10)).toBe(5);
    expect(clampIndex(-3, 10)).toBe(0);
    expect(clampIndex(99, 10)).toBe(9);
  });
  it("converts a pointer position to a ratio of the plot", () => {
    expect(ratioFromClientX(150, { left: 100, width: 200 })).toBeCloseTo(0.25);
    expect(ratioFromClientX(50, { left: 100, width: 200 })).toBe(0);
    expect(ratioFromClientX(10, { left: 0, width: 0 })).toBe(0);
  });
});

describe("stepIndex", () => {
  it("moves by one with the arrows and by five with the page keys", () => {
    expect(stepIndex(10, "ArrowRight", 21)).toBe(11);
    expect(stepIndex(10, "ArrowLeft", 21)).toBe(9);
    expect(stepIndex(10, "PageUp", 21)).toBe(15);
    expect(stepIndex(10, "PageDown", 21)).toBe(5);
  });
  it("jumps to the ends and stops at them", () => {
    expect(stepIndex(10, "Home", 21)).toBe(0);
    expect(stepIndex(10, "End", 21)).toBe(20);
    expect(stepIndex(20, "ArrowRight", 21)).toBe(20);
    expect(stepIndex(0, "ArrowLeft", 21)).toBe(0);
  });
  it("clears on Escape and ignores other keys", () => {
    expect(stepIndex(3, "Escape", 21)).toBe("clear");
    expect(stepIndex(3, "a", 21)).toBeUndefined();
  });
});

describe("fiscal-year helpers", () => {
  it("puts July to December in the next fiscal year", () => {
    expect(fiscalYearOfMonth(2023, 6)).toBe(2023);
    expect(fiscalYearOfMonth(2023, 7)).toBe(2024);
    expect(fiscalYearOfMonth(2026, 9)).toBe(2027);
  });
  it("finds the months of a fiscal year, including a partial one", () => {
    const path = [
      { year: 2026, month: 5 }, { year: 2026, month: 6 }, { year: 2026, month: 7 }, { year: 2026, month: 8 }, { year: 2026, month: 9 },
    ];
    expect(monthRangeForFiscalYear(path, 2026)).toEqual({ first: 0, last: 1 });
    expect(monthRangeForFiscalYear(path, 2027)).toEqual({ first: 2, last: 4 });
    expect(monthRangeForFiscalYear(path, 2030)).toBeNull();
  });
});

describe("dodgeLabels", () => {
  it("leaves well-spaced labels alone", () => {
    expect(dodgeLabels([10, 60, 120], 14)).toEqual([10, 60, 120]);
  });
  it("pushes crowded labels apart and keeps the input order", () => {
    const result = dodgeLabels([50, 40, 52], 14);
    expect(result[1]).toBe(40);
    expect(result[0]).toBe(54);
    expect(result[2]).toBe(68);
  });
});
