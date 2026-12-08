import { describe, expect, it } from "vitest";
import demoData from "@/content/pensionfisc-demo.json";
import {
  changePct, commutationCheck, currentRulesOption, distinctValues, findOption, findScenario, fiscalYearLabel, formatMonth, formatRupees, formatSignedPct, yearAt,
  formatPct, formatPoints, formatRsBn, milestones, niceCeiling, parsePensionfiscDemo,
  pathFromPoints, realValueChange, scaleSeries, summarizeIndexation, transitionLabels,
} from "@/lib/pensionfisc";

const parsed = parsePensionfiscDemo(demoData);

describe("exported demo data", () => {
  it("passes validation", () => {
    expect(parsed.ok).toBe(true);
  });

  it("carries the audited CP2 and CP12 values", () => {
    if (!parsed.ok) throw new Error(parsed.reason);
    const fy24 = parsed.demo.indexation.years.find((y) => y.fiscal_year === 2024);
    expect(fy24?.granted_pct).toBe(17.5);
    expect(fy24?.gap_pp).toBeCloseTo(-3.17, 2);
    const fy27 = milestones(parsed.demo.transition.scenarios.central, [2027])[0];
    expect(fy27.employer_contribution_pkr_bn).toBeCloseTo(1.7, 2);
    const jul26 = parsed.demo.indexation.real_value_path.find((p) => p.year === 2026 && p.month === 7);
    expect((jul26?.real_index ?? 0) / 100 - 1).toBeCloseTo(-0.047, 3);
  });

  it("lists the central case first", () => {
    if (!parsed.ok) throw new Error(parsed.reason);
    expect(transitionLabels(parsed.demo.transition)[0]).toBe("central");
  });
});

describe("parsePensionfiscDemo", () => {
  it("rejects empty and wrong-schema data", () => {
    expect(parsePensionfiscDemo({}).ok).toBe(false);
    expect(parsePensionfiscDemo({ ...(demoData as object), schema: 1 }).ok).toBe(false);
    expect(parsePensionfiscDemo({ ...(demoData as object), schema: 3 }).ok).toBe(false);
  });

  it("rejects an unknown or missing increase method in either grid", () => {
    for (const panel of ["options", "financing"] as const) {
      const unknown = structuredClone(demoData) as unknown as Record<string, { grid: Record<string, unknown>[] }>;
      unknown[panel].grid[0].increase_method = "quarterly";
      expect(parsePensionfiscDemo(unknown).ok).toBe(false);
      const missing = structuredClone(demoData) as unknown as Record<string, { grid: Record<string, unknown>[] }>;
      delete missing[panel].grid[0].increase_method;
      expect(parsePensionfiscDemo(missing).ok).toBe(false);
    }
  });

  it("rejects a non-finite number", () => {
    const broken = structuredClone(demoData) as unknown as { indexation: { years: { granted_pct: unknown }[] } };
    broken.indexation.years[0].granted_pct = null;
    expect(parsePensionfiscDemo(broken).ok).toBe(false);
  });

  it("allows the scenario rule to be null where three prior years are missing", () => {
    if (!parsed.ok) throw new Error(parsed.reason);
    expect(parsed.demo.indexation.years[0].scenario_rule_pct).toBeNull();
  });
});

describe("formatting", () => {
  it("uses true minus signs and explicit gap signs", () => {
    expect(formatPct(-4.7)).toBe("−4.7%");
    expect(formatPct(17.5)).toBe("17.5%");
    expect(formatPoints(-3.17)).toBe("−3.2 pp");
    expect(formatPoints(1.23)).toBe("+1.2 pp");
    expect(formatPoints(0.001)).toBe("0.0 pp");
  });

  it("formats rupees in billions and fiscal years", () => {
    expect(formatRsBn(1.698)).toBe("Rs1.70 bn");
    expect(formatRsBn(33.2)).toBe("Rs33.2 bn");
    expect(formatRsBn(1169)).toBe("Rs1,169 bn");
    expect(formatRsBn(272.5)).toBe("Rs273 bn");
    expect(fiscalYearLabel(2027)).toBe("FY27");
    expect(fiscalYearLabel(2105)).toBe("FY05");
    expect(formatMonth(2026, 9)).toBe("Sep 2026");
  });
});

describe("scaleSeries", () => {
  it("maps the minimum to the bottom and the maximum to the top", () => {
    const { points } = scaleSeries([1, 3, 2], 100, 50);
    expect(points[0]).toEqual({ x: 0, y: 50 });
    expect(points[1]).toEqual({ x: 50, y: 0 });
    expect(points[2].x).toBe(100);
  });

  it("includes the floor in the domain", () => {
    const { points, min } = scaleSeries([5, 6], 10, 10, 0);
    expect(min).toBe(0);
    expect(points[0].y).toBeGreaterThan(points[1].y);
    expect(points[0].y).toBeLessThan(10);
  });

  it("exposes the same scale for reference lines and respects a ceiling", () => {
    const { y, max } = scaleSeries([1, 2], 10, 10, 0, 4);
    expect(max).toBe(4);
    expect(y(4)).toBe(0);
    expect(y(0)).toBe(10);
    expect(y(2)).toBe(5);
  });

  it("handles a flat series and refuses a single value", () => {
    expect(scaleSeries([2, 2], 10, 10).points.every((p) => Number.isFinite(p.y))).toBe(true);
    expect(() => scaleSeries([1], 10, 10)).toThrow();
  });

  it("builds an SVG path", () => {
    expect(pathFromPoints([{ x: 0, y: 1 }, { x: 2, y: 3 }])).toBe("M0.00 1.00 L2.00 3.00");
  });
});

