import { describe, expect, it } from "vitest";
import demoData from "@/content/pensionfisc-demo.json";
import {
  changePct, currentRulesOption, findOption, formatRupees, formatSignedPct, parsePensionfiscDemo, type OptionsPanel,
} from "@/lib/pensionfisc";
import {
  changeBar, costStripDomain, maxAbsChangeVsCurrent, previewOption, previewReadout, pvParts, selectionSummary,
  shareOfTotal, stripRatio,
} from "@/lib/pensionfiscOptions";

const parsed = parsePensionfiscDemo(demoData);
if (!parsed.ok) throw new Error(parsed.reason);
const panel: OptionsPanel = parsed.demo.options;
const selection = panel.defaults;
const selected = findOption(panel.grid, selection);
if (!selected) throw new Error("the default option is missing from the grid");

describe("costStripDomain and stripRatio", () => {
  const domain = costStripDomain(panel.grid);

  it("spans the lowest and highest lifetime cost of all rows", () => {
    expect(panel.grid).toHaveLength(144);
    expect(domain.min).toBe(Math.min(...panel.grid.map((r) => r.pv_total)));
    expect(domain.max).toBe(Math.max(...panel.grid.map((r) => r.pv_total)));
    expect(domain.min).toBeLessThan(domain.max);
  });

  it("places every row between 0 and 1, with the extremes at the ends", () => {
    const ratios = panel.grid.map((r) => stripRatio(r.pv_total, domain));
    expect(Math.min(...ratios)).toBe(0);
    expect(Math.max(...ratios)).toBe(1);
  });

  it("clamps values outside the domain and copes with a flat domain", () => {
    expect(stripRatio(domain.min - 1, domain)).toBe(0);
    expect(stripRatio(domain.max + 1, domain)).toBe(1);
    expect(stripRatio(5, { min: 5, max: 5 })).toBe(0);
  });

  it("rejects an empty grid", () => {
    expect(() => costStripDomain([])).toThrow();
  });
});

describe("maxAbsChangeVsCurrent and changeBar", () => {
  const maxAbs = maxAbsChangeVsCurrent(panel.grid);

  it("is at least as large as the change of every row against its own current-rules row", () => {
    expect(maxAbs).toBeGreaterThan(0);
    for (const row of panel.grid) {
      const reference = findOption(panel.grid, currentRulesOption(row));
      expect(reference).toBeDefined();
      expect(Math.abs(changePct(row.pv_total, reference?.pv_total ?? 1))).toBeLessThanOrEqual(maxAbs + 1e-9);
    }
  });

  it("is reached by at least one row", () => {
    const changes = panel.grid.map((row) => {
      const reference = findOption(panel.grid, currentRulesOption(row));
      return Math.abs(changePct(row.pv_total, reference?.pv_total ?? 1));
    });
    expect(Math.max(...changes)).toBeCloseTo(maxAbs, 9);
  });

  it("draws nothing for no change, left for a fall and right for a rise, and fills half the track at the limit", () => {
    expect(changeBar(0, maxAbs)).toEqual({ left: 50, width: 0 });
    expect(changeBar(-maxAbs / 2, maxAbs)).toEqual({ left: 25, width: 25 });
    expect(changeBar(maxAbs / 2, maxAbs)).toEqual({ left: 50, width: 25 });
    expect(changeBar(-maxAbs, maxAbs)).toEqual({ left: 0, width: 50 });
    expect(changeBar(maxAbs * 3, maxAbs)).toEqual({ left: 50, width: 50 });
  });

  it("draws nothing when the scale is degenerate", () => {
    expect(changeBar(4, 0)).toEqual({ left: 50, width: 0 });
  });
});

describe("previewOption and previewReadout", () => {
  it("finds the row for the 36-month average with the other choices unchanged", () => {
    const preview = previewOption(panel.grid, selection, "averaging_months", 36);
    expect(preview).toBeDefined();
    expect(preview?.averaging_months).toBe(36);
    expect(preview?.commuted_share).toBe(selection.commuted_share);
    expect(preview?.discount_rate).toBe(selection.discount_rate);
  });

  it("returns nothing when the value is already selected", () => {
    expect(previewOption(panel.grid, selection, "averaging_months", selection.averaging_months)).toBeUndefined();
  });

  it("states the value and the change against the selection", () => {
    const preview = previewOption(panel.grid, selection, "averaging_months", 36);
    if (!preview) throw new Error("missing preview row");
    const text = previewReadout(preview, selected, "averaging_months");
    expect(text).toBe(
      `Preview: ${formatRupees(preview.pv_total)} (${formatSignedPct(changePct(preview.pv_total, selected.pv_total))} vs selected)`,
    );
    expect(text.startsWith("Preview: ")).toBe(true);
  });

  it("shows no percentage for a different discount rate", () => {
    const preview = previewOption(panel.grid, selection, "discount_rate", 0.12);
    if (!preview) throw new Error("missing preview row");
    const text = previewReadout(preview, selected, "discount_rate");
    expect(text).toBe(`Preview: ${formatRupees(preview.pv_total)} (different discount rate: not a change in cost)`);
    expect(text).not.toContain("%");
  });
});

describe("pvParts and shareOfTotal", () => {
  const parts = pvParts(selected, panel.retiree.restoration_years);

  it("lists the three parts with their precomputed values", () => {
    expect(parts.map((p) => p.key)).toEqual(["lump", "pension", "restoration"]);
    expect(parts.map((p) => p.value)).toEqual([selected.pv_lump_sum, selected.pv_pension, selected.pv_restoration]);
  });

  it("gives shares that add up to the whole", () => {
    expect(parts.reduce((sum, p) => sum + p.sharePct, 0)).toBeCloseTo(100, 6);
  });

  it("says what each part is, using the exported restoration period", () => {
    expect(parts[0].meaning).toContain("undiscounted");
    expect(parts[1].meaning).toContain("widow");
    expect(parts[2].meaning).toContain(`${panel.retiree.restoration_years} years`);
    expect(parts[2].label).toContain(`${panel.retiree.restoration_years} years`);
  });

  it("returns zero for an empty total", () => {
    expect(shareOfTotal(10, 0)).toBe(0);
    expect(shareOfTotal(25, 100)).toBe(25);
  });
});

describe("selectionSummary", () => {
  it("names the current-rules option", () => {
    expect(selectionSummary(selected, 0, true)).toContain("This is the current-rules option.");
  });

  it("gives the signed change against current rules otherwise", () => {
    const text = selectionSummary(selected, -1.6, false);
    expect(text).toContain("−1.6% against the current rules.");
    expect(text).toContain(formatRupees(selected.pv_total));
  });
});
