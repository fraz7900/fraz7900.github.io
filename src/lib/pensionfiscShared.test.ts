import { describe, expect, it } from "vitest";
import { fiscalYearAtIndex, indexOfFiscalYear, linkedIndex, linkedNote } from "@/lib/pensionfiscShared";

const series = [{ fiscal_year: 2027 }, { fiscal_year: 2028 }, { fiscal_year: 2029 }];

describe("fiscalYearAtIndex", () => {
  it("reads the year at an index", () => {
    expect(fiscalYearAtIndex(series, 1)).toBe(2028);
  });

  it("is null when nothing is active or the index is out of range", () => {
    expect(fiscalYearAtIndex(series, null)).toBeNull();
    expect(fiscalYearAtIndex(series, 3)).toBeNull();
    expect(fiscalYearAtIndex(series, -1)).toBeNull();
  });
});

describe("indexOfFiscalYear", () => {
  it("maps a year inside the range to its index", () => {
    expect(indexOfFiscalYear(series, 2027)).toBe(0);
    expect(indexOfFiscalYear(series, 2029)).toBe(2);
  });

  it("is null outside the range or with no shared year", () => {
    expect(indexOfFiscalYear(series, 2026)).toBeNull();
    expect(indexOfFiscalYear(series, 2055)).toBeNull();
    expect(indexOfFiscalYear(series, null)).toBeNull();
  });
});

describe("linkedIndex", () => {
  it("marks the shared year when this chart is idle", () => {
    expect(linkedIndex(series, 2028, null)).toBe(1);
  });

  it("never marks while this chart is scrubbing itself", () => {
    expect(linkedIndex(series, 2028, 2)).toBeNull();
    expect(linkedIndex(series, 2028, 0)).toBeNull();
  });
});

describe("linkedNote", () => {
  it("names the year with the fiscal-year label", () => {
    expect(linkedNote(2037)).toBe("Linked to FY37 from the other chart");
  });
});