describe("summaries", () => {
  it("counts years below and above the rule", () => {
    if (!parsed.ok) throw new Error(parsed.reason);
    const summary = summarizeIndexation(parsed.demo.indexation.years);
    expect(summary.below).toEqual([2024, 2025, 2026]);
    expect(summary.above).toEqual([2023, 2027]);
    expect(summary.total).toBe(5);
  });

  it("measures the real-value change over the whole path", () => {
    if (!parsed.ok) throw new Error(parsed.reason);
    const change = realValueChange(parsed.demo.indexation.real_value_path);
    expect(change.from.real_index).toBe(100);
    expect(change.to).toMatchObject({ year: 2026, month: 9 });
    expect(change.change_pct).toBeCloseTo(-7.0, 1);
  });
});

describe("niceCeiling", () => {
  it("rounds up to a round axis maximum", () => {
    expect(niceCeiling(33.2)).toBe(40);
    expect(niceCeiling(18.7)).toBe(20);
    expect(niceCeiling(50)).toBe(50);
    expect(niceCeiling(11.15)).toBeCloseTo(12);
    expect(niceCeiling(0.27)).toBeCloseTo(0.3);
    expect(niceCeiling(1)).toBe(1);
  });

  it("rejects non-positive values", () => {
    expect(() => niceCeiling(0)).toThrow();
  });
});

function demo() {
  if (!parsed.ok) throw new Error(parsed.reason);
  return parsed.demo;
}

describe("options panel", () => {
  it("finds the default option and the 35% / 24-month reference", () => {
    const { options } = demo();
    const row = findOption(options.grid, options.defaults);
    expect(row?.commuted_share).toBe(0.35);
    expect(findOption(options.grid, currentRulesOption({ ...options.defaults, commuted_share: 0.25 }))?.commuted_share).toBe(0.35);
  });

  it("exposes the commutation sign flip between the verified and unverified bases", () => {
    const { options } = demo();
    const check = commutationCheck(options.grid, options.defaults);
    expect(check).not.toBeNull();
    expect(check?.verified_change_pct).toBeLessThan(0);          // 25% costs less on verified rules
    expect(check?.with_unverified_change_pct).toBeGreaterThan(0); // and more once the unverified items are added
    expect(check?.verified_change_pct).toBeCloseTo(-1.0, 0);
    expect(check?.with_unverified_change_pct).toBeCloseTo(2.9, 0);
  });

  it("splits the present value into its parts exactly", () => {
    const { options } = demo();
    for (const row of options.grid.slice(0, 20)) {
      expect(row.pv_total).toBeCloseTo(row.pv_lump_sum + row.pv_pension + row.pv_restoration, 4);
      expect(row.pv_total_with_unverified_items).toBeCloseTo(row.pv_total + row.pv_unverified_extra, 4);
    }
  });

  it("lists the grid values for the controls", () => {
    const { options } = demo();
    expect(distinctValues(options.grid, "long_run_cpi_pct")).toEqual([5, 7, 9]);
    expect(distinctValues(options.grid, "averaging_months")).toEqual([24, 36]);
  });
});

describe("financing panel", () => {
  it("starts from the FY27 budget and ends in FY47", () => {
    const { financing } = demo();
    const scenario = findScenario(financing.grid, financing.defaults);
    expect(scenario?.series[0].fiscal_year).toBe(2027);
    expect(scenario?.series[0].total_pkr_bn).toBeCloseTo(1169 + 1.7, -1);
    expect(yearAt(scenario?.series ?? [], 2047)?.fiscal_year).toBe(2047);
    expect(scenario?.series[0].pct_of_net_revenue).toBeCloseTo(9.95, 1);
  });

  it("carries the calibration windows from the audit", () => {
    const { financing } = demo();
    const window = financing.stock_growth_calibration.find((w) => w.start_fy === 2020 && w.end_fy === 2026);
    expect(window?.stock_growth).toBeCloseTo(0.0343, 3);
  });

  it("returns undefined for a combination that is not in the grid", () => {
    const { financing } = demo();
    expect(findScenario(financing.grid, { ...financing.defaults, stock_growth: 0.123 })).toBeUndefined();
  });
});

describe("number helpers", () => {
  it("computes and formats changes", () => {
    expect(changePct(103, 100)).toBeCloseTo(3);
    expect(formatSignedPct(-2.7)).toBe("−2.7%");
    expect(formatSignedPct(3.14)).toBe("+3.1%");
    expect(formatSignedPct(0.001)).toBe("0.0%");
  });

  it("formats rupees", () => {
    expect(formatRupees(70513.2)).toBe("Rs70,513");
    expect(formatRupees(11_580_000)).toBe("Rs11.6 m");
  });
});
