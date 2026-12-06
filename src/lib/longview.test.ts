import { describe, expect, it } from "vitest";
import demoData from "@/content/longview-demo.json";
import {
  findCitation,
  formatDate,
  formatPercent,
  formatPerShare,
  formatPointChange,
  formatShares,
  formatUsdMillions,
  parseLongviewDemo,
  presetById,
  type LongviewDemo,
} from "@/lib/longview";

/** Reference outputs of the original Longview Python prototype (Longview_Frontend_Brief.md). */
const REFERENCE = { price: "$450.00", downside: "$173.06", base: "$317.64", upside: "$574.17", impliedGrowth: "22.7%" };

function loadDemo(): LongviewDemo {
  const result = parseLongviewDemo(demoData);
  if (!result.ok) throw new Error(result.reason);
  return result.demo;
}

describe("Longview demo data", () => {
  it("maps the reference preset to the Python engine's reference outputs", () => {
    const demo = loadDemo();
    const preset = presetById(demo, demo.default_preset);
    const values = Object.fromEntries(preset.scenarios.map((s) => [s.id, formatPerShare(s.value_per_share)]));

    expect(formatPerShare(demo.reference_price.value)).toBe(REFERENCE.price);
    expect(values).toEqual({ downside: REFERENCE.downside, base: REFERENCE.base, upside: REFERENCE.upside });
    expect(formatPercent(preset.implied_growth)).toBe(REFERENCE.impliedGrowth);
  });

  it("resolves every evidence reference to an SEC filing with a period, unit and row", () => {
    const demo = loadDemo();
    const referenced = [...demo.cash_bridge.lines.flatMap((l) => l.components.map((c) => c.citation_id)), demo.shares.citation_id];

    for (const id of referenced) {
      const citation = findCitation(demo, id);
      expect(citation, id).toBeDefined();
      expect(citation?.document_url).toMatch(/^https:\/\/www\.sec\.gov\/Archives\/edgar\/data\/789019\//);
      expect(citation?.row_label).not.toBe("");
      expect(citation?.unit).toMatch(/^(USD|shares)$/);
      expect(citation?.period_end).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("reconciles each trailing line to fiscal year + current YTD − prior YTD", () => {
    for (const line of loadDemo().cash_bridge.lines) {
      const part = Object.fromEntries(line.components.map((c) => [c.role, c.value]));
      expect(part.fiscal_year + part.current_ytd - part.prior_ytd).toBe(line.trailing);
    }
  });

  it("keeps the portfolio marked synthetic", () => {
    expect(loadDemo().portfolio.synthetic).toBe(true);
  });

  it("refuses empty data and obsolete schema versions with a reason", () => {
    expect(parseLongviewDemo({})).toEqual({ ok: false, reason: "the demo data is empty" });
    expect(parseLongviewDemo(null).ok).toBe(false);
    const obsolete = parseLongviewDemo({ ...demoData, schema_version: 0 });
    expect(obsolete.ok).toBe(false);
    expect(!obsolete.ok && obsolete.reason).toMatch(/schema 0 is not supported/);
  });

  it("refuses data whose citations point outside the SEC or whose portfolio is not synthetic", () => {
    const offsite = { ...demoData, citations: [{ ...demoData.citations[0], document_url: "https://example.com/x" }] };
    const real = { ...demoData, portfolio: { ...demoData.portfolio, synthetic: false } };

    expect(parseLongviewDemo(offsite).ok).toBe(false);
    expect(parseLongviewDemo(real).ok).toBe(false);
  });

  it.each([
    ["methodology", { methodology: undefined }],
    ["limitations", { limitations: null }],
    ["dates", { dates: undefined }],
    ["shares", { shares: null }],
    ["issuer", { issuer: {} }],
  ])("refuses data missing %s instead of crashing the page", (_name, patch) => {
    expect(parseLongviewDemo({ ...demoData, ...patch }).ok).toBe(false);
  });

  it("refuses data whose bridge or share citation ids do not resolve", () => {
    const shares = { ...demoData.shares, citation_id: "missing" };
    expect(parseLongviewDemo({ ...demoData, shares }).ok).toBe(false);
  });

  it("refuses a citation without a period date", () => {
    const citations = [{ ...demoData.citations[0], period_start: undefined }, ...demoData.citations.slice(1)];
    expect(parseLongviewDemo({ ...demoData, citations }).ok).toBe(false);
  });

  it("refuses a proxy or share basis the page does not present", () => {
    const rawProxy = { ...demoData, cash_bridge: { ...demoData.cash_bridge, selected_proxy: "raw_proxy" } };
    const outstanding = { ...demoData, shares: { ...demoData.shares, basis: "shares_outstanding" } };
    expect(parseLongviewDemo(rawProxy).ok).toBe(false);
    expect(parseLongviewDemo(outstanding).ok).toBe(false);
  });

  it("refuses portfolio data without a successful no-action baseline", () => {
    const actions = demoData.portfolio.actions.map((a) => (a.id === "no-action" ? { ...a, status: "invalid_trade" } : a));
    expect(parseLongviewDemo({ ...demoData, portfolio: { ...demoData.portfolio, actions } }).ok).toBe(false);
  });

  it("returns undefined for a missing citation so the page can show a review state", () => {
    expect(findCitation(loadDemo(), "does-not-exist")).toBeUndefined();
  });
});

describe("Longview formatting", () => {
  it("captions large numbers with their units", () => {
    expect(formatUsdMillions(195_878_000_000)).toBe("$195,878 million");
    expect(formatUsdMillions(-3_462_000_000)).toBe("−$3,462 million");
    expect(formatShares(7_446_000_000)).toBe("7,446 million shares");
  });

  it("formats percentages and signed point changes with true minus signs", () => {
    expect(formatPercent(0.22676)).toBe("22.7%");
    expect(formatPercent(-0.2946, 1)).toBe("−29.5%");
    expect(formatPointChange(0.0104824)).toBe("+1.05 pp");
    expect(formatPointChange(-0.0084)).toBe("−0.84 pp");
    expect(formatPointChange(0)).toBe("0.00 pp");
    expect(formatPointChange(0, 0)).toBe("0 pp");
    expect(formatPointChange(-0.05, 0)).toBe("−5 pp");
  });

  it("formats ISO dates without time-zone drift", () => {
    expect(formatDate("2026-09-30")).toBe("30 Sep 2026");
    expect(formatDate("2026-01-01")).toBe("1 Jan 2026");
  });
});
