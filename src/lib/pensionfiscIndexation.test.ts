import { describe, expect, it } from "vitest";
import demoData from "@/content/pensionfisc-demo.json";
import { formatPct, formatPoints, parsePensionfiscDemo } from "@/lib/pensionfisc";
import {
  fiscalYearAtIndex, fiscalYearReadout, gapSentence, increaseReadout, monthReadout, realValueTicks,
} from "@/lib/pensionfiscIndexation";

const parsed = parsePensionfiscDemo(demoData);
if (!parsed.ok) throw new Error(parsed.reason);
const { years, real_value_path: path } = parsed.demo.indexation;
const yearOf = (fy: number) => {
  const found = years.find((y) => y.fiscal_year === fy);
  if (!found) throw new Error(`no FY${fy}`);
  return found;
};

describe("realValueTicks", () => {
  it("runs in steps of 5 from a floor below every value up to 100", () => {
    const ticks = realValueTicks(path);
    expect(ticks[ticks.length - 1]).toBe(100);
    expect(ticks[0]).toBeLessThanOrEqual(Math.min(...path.map((p) => p.real_index)));
    expect(ticks.every((t, i) => i === 0 || t - ticks[i - 1] === 5)).toBe(true);
  });
});

describe("gapSentence", () => {
  it("says granted below or above the rule, never who lost", () => {
    expect(gapSentence(-3.2)).toBe(`Granted ${formatPoints(-3.2)} below the rule`);
    expect(gapSentence(1.2)).toBe(`Granted ${formatPoints(1.2)} above the rule`);
    expect(gapSentence(0)).toBe("Granted equal to the rule");
    expect(gapSentence(-3.2).toLowerCase()).not.toContain("lost");
  });
});

describe("increaseReadout", () => {
  it("formats the granted increase, both rules and the gap from the exported row", () => {
    const fy24 = yearOf(2024);
    const readout = increaseReadout(fy24);
    expect(readout.title).toContain("FY24");
    expect(readout.granted).toBe(formatPct(fy24.granted_pct));
    expect(readout.rule).toBe(formatPct(fy24.rule_pct));
    expect(readout.scenarioRule).toBe(formatPct(fy24.scenario_rule_pct ?? 0));
    expect(readout.sentence).toBe(gapSentence(fy24.gap_pp));
  });

  it("shows n/a when the scenario rule is missing", () => {
    expect(yearOf(2023).scenario_rule_pct).toBeNull();
    expect(increaseReadout(yearOf(2023)).scenarioRule).toBe("n/a");
  });
});

describe("monthReadout", () => {
  it("gives the month, the index to one decimal and the fiscal year", () => {
    const last = path.length - 1;
    const readout = monthReadout(path, last);
    expect(readout?.month).toBe("Sep 2026");
    expect(readout?.index).toBe(path[last].real_index.toFixed(1));
    expect(readout?.fiscalYear).toBe("FY27");
    expect(readout?.valueText).toContain("Sep 2026");
  });

  it("returns null outside the path", () => {
    expect(monthReadout(path, path.length)).toBeNull();
    expect(fiscalYearAtIndex(path, -1)).toBeNull();
  });
});

describe("fiscalYearReadout", () => {
  it("covers July 2023 to June 2024 for FY24 and marks the July point", () => {
    const readout = fiscalYearReadout(path, 2024);
    expect(readout?.title).toBe("FY24 · Jul 2023 to Jun 2024");
    expect(readout?.partialNote).toBeNull();
    const july = readout?.julyIndex;
    expect(july).not.toBeNull();
    expect(path[july ?? 0]).toMatchObject({ year: 2023, month: 7 });
    expect(readout?.start).toBe(path[readout?.range.first ?? 0].real_index.toFixed(1));
  });

  it("says the data run to Sep 2026 for the partial FY27", () => {
    const readout = fiscalYearReadout(path, 2027);
    expect(readout?.partialNote).toBe("data to Sep 2026");
    expect(path[readout?.julyIndex ?? 0]).toMatchObject({ year: 2026, month: 7 });
  });

  it("returns null for a fiscal year with no months in the path", () => {
    expect(fiscalYearReadout(path, 2040)).toBeNull();
  });
});
