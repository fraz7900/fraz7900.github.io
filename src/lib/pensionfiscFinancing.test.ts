import { describe, expect, it } from "vitest";
import demoData from "@/content/pensionfisc-demo.json";
import { findScenario, formatPct, formatRsBn, parsePensionfiscDemo, transitionLabels } from "@/lib/pensionfisc";
import {
  BILL_LABEL, FINANCING_MILESTONES, bandRangeAt, bandSentence, centralDifference, financingAnnouncement, financingReadout,
  bandPath, gradedBandPaths, growthBand, isMilestone, transitionAnnouncement, transitionReadout,
} from "@/lib/pensionfiscFinancing";

const parsed = parsePensionfiscDemo(demoData);
if (!parsed.ok) throw new Error(parsed.reason);
const { financing, transition } = parsed.demo;
const scenario = findScenario(financing.grid, financing.defaults);
if (!scenario) throw new Error("default scenario missing");
const band = growthBand(financing.grid, financing.defaults);

describe("growthBand", () => {
  it("finds the 2% and 5% scenarios with the other choices unchanged", () => {
    expect(band).not.toBeNull();
    expect(band?.low.stock_growth).toBe(0.02);
    expect(band?.high.stock_growth).toBe(0.05);
    expect(band?.low.increase_method).toBe(scenario.increase_method);
    expect(band?.high.long_run_cpi_pct).toBe(scenario.long_run_cpi_pct);
  });

  it("returns null when the grid has no 2% scenario", () => {
    const without = financing.grid.filter((s) => s.stock_growth !== 0.02);
    expect(growthBand(without, financing.defaults)).toBeNull();
  });

  it("brackets the selected scenario at every year", () => {
    if (!band) throw new Error("no band");
    scenario.series.forEach((year, i) => {
      const range = bandRangeAt(band, i);
      expect(range?.min).toBeLessThanOrEqual(year.pct_of_net_revenue);
      expect(range?.max).toBeGreaterThanOrEqual(year.pct_of_net_revenue);
    });
  });

  it("has no range for an index past the series", () => {
    if (!band) throw new Error("no band");
    expect(bandRangeAt(band, 99)).toBeNull();
  });
});

describe("bandPath", () => {
  it("runs along the upper edge, back along the lower edge and closes", () => {
    const upper = [{ x: 0, y: 1 }, { x: 10, y: 2 }];
    const lower = [{ x: 0, y: 5 }, { x: 10, y: 6 }];
    expect(bandPath(upper, lower)).toBe("M0.00 1.00 L10.00 2.00 L10.00 6.00 L0.00 5.00 Z");
  });
});

describe("gradedBandPaths", () => {
  const selected = [{ x: 0, y: 50 }, { x: 10, y: 50 }];
  const low = [{ x: 0, y: 70 }, { x: 10, y: 80 }];
  const high = [{ x: 0, y: 30 }, { x: 10, y: 20 }];

  it("makes one closed path per layer, narrowest first, widest reaching the 2% and 5% lines", () => {
    const paths = gradedBandPaths(selected, low, high, 2);
    expect(paths).toEqual([
      "M0.00 40.00 L10.00 35.00 L10.00 65.00 L0.00 60.00 Z",
      "M0.00 30.00 L10.00 20.00 L10.00 80.00 L0.00 70.00 Z",
    ]);
  });

  it("collapses onto the selected line where the band has no width", () => {
    const flat = [{ x: 0, y: 50 }];
    expect(gradedBandPaths(flat, flat, flat, 1)).toEqual(["M0.00 50.00 L0.00 50.00 Z"]);
  });

  it("keeps a selected line at the band edge inside the outer layer", () => {
    const paths = gradedBandPaths(low, low, high, 1);
    expect(paths).toEqual(["M0.00 30.00 L10.00 20.00 L10.00 80.00 L0.00 70.00 Z"]);
  });
});

describe("bandSentence", () => {
  it("formats the spread at table precision and never calls it a likelihood", () => {
    expect(bandSentence({ min: 7.44, max: 9.06 })).toBe("2%–5% stock growth: 7.4–9.1% of revenue");
    expect(bandSentence({ min: 7.41, max: 7.43 })).toBe("2%–5% stock growth: 7.4% of revenue");
  });
});

describe("financingReadout", () => {
  it("shows the JSON row at the index with the table's precision", () => {
    const readout = financingReadout(scenario, band, 10);
    const row = scenario.series[10];
    expect(readout?.title).toBe("FY37 · scenario");
    expect(readout?.rows.map((r) => r.value)).toEqual([
      "FY37", formatRsBn(row.total_pkr_bn), formatPct(row.pct_of_net_revenue), formatPct(row.pct_of_gdp, 2), row.real_value_index.toFixed(2),
    ]);
    expect(readout?.rows[1].label).toBe(BILL_LABEL);
  });

  it("builds a short spoken sentence and keeps the band note for the visible readout", () => {
    const readout = financingReadout(scenario, band, 10);
    expect(readout?.valueText).toMatch(/^FY37: /);
    expect(readout?.valueText).toContain(`${scenario.series[10].pct_of_net_revenue.toFixed(1)} percent of net revenue`);
    expect(readout?.valueText).toContain("billion rupees");
    expect(readout?.valueText.split(" ").length).toBeLessThan(30);
    expect(readout?.bandNote).toContain("2%–5% stock growth");
  });

  it("omits the band note without a band and returns null past the series", () => {
    expect(financingReadout(scenario, null, 0)?.bandNote).toBeNull();
    expect(financingReadout(scenario, band, 99)).toBeNull();
  });

  it("avoids forecast and savings language", () => {
    const text = JSON.stringify([financingReadout(scenario, band, 0), financingAnnouncement(scenario)]);
    expect(text).not.toMatch(/forecast|saving|will be|civil servants/i);
  });
});

describe("milestones and announcements", () => {
  it("knows which years have a table row", () => {
    expect(isMilestone(2037, FINANCING_MILESTONES)).toBe(true);
    expect(isMilestone(2038, FINANCING_MILESTONES)).toBe(false);
  });

  it("announces the first and last year of a scenario", () => {
    expect(financingAnnouncement(scenario)).toBe(
      `Pension bill ${formatPct(scenario.series[0].pct_of_net_revenue)} of net revenue in FY27, ${formatPct(scenario.series[20].pct_of_net_revenue)} in FY47.`,
    );
  });
});

describe("transition readout", () => {
  const central = transition.scenarios.central;
  const other = transition.scenarios[transitionLabels(transition)[1]];

  it("reports the central case as the same as itself", () => {
    const readout = transitionReadout(central, central, 20);
    expect(readout?.rows[2].value).toBe("Same as central case");
    expect(readout?.rows[0].value).toBe(readout?.rows[1].value);
  });

  it("states the difference against the central case in words", () => {
    const readout = transitionReadout(other, central, 32);
    const diff = other[32].employer_contribution_pkr_bn - central[32].employer_contribution_pkr_bn;
    expect(readout?.rows[2].value).toBe(`${formatRsBn(Math.abs(diff))} ${diff > 0 ? "more" : "less"} than central case`);
    expect(readout?.rows[3].value).toBe(formatPct(other[32].contribution_share_of_pay_bill * 100, 2));
  });

  it("carries the pay-scale qualifier and no forecast wording", () => {
    const readout = transitionReadout(central, central, 20);
    expect(readout?.title).toBe(`FY${String(central[20].fiscal_year % 100)} · scenario (2026 pay scales)`);
    expect(JSON.stringify(readout)).not.toMatch(/forecast|saving|will be/i);
  });

  it("returns null past the series", () => {
    expect(transitionReadout(central, central, 99)).toBeNull();
  });

  it("formats more, less and equal differences", () => {
    expect(centralDifference(5, 3.6)).toBe("Rs1.40 bn more than central case");
    expect(centralDifference(3.6, 5)).toBe("Rs1.40 bn less than central case");
    expect(centralDifference(5, 5.001)).toBe("Same as central case");
  });

  it("announces the first and last year", () => {
    const text = transitionAnnouncement("Central case", central);
    expect(text.startsWith("Central case: ")).toBe(true);
    expect(text).toContain(formatRsBn(central[0].employer_contribution_pkr_bn));
  });
});
